/**
 * scores.js: what the model pages know about a score, a model's status and its
 * days (#243), how long a night's attempt took (#247), the trainer's checks that
 * take a live version down for doing worse than the baseline (#263), the three
 * scores loss adds up (#265), and the lists that show them in place of their sum
 * (#283), an options model's two among them (#322), and the scores of an options
 * model and of every model's top 10, and an options model's holds (#279), and
 * from format 5 a stock model's, with their average, Combined (#300). From
 * format 6 an attempt's fine-tuning counts in how long it took, and each night
 * is named for the morning its test ran (#318), the fine-tuning by that name
 * (#324). From format 12 a home-values model counts months where the others
 * count days (#350): its holds are 1, 3 and 12 months -- see MONTH_HOLDS -- its
 * results come in by month, its loss prints to 4 places beside a note of its
 * own, and no other model is compared with it. A model that reads the rates is
 * set beside the one named like it without `-rates`, on the days it read them
 * -- see withoutRates -- and the next business day is when a day's prime rate is
 * posted -- see nextBusinessDay.
 *
 * A page shows only what its model predicts (#361). A model that predicts less
 * than the rest of its task is in one table, PREDICTS_ONLY, which every page asks
 * through the helpers under it: tables-gnn-prices predicts the size of the next
 * trading day's move and nothing else. And the model of 5-minute moves counts
 * minutes: its holds are 5, 15 and 30 of them -- see MINUTE_HOLDS -- and its loss
 * adds up two scores, as it doesn't predict the size of the move.
 *
 * From format 13 the option pairs are a task of their own (#365): each night's 10
 * best pairs of a call and a put on the same stock, held 20 or 30 trading days --
 * see PAIR_HOLDS -- and scored first on how many of the 10 did better than the
 * night's middle pair, Top 10 right. Their loss adds up no parts, their first
 * results are counted in the NYSE's trading days -- see tradingDaysAfter -- and a
 * pairs model is compared only with pairs models.
 *
 * From format 14 every model is of a category the listing names, Finance or
 * Weather (#370) -- see categoryOf -- and one task counts weeks: weather alerts,
 * each contiguous state's count of them in the Monday-to-Sunday week that starts
 * the Monday after each Monday night's run, scored once that week is over. Its
 * one hold is that week -- see WEEK_HOLDS -- its scores average the weeks its
 * own summary gives -- see withSummary -- and its baseline is, each week, the
 * better of two simple guesses -- see baselineGuess. Once the api serves NOAA's
 * outlook, it is set beside that too, scored the same way -- see noaaWords. Its
 * loss prints to 3 places, and no other model is compared with it. Which period
 * a task counts in, days, months or weeks, is one table -- see periodOf.
 *
 * From format 16 the Refiner moves are a task of their own (#376): each night,
 * whether Valero's stock, and five refiners' averaged, go up from the next
 * trading day's 9:40 AM ask to the 3:40 PM bid 20 trading days later, called from
 * new flood alerts where the refineries are -- see REFINERS. Their scores are
 * Loss, Up/down AUC and Up/down accuracy -- see REFINER_SCORES -- the first two
 * set beside the same model trained without the floods, WITHOUT_FLOODS, and the
 * third beside always calling up, ALWAYS_UP. A model's figures are each of one
 * of its picks -- see pickRows -- and each night's call is scored once its sell
 * day's prices are in, counted in the NYSE's trading days -- see sellDay.
 *
 * From format 20 the Chip equipment moves are a task of their own (#393): each
 * night, whether to buy four makers of chip equipment at the 9:40 AM ask on the
 * next trading day. Each call has a result on each hold the listing gives the
 * model, what the four made when sold at the 3:40 PM bid 3, 5 or 20 trading days
 * later, the last from format 21 on (#395) -- see CHIP_HOLDS. Its two scores,
 * CHIP_SCORES, are the four's average gain on the nights with a buy call, and
 * the share of those nights that made money, each set beside buying the four
 * every night, EVERY_NIGHT, over every scored night since the model started.
 * Buy calls can be few and far between, so a hold can have nights scored and no
 * score yet -- see chipStage -- and a night with no buy call is scored too --
 * see rowScored. On 20 days each call is scored a second time, with a call
 * option on each of the four in place of its shares -- see OPTIONS_HOLD.
 *
 * From format 22 the VIX moves are a task of their own (#398): each night,
 * whether the VIX will close higher 5 and 20 trading days later than it closed
 * that day -- see VIX_HOLDS. Nothing is bought, so a hold is counted from the
 * night itself, and its result comes in on the night of the day it ends -- see
 * holdEnd. The one score, VIX_SCORE, is the share of a model's calls that were
 * right, over every scored night since it started, beside the baseline's on the
 * same nights. One of the models makes a call only on some nights, so it can have
 * nights scored and no score yet -- see vixStage -- and the models are compared on
 * the nights when every one of them made a call -- see sharedCalls.
 *
 * The api scores the stock models four ways, which a listing before format 3
 * gives every task:
 *
 *     loss         three scores added up -- see LOSS_PARTS -- of how far the
 *                  chances predicted for each stock going up, and for it beating
 *                  the average stock, were from what happened, and of how far off
 *                  the size of its move was. Lower is better, and it is the score
 *                  that decides whether a night's attempt goes live
 *     auc_up       how well the predictions rank the stocks that went up above the
 *                  ones that went down: 0.5 is a coin toss
 *     auc_beats    the same for the stocks that beat the average stock
 *     acc_up       the share of stocks whose direction was called right
 *
 * From format 3, each task names its scores -- see scoresFor -- and the pages
 * offer a task's from a picker of its own. An options model has loss, which on
 * each hold adds up two scores -- see OPTION_LOSS_PARTS -- and three more -- see
 * TRADE_SCORES -- and the stock models have the top 10's two beside their four.
 * Each of those is of what a model's picks would have made, so models of
 * different tasks can be compared on one -- see compareBlocked.
 *
 * Every chart draws "better" upward, so loss's axis is flipped, and every
 * difference here is signed the same way: positive is better, whichever way the
 * score runs. See betterBy.
 *
 * Note: but for what ONLY_WORDS says of one model (#361), and the type the listing
 *       gives each model from format 13 (#365) -- see isFormula -- nothing here
 *       says how a model is built. The api serves scores, and an options model's
 *       picks, and so do the pages.
 *
 * Note: seven tasks are named here, by their ids: home values (#350), whose models
 *       count months -- see inMonths -- 5-minute moves (#361), whose model counts
 *       minutes -- see inMinutes -- the option pairs (#365), whose models hold
 *       a call and a put together -- see inPairs -- weather alerts (#370),
 *       whose models count weeks -- see inWeeks -- the Refiner moves (#376),
 *       whose models call their picks up or down -- see inRefiners -- the Chip
 *       equipment moves (#393), whose model says when to buy four stocks -- see
 *       inChips -- and the VIX moves (#398), whose models call the VIX up or down
 *       -- see inVix. The scores home values, 5-minute moves, weather alerts, the
 *       Refiner moves and the VIX moves name could be a stock task's, so they
 *       cannot tell it apart, and the pairs' Top 10 right and the Chip equipment
 *       moves' two could one day be another task's. A task that trades options is
 *       told apart by the scores it names -- see tradesOptions -- so a new task of
 *       days is drawn from the listing alone.
 *
 * Note: and one model is, in PREDICTS_ONLY, as the listing cannot say what a model
 *       predicts: a hold that will never come looks there like one on its way.
 */

import { colors_categorical, themeColors } from '../../general/colors.js';
import { federalHoliday } from '../../general/federal-holidays.js';
import { marketHoliday } from '../../general/market-calendar.js';

//
// each with the note its name carries wherever a page names it (#265): what it
// measures, and which way is better. Without one, loss read as a single log
// loss, and a log loss of 1.7 would be poor on most tasks. A score whose note
// is another for a task that trades options has that one as `optionsNote`
// (#279), one whose note is another on Combined has it as `combinedNote` (#300),
// one whose note is another for 5-minute moves as `minutesNote` (#361), and one
// whose note is another for the option pairs as `pairsNote` (#365) -- see noteOf
//
export const SCORES = [
    {
        key: 'loss',
        label: 'Loss',
        lower: true,
        note: 'Loss adds three scores: up or down, beating the average stock, and the size of the move. Lower is better. A coin flip scores 0.693 on each of the first two. The baseline is what knowing nothing scored on the same days.',
        optionsNote: 'Loss adds two scores: whether the option makes money, and the size of its gain. Lower is better. The baseline is what knowing nothing scored on the same days.',
        combinedNote: 'On Combined, loss is the average of the day’s 1, 5 and 20-day losses. Each adds three scores: up or down, beating the average stock, and the size of the move. Lower is better. The baseline is what knowing nothing scored on the same days.',
        minutesNote: 'Loss adds two scores: up or down, and beating the average stock. Lower is better. A coin flip scores 0.693 on each. The baseline is what knowing nothing scored on the same days.',
        pairsNote: 'How far off the chances were. Lower is better, and a coin flip scores 0.693.',
    },
    {
        key: 'auc_up',
        label: 'Up/down AUC',
        lower: false,
        note: 'How well the predictions rank the stocks that went up above the ones that went down: 0.5 is a coin flip, and higher is better.',
    },
    {
        key: 'auc_beats',
        label: 'Beat-the-average AUC',
        lower: false,
        note: 'How well the predictions rank the stocks that beat the average stock above the ones that didn’t: 0.5 is a coin flip, and higher is better.',
    },
    {
        key: 'acc_up',
        label: 'Up/down accuracy',
        lower: false,
        share: true,
        note: 'The percent of stocks whose direction, up or down, was called right: higher is better.',
    },
];

//
// what loss is for a home-values model (#350), in place of the stock models'
// note -- see noteOf: a log change averaged over the ZIP codes, set beside two
// simple guesses rather than one baseline
//
export const HOME_LOSS_NOTE = 'Loss is how far the predicted change was from the real one, averaged over the ZIP codes, as a log change: 0.0042 means off by about 0.42% of the home value. Lower is better. The model’s loss is set beside two simple guesses: no change, and last month’s change carried forward.';

//
// what loss is for a weather model (#370), in place of the stock models' note --
// see noteOf: how far its counts of alerts were from the real ones, over the 48
// contiguous states, and what its baseline is, each week the better of two simple
// guesses -- see baselineGuess. It names the alerts no more closely than the task
// does, so it stays true of any weather model, and names no NOAA, whose outlook a
// page shows only where the api gives it -- see noaaOf
//
export const WEATHER_LOSS_NOTE = 'Loss is how far its predicted counts were from the real ones, over the 48 states. Lower is better. Its baseline is, each week, the usual count for that week of the year or last week’s count, whichever was closer.';

//
// NOAA's week-2 hazards outlook as the pages name it (#370), in a legend, a
// readout or a line of words: the forecast a weather model is set beside once
// the api serves it, turned into a count for each state and scored as the model
// is
//
export const NOAA_NAME = 'NOAA’s outlook';

//
// the note under a weather model's chart where the chart draws NOAA's outlook
// (#370), in place of WEEK_NOTE: which days each looks at. NOAA issues an
// outlook every day; the one set beside the model is Monday's, the day after
// the model's last alerts, for days 8 to 14 after it, so it runs from the
// Tuesday of the model's week to the Monday after, and has seen a day more
//
export const NOAA_NOTE = 'The model uses alerts up to Sunday and predicts the Monday-to-Sunday week that starts 8 days later. NOAA’s outlook here is the one it issues the next day, Monday, for days 8 to 14 ahead: that week’s Tuesday to the Monday after. So NOAA has seen one more day of weather than the model.';

//
// the note under a weather model's chart (#370) where the chart draws no NOAA's
// outlook -- NOAA_NOTE says it where it does: which alerts each Monday night's
// run learns from, and which week it predicts -- see weekMade and weekScored
//
export const WEEK_NOTE = 'This model learns from alerts through the Sunday before it runs on Monday night, and predicts the Monday-to-Sunday week that starts the following Monday.';

//
// a weather model's baseline as its chart's legend names it (#370): each week,
// the better of the two simple guesses -- see baselineGuess
//
export const WEEK_BASELINE = 'Baseline: the usual count or last week’s, whichever was closer';

//
// the two simple guesses a weather model's baseline is the better of each week
// (#370), by the key of each one's loss in its weekly track record and history --
// `usual` and `last_week`, as the worker reads `baseline_usual_loss` and
// `baseline_last_week_loss` -- with how a readout names the one its baseline was
// that week, 'baseline 0.993 (the usual count)':
//
//     usual        the average count for that week of the year
//     last_week    the newest finished week's count, carried forward
//
// The listing's `baseline` is the better of the two each week, the lower loss
//
const GUESS_WORDS = {
    usual: 'the usual count',
    last_week: 'last week’s count',
};

/**
 * which of the two simple guesses a weather model's baseline was in a week
 * (#370), from each one's loss that week, `usual` and `lastWeek`: 'usual' or
 * 'last_week', whichever has the lower loss, the closer guess, and 'usual' where
 * the two tie. Null where either loss is no number, as for a week whose record
 * gives neither guess.
 */
export function baselineGuess(usual, lastWeek) {
    if (!finite(usual) || !finite(lastWeek)) {
        return null;
    }

    return lastWeek < usual ? 'last_week' : 'usual';
}

/**
 * one of the two simple guesses by its key, as a weather model's readout names
 * the one its baseline was (#370) -- see baselineGuess: 'the usual count' for
 * `usual`, 'last week’s count' for `last_week`, and null for any other key.
 */
export function guessWords(key) {
    return hasEntry(GUESS_WORDS, key) ? GUESS_WORDS[key] : null;
}

//
// NOAA's risk in a state for the days a weather model's prediction is of
// (#370), in the picks' `noaa_risk` from format 15, weakest first: the strongest
// area NOAA's outlook marks on any part of the state, in NOAA's words, as its
// flood outlook has no levels -- see riskWords
//
export const RISKS = ['none', 'heavy precipitation', 'flooding possible', 'flooding likely', 'flooding occurring or imminent'];

/**
 * one of NOAA's risks as a state's row says it (#370), in NOAA's words, the
 * first a capital: 'None', 'Heavy precipitation', 'Flooding possible',
 * 'Flooding likely' or 'Flooding occurring or imminent' -- or a dash where
 * there is no NOAA data for the state that week, and for a risk that isn't one
 * of RISKS.
 */
export function riskWords(risk) {
    return RISKS.includes(risk) ? `${risk.charAt(0).toUpperCase()}${risk.slice(1)}` : '–';
}

//
// where a home-values model's numbers come from, and the rates a rates model
// reads (#350), as the pages credit them beside what they show
//
export const HOUSING_CREDIT = 'Home values: housing market';
export const RATES_CREDIT = 'Mortgage rates: the CFPB. Prime rate: the Federal Reserve.';

//
// what each night's 10 best picks are, for a task of stocks and one of options,
// as the top 10's notes say it, and a stock's on its 5 and 20-day holds (#300),
// which are sold days after they are bought -- and for 5-minute moves (#361),
// which picks 10 at each 5-minute mark of the day rather than each night
//
const TOP_STOCKS = 'the 10 stocks the model is surest will go up, bought at the 9:40 AM ask and sold at the 3:40 PM bid the same day';
const TOP_OPTIONS = 'the model’s 10 best options for the hold, bought at the 9:40 AM ask and sold at the 3:40 PM bid on the sell day';
const TOP_HELD = 'the 10 stocks the model is surest will go up, bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid on the sell day';
const TOP_MINUTES = 'the 10 stocks the model is surest will go up at each 5-minute mark, bought at the ask then and sold at the bid when the hold ends';
const AT_RANDOM = 'Higher is better, and the baseline is the average of everything it could have picked: what a random pick got.';

//
// how the notes on the Chip equipment moves' two scores end (#393): over which
// nights each is, every one scored and not the last 20, which way is better, and
// what it is set beside
//
const SINCE_START = 'over every scored night since it started. Higher is better. It’s set beside buying the four every night.';

//
// the scores a format 3 listing adds (#279), of what a model's picks would have
// made:
//
//     profit_auc   an options model's: how well its chance ranks the options
//                  that made money above the ones that didn't. Only a task that
//                  trades options has it, `options`
//     top10_gain   the average gain of each night's top 10, as a share of what
//                  they cost: a fraction of a percent for a day's stock, so to two
//                  places of a percent
//     top10_wins   how many of each night's top 10 made money, a count of 10
//     top10_right  the option pairs' (#365): how many of each night's 10 best
//                  pairs did better than the middle one of its 100, a count of
//                  10 where a coin flip gets 5. Only their task names it, so its
//                  note is theirs, and no other task's picks can be compared on
//                  it
//     call_gain    the Chip equipment moves' (#393), from format 20: the average
//                  gain of their four stocks on the nights with a buy call, a
//                  share, to two places of a percent and with its sign, `plus`
//     call_wins    theirs too: the share of those nights on which the four,
//                  averaged, made money
//
// The top 10's two are every task's, each of its own picks, so models of tasks
// that both name one can be compared on it, `across` -- see compareBlocked --
// but for the option pairs', whose 10 are pairs: a pairs model is compared with
// no other task's (#365), see sharedScores. A stock's on its 5 and 20-day holds
// is bought and sold on other days, which its `heldNote` says (#300). Neither of
// the Chip equipment moves' is `across` (#393): each is over every night since
// its model started, not the last 20, so it is compared with no other task's
//
export const TRADE_SCORES = [
    {
        key: 'profit_auc',
        label: 'Profit AUC',
        lower: false,
        options: true,
        note: 'How well the chance ranks the options that made money above the ones that didn’t: 0.5 is a coin flip, and higher is better.',
    },
    {
        key: 'top10_gain',
        label: 'Top 10 gain',
        lower: false,
        share: true,
        places: 2,
        across: true,
        note: `The average gain of each night’s top 10: ${TOP_STOCKS}. ${AT_RANDOM}`,
        optionsNote: `The average gain of each night’s top 10: ${TOP_OPTIONS}. ${AT_RANDOM}`,
        heldNote: `The average gain of each night’s top 10: ${TOP_HELD}. ${AT_RANDOM}`,
        minutesNote: `The average gain of its top 10: ${TOP_MINUTES}. ${AT_RANDOM}`,
        pairsNote: 'The average gain of each night’s 10 best pairs, bought at the 9:40 AM ask and sold at the 3:40 PM bid on the sell day. Higher is better, and the baseline is what all 100 of the night’s pairs made.',
    },
    {
        key: 'top10_wins',
        label: 'Top 10 wins',
        lower: false,
        count: true,
        across: true,
        note: `How many of each night’s top 10 made money: ${TOP_STOCKS}. ${AT_RANDOM}`,
        optionsNote: `How many of each night’s top 10 made money: ${TOP_OPTIONS}. ${AT_RANDOM}`,
        heldNote: `How many of each night’s top 10 made money: ${TOP_HELD}. ${AT_RANDOM}`,
        minutesNote: `How many of its top 10 made money: ${TOP_MINUTES}. ${AT_RANDOM}`,
        pairsNote: 'How many of each night’s 10 best pairs made money. Higher is better, and the baseline is how many of any 10 of the night’s pairs did.',
    },
    {
        key: 'top10_right',
        label: 'Top 10 right',
        lower: false,
        count: true,
        note: 'How many of each night’s 10 best pairs did better than the middle one of its 100 pairs. Higher is better, and a coin flip gets 5.',
    },
    {
        key: 'call_gain',
        label: 'Gain per buy call',
        lower: false,
        share: true,
        places: 2,
        plus: true,
        note: `The four’s average gain on the nights with a buy call, ${SINCE_START}`,
    },
    {
        key: 'call_wins',
        label: 'Buy calls that made money',
        lower: false,
        share: true,
        note: `The share of the nights with a buy call on which the four, averaged, made money, ${SINCE_START}`,
    },
];

//
// the scores a task can name, which its models' pickers offer -- see scoresFor
//
const TASK_SCORES = SCORES.concat(TRADE_SCORES);

//
// a score no task names, offered only by a model that lists it in PREDICTS_ONLY
// (#361): the size of the move's part of loss on its own, which is all that
// tables-gnn-prices predicts. The listing gives no average of it, so a page takes
// the average from the model's track record
//
export const OWN_SCORES = [
    {
        key: 'move_pinball',
        label: 'Size of the move',
        lower: true,
        note: 'How far off its guesses of each move’s size were. It makes three for each stock: a low, a middle and a high one. Lower is better. The baseline is what knowing nothing scored on the same days.',
    },
];

//
// every score the pages know, and so can offer, print and store a choice of
//
export const KNOWN_SCORES = TASK_SCORES.concat(OWN_SCORES);

//
// the three scores loss adds up (#265), each by the column a history and a track
// record give it, and by its name on the pages: the log loss of whether each
// stock went up, and of whether it beat the average stock, and the pinball loss
// of the size of its move. Each is lower-is-better, as loss is, and is compared
// and printed as loss is. No task's picker offers any of them
//
export const LOSS_PARTS = [
    { key: 'up_log_loss', label: 'Up or down' },
    { key: 'beats_log_loss', label: 'Beats the average stock' },
    { key: 'move_pinball', label: 'Size of the move' },
];

//
// the two scores an options model's loss adds up on each hold (#322), each by
// the column a track record gives it on the hold, `<key>_1d` and so on, and by
// its name on the pages: the log loss of the chance each option makes money,
// and the pinball loss of its gain. Compared and printed as loss is, as the
// stock models' three are. A track record's plain columns have neither
//
export const OPTION_LOSS_PARTS = [
    { key: 'profit_log_loss', label: 'Makes money' },
    { key: 'gain_pinball', label: 'Size of the gain' },
];

//
// the two scores the loss of 5-minute moves adds up (#361): its model doesn't
// predict the size of a move, so its reports have no such part
//
export const MINUTE_LOSS_PARTS = LOSS_PARTS.filter((part) => part.key !== 'move_pinball');

/**
 * the parts loss adds up for the models of `task` (#322): an options model's
 * two, a stock model's three, or the two of 5-minute moves (#361) -- and none for
 * the option pairs' (#365), whose loss is of their chances alone.
 */
export function partsOf(task) {
    if (inPairs(task)) {
        return [];
    }

    if (tradesOptions(task)) {
        return OPTION_LOSS_PARTS;
    }

    return inMinutes(task) ? MINUTE_LOSS_PARTS : LOSS_PARTS;
}

//
// the score the pages open on, the one that decides what goes live
//
export const DEFAULT_SCORE = 'loss';

//
// how many of a model's scored days its score takes in, and how many it has to
// have before it is no longer New, where the listing does not say: before format
// 4, which gives it as `average_days` (#293) -- see averageDays
//
export const WINDOW = 20;

//
// the task whose models count months where the others count days (#350): Home
// values, how each ZIP code's home value changes. It names loss alone, as a
// stock task could, so it is known by its id -- see inMonths
//
export const HOME_VALUES = 'home-values';

//
// the task whose model counts minutes (#361): 5-minute moves, how each stock
// moves over the next 5, 15 and 30 minutes. It names the stock scores, so it too
// is known by its id -- see inMinutes
//
export const MINUTE_MOVES = 'next-5-minutes';

//
// the task of the option pairs (#365): each night's 10 best pairs of a call and a
// put on the same stock, bought together and held 20 or 30 trading days. It is
// known by its id too -- see inPairs
//
export const PAIRS = 'option-pairs';

//
// the option pairs' scores in the order their pickers offer them (#365), the first
// the one their list and pages open on: Top 10 right reads at a glance, 7.4 of 10
// where a coin flip gets 5 -- see scoresFor and chosenScore
//
export const PAIR_SCORES = ['top10_right', 'top10_gain', 'top10_wins', 'loss'];

//
// the task whose models count weeks where the others count days (#370): Weather
// alerts, how many weather alerts each contiguous state will have in the
// Monday-to-Sunday week that starts the Monday after each run. It names loss
// alone, as a stock task could, so it is known by its id -- see inWeeks
//
export const WEATHER_ALERTS = 'weather-alerts';

//
// the task of the Refiner moves models (#376): each night, whether Valero's
// stock, and five refiners' averaged, go up from the 9:40 AM ask on the next
// trading day to the 3:40 PM bid 20 trading days later. It names stock scores,
// as a stock task could, so it is known by its id too -- see inRefiners. Its
// nights are trading days, so it counts days -- see periodOf
//
export const REFINERS = 'refiner-moves';

//
// the Refiner moves' scores in the order their pickers offer them (#376), Loss
// first as on the stock tasks, whatever the listing names: format 16 names
// Up/down accuracy alone, and a score the api doesn't give yet is a dash -- see
// scoresFor. Each has a note of its own -- see noteOf
//
export const REFINER_SCORES = ['loss', 'auc_up', 'acc_up'];

//
// the Refiner moves' score of how many calls were right (#376), Up/down accuracy:
// the one a format 16 listing names, and so the one its pages open on -- see
// chosenScore -- and the one whose baseline is always calling up
//
const REFINER_SCORE = 'acc_up';

//
// the Refiner moves' baseline on Up/down accuracy (#376), as the gap after the
// score names it: always calling up, whose score is how often the picks went up
// -- '▲ 2.5 pts better than always up, 65.0%' -- see refinerBaseline
//
export const ALWAYS_UP = 'always up';

//
// the Refiner moves' baseline on Loss and Up/down AUC (#376), as the gap after
// the score names it: the same model trained without the floods, every flood
// number set to 0 -- '▲ 0.004 better than without the floods, 0.692' -- see
// refinerBaseline
//
export const WITHOUT_FLOODS = 'without the floods';

//
// how many trading days a Refiner moves pick is held (#376): bought at the 9:40
// AM ask on the trading day after its night, and sold at the 3:40 PM bid this
// many trading days after that
//
const REFINER_HOLD = 20;

//
// the task of the Chip equipment moves models (#393): each night, whether to buy
// four makers of chip equipment, Applied Materials, KLA, Lam Research and
// Teradyne, at the 9:40 AM ask on the next trading day, with a result to each
// call on each hold -- see CHIP_HOLDS. It is known by its id too -- see inChips
// -- and its nights are trading days, so it counts days -- see periodOf
//
export const CHIP_MOVES = 'chip-moves';

//
// the Chip equipment moves' scores, as the listing names them (#393): the four's
// average gain on the nights with a buy call, which their list and pages open on
// as the first of a task with no loss -- see chosenScore -- and the share of
// those nights that made money -- see TRADE_SCORES
//
export const CHIP_SCORES = ['call_gain', 'call_wins'];

//
// the Chip equipment moves' baseline on both scores (#393), as the gap after the
// score names it: buying the four every night, with a buy call or without one --
// '▲ 0.48 pts better than every night, +0.50%'
//
export const EVERY_NIGHT = 'every night';

//
// what the pages say under the day a Chip equipment moves model went live (#393),
// where others say how many go-live checks they passed: a formula has none. So do
// they of the VIX moves' formula (#398)
//
export const NEVER_TRAINS = 'a formula: it never trains';

//
// the task of the VIX moves models (#398): each night, whether the VIX will close
// higher than it closed that day, a number of trading days later on each hold --
// see VIX_HOLDS. It is known by its id too -- see inVix -- and its nights are
// trading days, so it counts days -- see periodOf
//
export const VIX_MOVES = 'vix-moves';

//
// the VIX moves' one score (#398), whatever the listing names: the share of a
// model's calls that were right, over every scored night since it started, beside
// the baseline's on the same nights. And what it is, in place of the stock models'
// note -- see noteOf
//
export const VIX_SCORE = 'acc_up';

const VIX_SCORES = [VIX_SCORE];

export const VIX_NOTE = 'The share of its calls that were right, over every scored night since it started. Higher is better. The baseline is one simple guess, the same for all three models, scored on the same nights.';

//
// the period each task that doesn't count days counts in, by its id (#370): home
// values' months (#350) and weather alerts' weeks. Every other task counts days,
// 5-minute moves among them, whose minutes are of a day -- see periodOf
//
const PERIODS = {
    [HOME_VALUES]: 'month',
    [WEATHER_ALERTS]: 'week',
};

//
// how many of a home-values model's scored months its scores average, and how
// many it has to have before it is no longer New (#350): its latest 12, whatever
// the listing's `average_days` -- see averageDays
//
export const MONTHS = 12;

//
// how many of the newest days each night's attempt and the live version are
// scored on, held out of the attempt's training (#300): a model's page says so,
// and that those days have no 5 or 20-day results yet
//
export const HELD_OUT = 3;

//
// how a new version that passes its test is fine-tuned, as the trainer does it
// (#334): on its test days, and on this many older days it already trained on,
// drawn at random; and how much worse than before it may then do on its
// validation days and still go live. A night's panel says both in the note on its
// fine-tuned days. They are the trainer's first guesses, to be tuned, and the
// listing gives neither for a night, so they are kept here, as HELD_OUT is
//
export const FINE_TUNE_OLDER = 3;
export const FINE_TUNE_SLACK = 0.005;

//
// how many days a row's trend line spans, on the one axis every row shares
//
export const TREND_DAYS = 60;

//
// how many months a home-values row's trend line spans (#350), on an axis of
// months of its own
//
export const TREND_MONTHS = 24;

//
// how many weeks a weather row's trend line spans (#370), on an axis of weeks of
// its own: a year of them
//
export const TREND_WEEKS = 52;

//
// how many models can be compared at once. Past three, the colors stop being
// easy to tell apart
//
export const COMPARE_MAX = 3;

//
// how many trading days an options model's picks are held (#279): each bought
// at 9:40 AM the trading day after they are picked, and sold at 3:40 PM this
// many trading days after that. Its track record has its scores for each, and
// the pages open on the 1-day hold's, which are the listing's.
//
// From format 5 a stock model's are held too (#300): bought at 9:40 AM on the
// next trading day, and sold at 3:40 PM that day on the 1-day hold, today's
// prediction, or 5 or 20 trading days later
//
export const HOLDS = [
    { days: 1, label: '1 day' },
    { days: 5, label: '5 days' },
    { days: 20, label: '20 days' },
];

export const DEFAULT_HOLD = 1;

//
// a stock model's three holds averaged, from format 5 on (#300): each of its
// scores the average of the day's 1, 5 and 20-day ones, in with the 20-day
// result. It has no days of its own, so it is kept by its name, as a hold is by
// its days, and picked from the same picker
//
export const COMBINED = 'combined';

export const COMBINED_HOLD = { days: COMBINED, label: 'Combined' };

//
// when a stock model's 5 and 20-day holds switch on, each at a Saturday's weekly
// retrain, and when each one's first result comes in if every trading day is
// built (#300), as the api's docs give them, with Combined's first in with the
// 20-day hold's. A model's page says so until its own results say otherwise
//
export const HOLD_SCHEDULE = {
    5: { on: '2026-10-31', first: '2026-11-11' },
    20: { on: '2026-11-21', first: '2026-12-24' },
    [COMBINED]: { on: null, first: '2026-12-24' },
};

//
// a home-values model's holds (#350): how far ahead each prediction looks, 1, 3
// or 12 months, each kept by its key in the listing's `holds`, as Combined is by
// its name, and picked from the same picker. Its 1-month hold's scores are a
// track record's own columns, and the others' end `_3m` and `_12m`. The `m` is
// months here, and minutes in MINUTE_HOLDS
//
export const MONTH_HOLDS = [
    { days: '1m', label: '1 month' },
    { days: '3m', label: '3 months' },
    { days: '12m', label: '12 months' },
];

const ONE_MONTH = MONTH_HOLDS[0].days;

//
// the holds of 5-minute moves (#361): how far ahead each prediction looks, 5, 15
// or 30 minutes, each kept by its key in the listing's `holds`, as a month hold
// is. Its 5-minute hold's scores are a track record's own columns, and the
// others' end `_15m` and `_30m`. Every prediction is made at a 5-minute mark of
// the day, the last of them, `until`, early enough for the hold to end by the
// close
//
export const MINUTE_HOLDS = [
    { days: '5m', label: '5 minutes', until: '3:55 PM' },
    { days: '15m', label: '15 minutes', until: '3:45 PM' },
    { days: '30m', label: '30 minutes', until: '3:30 PM' },
];

const FIVE_MINUTES = MINUTE_HOLDS[0].days;

//
// the option pairs' holds (#365): each pair, a call and a put, bought at the 9:40
// AM ask on the next trading day and sold at the 3:40 PM bid 20 or 30 trading days
// later, with no Combined. The 20-day hold is the stock models' own, and its
// scores are the listing's and a track record's plain ones, as the 1-day hold's
// are a stock model's. The 30-day hold is no other task's, its columns ending
// `_30d`
//
export const PAIR_HOLDS = HOLDS.filter((hold) => hold.days === 20).concat([{ days: 30, label: '30 days' }]);

//
// the Chip equipment moves' holds (#393): the results a call can have, the four
// bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid
// 3, 5 or 20 trading days later, the last from format 21 on (#395), with no
// Combined. The 3-day hold is the first, and its scores are the listing's and a
// track record's plain ones, as the option pairs' 20-day hold's are. It is no
// other task's, its columns ending `_3d`, and the 5 and 20-day holds are the
// stock models' own. A model has those the listing gives it -- see listedHolds
//
export const CHIP_HOLDS = [{ days: 3, label: '3 days' }].concat(HOLDS.filter((hold) => hold.days === 5 || hold.days === 20));

const THREE_DAYS = CHIP_HOLDS[0].days;

//
// the one of the Chip equipment moves' holds whose results are scored with call
// options too (#395), in trading days: what one call option on each of the four
// made in place of its shares, bought and sold at the same times
//
export const OPTIONS_HOLD = 20;

//
// the VIX moves' holds (#398): how far ahead each call looks, 5 trading days and
// 20, with no Combined. The 5-day hold is the first, and its scores are the
// listing's and a track record's plain ones, as the Chip equipment moves' 3-day
// hold's are. Both are the stock models' own by their length, but nothing is
// bought, so each is counted from the night of the call -- see holdEnd
//
export const VIX_HOLDS = HOLDS.filter((hold) => hold.days === 5 || hold.days === 20);

//
// what the pages say of a VIX moves model while nights are scored on a hold and none
// of them has a call that counts (#398) -- see vixStage: there is no score to set
// beside the baseline's
//
export const NO_CALL_SCORED = 'No call scored yet';

const FIVE_DAYS = VIX_HOLDS[0].days;

/**
 * whether `holds`, a Chip equipment moves model's as listedHolds gives them, have
 * the one whose results are scored with call options too, OPTIONS_HOLD (#395).
 * False where the listing gives the model no 20-day hold, and for no holds.
 */
export function hasOptionsHold(holds) {
    return holds.some((each) => each.days === OPTIONS_HOLD);
}

//
// the weather task's one hold (#370): next week, the Monday-to-Sunday week that
// starts the Monday after each Monday night's run, which each run's prediction is
// of. The listing gives a weather model's scores on it in its `holds`, as any
// model's, under the key the trainer gives it, '2w': the second week after the
// Sunday whose alerts a run reads last, days 8 to 14 after it -- see NOAA_NOTE
// for NOAA's. The pages draw no Hold picker for it -- but it is a hold,
// kept by its name, so every function that takes a hold has one for it. The `w`
// is weeks
//
export const WEEK_HOLDS = [{ days: '2w', label: 'Next week' }];

const NEXT_WEEK = WEEK_HOLDS[0].days;

//
// how many weeks after the Monday night it runs a weather model's predicted week
// starts (#370): each run's prediction is of the week that starts the following
// Monday, 7 days later, and is scored on the Monday night after that week ends,
// 7 days after it starts -- see weekMade and weekScored
//
const WEEKS_AHEAD = 1;

//
// the hold each kind of task opens on, whose scores are the listing's own: 1 day,
// 1 month (#350), 5 minutes (#361), next week (#370) or the Chip equipment moves'
// 3 days (#393). The option pairs open on 20 days (#365), whose scores are their
// listing's own too, but a stock model's 20 days are not, nor are a Chip equipment
// moves model's (#395), so a hold of 20 days is always named. So is one of 5, for
// the same reason, though the VIX moves open on it (#398)
//
const FIRST_HOLDS = [DEFAULT_HOLD, ONE_MONTH, FIVE_MINUTES, NEXT_WEEK, THREE_DAYS];

//
// every hold a stock task's picker can offer, in its order -- never a month hold
// (#350), a minute hold (#361), the option pairs' 30 days (#365), next week
// (#370) or the Chip equipment moves' 3 days (#393) -- and every hold the pages
// know: the holds of days by their length, 3 between 1 and 5 and the pairs' 30
// after 20, and next week last
//
const DAY_HOLDS = HOLDS.concat([COMBINED_HOLD]);
const PAIRS_OWN = PAIR_HOLDS.filter((hold) => !HOLDS.includes(hold));
const CHIPS_OWN = CHIP_HOLDS.filter((hold) => !HOLDS.includes(hold));
const ALL_HOLDS = HOLDS.concat(CHIPS_OWN, PAIRS_OWN).sort((a, b) => a.days - b.days)
    .concat([COMBINED_HOLD], MONTH_HOLDS, MINUTE_HOLDS, WEEK_HOLDS);

//
// the holds kept by a name rather than a number of days (#361): Combined, the
// month holds, the minute holds and next week, '2w' (#370). A picker hands one
// up as it is, and every other as a number, and a component that takes a hold
// takes a number or one of these
//
export const NAMED_HOLDS = ALL_HOLDS.map((hold) => hold.days).filter((days) => typeof days !== 'number');

//
// what a model predicts, where that is less than the rest of its task does
// (#361), by the model's name. The listing cannot say it: a hold that will never
// come looks there like one on its way, with no scored days. A model that isn't
// here predicts all that its task has
//
export const PREDICTS_ONLY = {
    'tables-gnn-prices': {
        holds: [1],
        scores: ['move_pinball', 'loss'],   // in the picker's order; the first is the default
        parts: ['move_pinball'],            // the loss parts that are its own
        beside: 'tables-gnn',               // the model it starts from
        weekly: true,                       // one attempt a week
    },
};

//
// what the pages say of each model in PREDICTS_ONLY, in place of what they say of
// its task's (#361):
//
//     about       the text under its name, in place of the task's and its own
//     loss        the note on Loss
//     row         on /model's list, in place of the loss parts that aren't its own
//     against     what its gap to the model it starts from means, by the score
//                 picked
//
const ONLY_WORDS = {
    'tables-gnn-prices': {
        about: 'How big each S&P 500 stock’s move will be from 9:40 AM to 3:40 PM on the next trading day, scored once that day’s prices are in. It doesn’t say which way a stock goes. It guesses the size from each stock’s daily prices with a linear regression, then averages its guess with tables-gnn’s.',
        loss: 'Loss adds three scores: up or down, beating the average stock, and the size of the move. This model only predicts the size of the move. For the other two it uses the baseline’s. Lower is better. The baseline is what knowing nothing scored on the same days.',
        row: 'Only predicts the size of the move. The loss’s other two parts are the baseline’s.',
        against: {
            move_pinball: 'tables-gnn-prices starts from tables-gnn’s size of the move, so the gap between the two is what the daily prices add. Both are scored on the same days. Lower is better.',
            loss: 'On loss, the gap also counts tables-gnn’s predictions of up or down and of beating the average stock, which tables-gnn-prices doesn’t make. To see only what the daily prices add, pick “Size of the move”. Both are scored on the same days. Lower is better.',
        },
    },
};

//
// the scores Combined has (#300): the four. The top 10 has none, a 20-day
// gain and a 1-day gain not being the same kind of number
//
const COMBINED_SCORES = SCORES.map((score) => score.key);

//
// a model's entry in a table keyed by models' names, or null for a model it
// hasn't
//
function entryOf(table, model) {
    const name = model ? model.name : null;

    return typeof name === 'string' && Object.prototype.hasOwnProperty.call(table, name) ? table[name] : null;
}

/**
 * what a model predicts, where that is less than the rest of its task does
 * (#361): its entry in PREDICTS_ONLY, by its `name`. Null for every other model,
 * and for nothing.
 */
export function predictsOnly(model) {
    return entryOf(PREDICTS_ONLY, model);
}

/**
 * what the pages say of a model in PREDICTS_ONLY in its own words (#361) -- see
 * ONLY_WORDS -- or null for every other model.
 */
export function onlyWords(model) {
    return entryOf(ONLY_WORDS, model);
}

/**
 * the holds of `holds` a model predicts (#361): every one of them, but for a
 * model in PREDICTS_ONLY, whose others will never come.
 */
export function holdsPredicted(model, holds) {
    const only = predictsOnly(model);

    return only ? holds.filter((hold) => only.holds.includes(hold.days)) : holds;
}

/**
 * whether a model predicts one hold and no other (#361), so its page offers no
 * hold and names none.
 */
export function oneHold(model) {
    const only = predictsOnly(model);

    return Boolean(only) && only.holds.length === 1;
}

/**
 * whether a model has `score` on `hold`, or at all for no hold (#361). Every
 * model does but one in PREDICTS_ONLY, so this says only what the table can: that
 * tables-gnn-prices is listed, ranked and compared on Loss and the size of the
 * move, on the 1-day hold, and nowhere else.
 */
export function hasScore(model, score, hold = null) {
    const only = predictsOnly(model);

    return !only || (only.scores.includes(score) && (!hold || only.holds.includes(hold)));
}

/**
 * whether a part of loss, by its key, is a model's own (#361). Every part is, but
 * for a model in PREDICTS_ONLY, whose other parts are the baseline's.
 */
export function isOwnPart(model, key) {
    const only = predictsOnly(model);

    return !only || only.parts.includes(key);
}

/**
 * whether a model makes one attempt a week, where the others make one a night
 * (#361): tables-gnn-prices, and the option pairs' models that learn (#365) --
 * but never their formula, which is checked only when it goes live, see
 * isFormula.
 */
export function isWeekly(model) {
    if (inPairs(model)) {
        return !isFormula(model);
    }

    const only = predictsOnly(model);

    return Boolean(only) && only.weekly === true;
}

/**
 * the model another starts from, which its page sets it beside (#361): the one of
 * `models`, the listing's, that PREDICTS_ONLY names -- tables-gnn for
 * tables-gnn-prices. Null where the table names none, or it isn't listed.
 */
export function besideModel(model, models) {
    const only = predictsOnly(model);

    return only && only.beside && Array.isArray(models) ? models.find((each) => each.name === only.beside) || null : null;
}

//
// the type of a model that is a formula (#365), as the listing names it: one that
// learns from nothing, so it never gets a new version
//
const FORMULA = 'formula';

/**
 * whether a model is a formula, by the `type` the listing gives it from format 13
 * on (#365): tables-pairs. False for a model of any other type, one the listing
 * gives no type, and nothing.
 */
export function isFormula(model) {
    return Boolean(model) && model.type === FORMULA;
}

/**
 * the formula an option pairs model is set beside on its page (#365): the one of
 * `models`, the listing's, of the same task whose type is a formula -- tables-pairs
 * for tables-pairs-trained and tables-pairs-lstm -- so the gap between the two is
 * what the learning adds. Null for a formula itself, a model of any other task,
 * and where none is listed.
 */
export function formulaOf(model, models) {
    if (!inPairs(model) || isFormula(model) || !Array.isArray(models)) {
        return null;
    }

    return models.find((each) => Boolean(each) && each.task === model.task && isFormula(each)) || null;
}

//
// the format whose listing first says what type of model each one is (#365)
//
const TYPES_FORMAT = 13;

/**
 * the types of model a listing names (#365): its `types`, each { id, name }, in
 * its order, from format 13 on -- the worker drops one without an id and a name
 * -- and none before then, where it names none, or for no listing at all.
 */
export function typesOf(listing) {
    return Boolean(listing) && listing.format_version >= TYPES_FORMAT && Array.isArray(listing.types)
        ? listing.types
        : [];
}

//
// the types the pages name in short (#368), as the listing's three words each
// wrapped in the filters' column
//
const TYPE_SHORT = { gnn: 'GNN', rnn: 'RNN' };

/**
 * what the pages call a type of model (#368), in the filters and on its models'
 * badges: GNN and RNN for the two they name in short, and the listing's own name
 * for any other, Linear regression and Formula among them, so a new type needs no
 * change here.
 */
export function typeName(type) {
    return Object.prototype.hasOwnProperty.call(TYPE_SHORT, type.id) ? TYPE_SHORT[type.id] : type.name;
}

/**
 * the name of a model's type, for its badge (#368), from `listing`'s types: null
 * for a model with no type, or one the listing's types don't name, and before
 * format 13, as for no model or no listing yet.
 */
export function modelTypeName(model, listing) {
    const type = model ? typesOf(listing).find((each) => each.id === model.type) : null;

    return type ? typeName(type) : null;
}

//
// the format whose listing first says what each model is about (#370): every
// model's `category`, and the categories there are
//
export const CATEGORIES_FORMAT = 14;

/**
 * the categories of model a listing names (#370): its `categories`, each { id,
 * name } -- Finance and Weather -- in the order the list's Category filter offers
 * them, from format 14 on. The worker drops one without an id and a name. None
 * before then, where it names none, or for no listing at all.
 */
export function categoriesOf(listing) {
    return Boolean(listing) && listing.format_version >= CATEGORIES_FORMAT && Array.isArray(listing.categories)
        ? listing.categories
        : [];
}

/**
 * a model's category, { id, name }, among `listing`'s (#370), for its badge and
 * the list's Category filter: null for a model with no `category`, one the
 * listing's categories don't name, and before format 14, as for no model or no
 * listing yet -- so a format 13 listing's models wear no badge.
 */
export function categoryOf(model, listing) {
    const id = model ? model.category : null;
    const category = typeof id === 'string' && id
        ? categoriesOf(listing).find((each) => Boolean(each) && each.id === id)
        : null;

    return category || null;
}

/**
 * whether a value is a hold the pages know: 1, 5 or 20 days, Combined, a
 * home-values model's 1, 3 or 12 months, '3m' (#350), 5, 15 or 30 minutes,
 * '15m' (#361), the option pairs' 30 days (#365), next week, '2w' (#370), or the
 * Chip equipment moves' 3 days, the number 3 (#393).
 */
export function isHold(hold) {
    return ALL_HOLDS.some((each) => each.days === hold);
}

/**
 * whether a hold is one of 5-minute moves', of minutes (#361): '5m', '15m' or
 * '30m', and never a home-values model's '3m', which is months.
 */
export function isMinuteHold(hold) {
    return MINUTE_HOLDS.some((each) => each.days === hold);
}

/**
 * how many minutes a minute hold looks ahead (#361): 5, 15 or 30, or null for a
 * hold that is not one.
 */
export function minutesIn(hold) {
    return isMinuteHold(hold) ? parseInt(hold, 10) : null;
}

/**
 * whether a task, or a model by its task, counts minutes where the others count
 * days (#361): 5-minute moves, `{ id: 'next-5-minutes' }`, and its model, `{
 * task: 'next-5-minutes' }`. False for nothing.
 */
export function inMinutes(source) {
    return Boolean(source) && (source.id === MINUTE_MOVES || source.task === MINUTE_MOVES);
}

/**
 * whether a task, or a model by its task, is of the option pairs (#365): `{ id:
 * 'option-pairs' }`, and its models, `{ task: 'option-pairs' }`. False for
 * nothing.
 */
export function inPairs(source) {
    return Boolean(source) && (source.id === PAIRS || source.task === PAIRS);
}

/**
 * whether a task, or a model by its task, is of the Refiner moves (#376): `{ id:
 * 'refiner-moves' }`, and its models, `{ task: 'refiner-moves' }`, as inPairs
 * reads the option pairs. False for nothing.
 */
export function inRefiners(source) {
    return Boolean(source) && (source.id === REFINERS || source.task === REFINERS);
}

/**
 * whether a task, or a model by its task, is of the Chip equipment moves (#393):
 * `{ id: 'chip-moves' }`, and its models, `{ task: 'chip-moves' }`, as
 * inRefiners reads the Refiner moves. False for nothing.
 */
export function inChips(source) {
    return Boolean(source) && (source.id === CHIP_MOVES || source.task === CHIP_MOVES);
}

/**
 * whether a task, or a model by its task, is of the VIX moves (#398): `{ id:
 * 'vix-moves' }`, and its models, `{ task: 'vix-moves' }`, as inChips reads the
 * Chip equipment moves. False for nothing.
 */
export function inVix(source) {
    return Boolean(source) && (source.id === VIX_MOVES || source.task === VIX_MOVES);
}

/**
 * whether a hold is a home-values model's, of months (#350): '1m', '3m' or
 * '12m', and never tables-minutes' '5m', which is minutes.
 */
export function isMonthHold(hold) {
    return MONTH_HOLDS.some((each) => each.days === hold);
}

/**
 * how many months a month hold looks ahead (#350): 1, 3 or 12, or null for a
 * hold that is not one.
 */
export function monthsIn(hold) {
    return isMonthHold(hold) ? parseInt(hold, 10) : null;
}

/**
 * whether a hold is the weather task's, next week (#370): '2w', and never a
 * month hold or a minute hold.
 */
export function isWeekHold(hold) {
    return WEEK_HOLDS.some((each) => each.days === hold);
}

//
// whether a table keyed by tasks' ids has an entry for `id`, and not merely one
// every object has, as 'constructor' (#370)
//
function hasEntry(table, id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(table, id);
}

/**
 * the period a task, or a model by its task, counts in (#370): 'month' for Home
 * values (#350), `{ id: 'home-values' }` and its models, `{ task: 'home-values'
 * }`, 'week' for Weather alerts, `{ id: 'weather-alerts' }` and its models, and
 * 'day' for every other task and model, as for nothing -- see PERIODS. A task is
 * read by its `id`, and a model by its `task`.
 */
export function periodOf(source) {
    if (!source) {
        return 'day';
    }

    if (hasEntry(PERIODS, source.id)) {
        return PERIODS[source.id];
    }

    return hasEntry(PERIODS, source.task) ? PERIODS[source.task] : 'day';
}

/**
 * whether a task, or a model by its task, counts months where the others count
 * days (#350): Home values, `{ id: 'home-values' }`, and its models, `{ task:
 * 'home-values' }`. False for nothing. Read from periodOf's table (#370).
 */
export function inMonths(source) {
    return periodOf(source) === 'month';
}

/**
 * whether a task, or a model by its task, counts weeks where the others count
 * days (#370): Weather alerts, `{ id: 'weather-alerts' }`, and its models, `{
 * task: 'weather-alerts' }`, as inMonths reads Home values. False for nothing.
 */
export function inWeeks(source) {
    return periodOf(source) === 'week';
}

/**
 * the key a hold's scores are given under (#300): '5d', or 'combined' -- the
 * listing's `holds` keys them so -- and a month hold by itself, '3m' (#350), as a
 * minute hold is, '15m' (#361), and next week, '2w' (#370), as the listing's
 * `holds` keys a weather model's.
 */
export function holdKey(hold) {
    return NAMED_HOLDS.includes(hold) ? hold : `${hold}d`;
}

/**
 * the column a score is in for a hold (#279): 'top10_gain_5d', or from format
 * 5 'loss_combined' (#300), or the score's own for no hold. A home-values
 * model's 1-month hold's are its own too, and its others' 'loss_3m' (#350), as
 * the 5-minute hold's are, and the 15-minute's 'loss_15m' (#361) -- and next
 * week's are a weather model's own, its one hold (#370).
 */
export function columnOf(key, hold = null) {
    return hold && hold !== ONE_MONTH && hold !== FIVE_MINUTES && hold !== NEXT_WEEK ? `${key}_${holdKey(hold)}` : key;
}

/**
 * the holds a track record has columns for (#279): an options model's three,
 * and from format 5 a stock model's and Combined (#300). None for a stock
 * model's before then.
 *
 * A home-values model's record, a row per `month` (#350), has its 1-month hold
 * in its own columns, and the 3 and 12-month holds where it has columns for
 * them -- and never a hold of days. It is the record whose every row's `day` is
 * its `month`, as the worker makes them only for a record kept by month. A
 * daily record with a `month` column too keeps its own days and its holds of
 * days: its first day may fall on a 1st, so its first row alone cannot tell.
 *
 * The record of 5-minute moves (#361) has its 5-minute hold in its own columns,
 * and is told by the columns of its 15 and 30-minute holds, which no other
 * record has.
 *
 * An option pairs model's record (#365) has its 20-day hold in its own columns
 * and again ending `_20d`, and is told by the columns of its 30-day hold, which
 * no other record has: its holds are the pairs' it has columns for, never a stock
 * model's 1 or 5 days or Combined.
 *
 * A Chip equipment moves model's record (#393) has its 3-day hold in its own
 * columns and again ending `_3d`, and is told by those, which no other record
 * has: its holds are 3 and 5 days, and 20 where it has columns ending `_20d`, as
 * from format 21 on (#395), never a stock model's 1 day or Combined.
 *
 * A VIX moves model's record (#398) has its 5-day hold in its own columns and
 * again ending `_5d`, and its 20-day one ending `_20d`: its holds are those two,
 * as a stock model's are the ones it has columns for.
 */
export function holdsOf(rows) {
    const first = Array.isArray(rows) && rows.length ? rows[0] : null;
    const keys = first && first.score ? Object.keys(first.score) : [];
    const has = (hold) => keys.some((key) => key.endsWith(`_${holdKey(hold.days)}`));

    if (first && rows.every((row) => Boolean(row.month) && row.month === row.day)) {
        return MONTH_HOLDS.filter((hold) => hold.days === ONE_MONTH || has(hold));
    }

    const minutes = MINUTE_HOLDS.filter((hold) => hold.days === FIVE_MINUTES || has(hold));

    if (minutes.length > 1) {
        return minutes;
    }

    if (CHIPS_OWN.some(has)) {
        return CHIP_HOLDS.filter(has);
    }

    return (PAIRS_OWN.some(has) ? PAIR_HOLDS : DAY_HOLDS).filter(has);
}

/**
 * the holds the listing gives a model's scores on, from format 5 on (#300) --
 * see worker/model/report.js -- or none for a listing before it. A home-values
 * model's are its months, '1m', '3m' and '12m' (#350), and those of 5-minute
 * moves its minutes, '5m', '15m' and '30m' (#361), and a Chip equipment moves
 * model's 3 and 5 days, '3d' and '5d' (#393), and from format 21 on 20, '20d'
 * (#395), and a VIX moves model's 5 and 20, '5d' and '20d' (#398). Only the holds
 * the model predicts: the listing gives tables-gnn-prices
 * the holds of its task, and all but the first will never have a score -- see
 * PREDICTS_ONLY.
 */
export function listedHolds(model) {
    return model && model.holds ? holdsPredicted(model, ALL_HOLDS).filter((hold) => model.holds[holdKey(hold.days)]) : [];
}

/**
 * the holds the listing gives any of `models`' scores on (#300), in a picker's
 * order: those /model's list of their task offers, of months for Home values
 * (#350).
 */
export function holdsAmong(models) {
    return ALL_HOLDS.filter((hold) => models.some((model) => listedHolds(model).includes(hold)));
}

/**
 * the holds a task's pickers offer where the listing names none of its models'
 * (#311): an options task's three, and a stock task's three and Combined, each
 * grayed out until its first result comes in -- see emptyHolds. Home values'
 * are its 1, 3 and 12 months (#350), and 5-minute moves' its 5, 15 and 30
 * minutes (#361), which no task of days is offered. The option pairs' are their
 * 20 and 30 days (#365), with no Combined: they trade no options, and are no
 * stocks either. Weather alerts' is next week alone (#370), which its list
 * offers no picker for. The Chip equipment moves' are their 3, 5 and 20 days
 * (#393, #395), with no Combined either, and the VIX moves' their 5 and 20
 * (#398).
 */
export function holdsFor(task) {
    if (inMonths(task)) {
        return MONTH_HOLDS;
    }

    if (inWeeks(task)) {
        return WEEK_HOLDS;
    }

    if (inMinutes(task)) {
        return MINUTE_HOLDS;
    }

    if (inPairs(task)) {
        return PAIR_HOLDS;
    }

    if (inChips(task)) {
        return CHIP_HOLDS;
    }

    if (inVix(task)) {
        return VIX_HOLDS;
    }

    return tradesOptions(task) ? HOLDS : DAY_HOLDS;
}

/**
 * a hold as the pages name it: '5-day hold', or 'combined' in a line of text
 * (#300) -- its picker's button is 'Combined' -- or '3-month hold' (#350), or
 * '15-minute hold' (#361). The weather task's is 'next week' (#370), its label
 * in a line of text, as Combined's is: it is no length of time a pick is held
 * for, but the week a prediction is of.
 */
export function holdName(hold) {
    if (isWeekHold(hold)) {
        return 'next week';
    }

    return hold === COMBINED ? COMBINED : `${lengthOf(hold)} hold`;
}

//
// how long a hold is, before the word it measures: '5-day', '3-month' (#350),
// '15-minute' (#361)
//
function lengthOf(hold) {
    if (isMinuteHold(hold)) {
        return `${minutesIn(hold)}-minute`;
    }

    return isMonthHold(hold) ? `${monthsIn(hold)}-month` : `${hold}-day`;
}

/**
 * a hold as its picker names it: '5 days', or 'Combined', or '3 months' (#350),
 * or '15 minutes' (#361).
 */
export function holdLabel(hold) {
    return (ALL_HOLDS.find((each) => each.days === hold) || { label: `${hold} days` }).label;
}

/**
 * a hold named after a score's name, where a label names it (#300): ', 5-day
 * hold' or ', combined', and nothing for no hold. /model's list leaves the
 * 1-day hold unnamed too, `quiet`, so it reads as it did before format 5 until
 * another hold is picked; a model's page names it, beside its picker. A
 * home-values model's 1-month hold is left unnamed as the 1-day hold is (#350),
 * and so is the 5-minute hold (#361): its scores are the listing's own. So are a
 * weather model's on next week, its one hold (#370), and a Chip equipment moves
 * model's on 3 days, its first (#393).
 */
export function namedHold(hold, quiet = false) {
    return hold && !(quiet && FIRST_HOLDS.includes(hold)) ? `, ${holdName(hold)}` : '';
}

/**
 * the scores of a task's that a hold has none of (#300): the top 10's on
 * Combined, which its picker offers disabled, and none on any other hold.
 */
export function heldOut(task, hold) {
    return hold === COMBINED ? scoresFor(task).filter((key) => !COMBINED_SCORES.includes(key)) : [];
}

/**
 * the score a page shows on a hold (#300): the one picked, or loss on Combined
 * where it is one of the top 10's, which Combined has none of. Only shown: the
 * one picked is kept, and comes back on another hold.
 */
export function scoreOnHold(score, hold) {
    return hold === COMBINED && !COMBINED_SCORES.includes(score) ? DEFAULT_SCORE : score;
}

/**
 * how many trading days after its prediction each of a hold's results comes in
 * (#300): an options model's a day after its sell day (#279), and a stock
 * model's on its sell day -- the next trading day for the 1-day hold, 6 for the
 * 5-day and 21 for the 20-day -- and Combined's with its 20-day result.
 *
 * A home-values model's come in by month, not trading days (#350): this many
 * months after its prediction, 1, 3 or 12 -- see monthResultDay for the day.
 * Those of 5-minute moves are all in the same day, once its minutes are: 0 (#361).
 * A weather model's come in by week (#370): 2 weeks after its prediction, on the
 * Monday night after the week it predicts -- see weekScored for the day. A Chip
 * equipment moves model's come in on its sell day (#393), 4 trading days after
 * its call on the 3-day hold, 6 on the 5-day and 21 on the 20-day (#395) -- see
 * sellDay. A VIX moves model buys nothing (#398), so its come in on the day the
 * hold ends, 5 trading days after its call and 20 -- see holdEnd.
 */
export function resultDays(task, hold) {
    if (inVix(task)) {
        return hold;
    }

    if (hold === COMBINED) {
        return resultDays(task, 20);
    }

    if (isMonthHold(hold)) {
        return monthsIn(hold);
    }

    if (isWeekHold(hold)) {
        return WEEKS_AHEAD + 1;
    }

    if (isMinuteHold(hold)) {
        return 0;
    }

    return tradesOptions(task) || hold !== DEFAULT_HOLD ? hold + 1 : 1;
}

//
// when each result of 5-minute moves comes in, on any of its holds (#361)
//
const MINUTES_IN = 'once the day’s minutes are in';

/**
 * when each of a hold's results comes in, after its prediction (#300): 'the next
 * trading day', or '6 trading days after its prediction' -- or after `whose`,
 * 'the prediction', where a line names no one prediction. A home-values model's
 * by month (#350): 'a month after its prediction', '3 months after the
 * prediction'. One of 5-minute moves', 'once the day’s minutes are in' (#361).
 * A weather model's by week (#370): '2 weeks after its prediction'.
 */
export function comesIn(task, hold, whose = 'its') {
    const days = resultDays(task, hold);

    if (isMinuteHold(hold)) {
        return MINUTES_IN;
    }

    if (isMonthHold(hold)) {
        return `${days === 1 ? 'a month' : `${days} months`} after ${whose} prediction`;
    }

    if (isWeekHold(hold)) {
        return `${days} weeks after ${whose} prediction`;
    }

    return days === 1 ? 'the next trading day' : `${days} trading days after ${whose} prediction`;
}

/**
 * when a hold's results come in, as a line under its name says it on a model's
 * page (#300): 'Comes in 6 trading days after the prediction', or Combined's
 * 'Comes in with the day’s 20-day result'.
 */
export function comesInLine(task, hold) {
    return `Comes in ${hold === COMBINED ? 'with the day’s 20-day result' : comesIn(task, hold, 'the')}`;
}

/**
 * the same in fewer words, where a row names what it is (#300): 'the next
 * trading day', '6 trading days later', or Combined's 'with the 20-day result'
 * -- or a month hold's '1 month later', '3 months later' (#350), or a minute
 * hold's 'once the day’s minutes are in' (#361). Next week's says after what, as
 * a weather model's page has it (#370): '2 weeks after it’s made'.
 */
export function resultLag(task, hold) {
    const days = resultDays(task, hold);

    if (hold === COMBINED) {
        return 'with the 20-day result';
    }

    if (isMinuteHold(hold)) {
        return MINUTES_IN;
    }

    if (isMonthHold(hold)) {
        return `${days} ${days === 1 ? 'month' : 'months'} later`;
    }

    if (isWeekHold(hold)) {
        return `${days} weeks after it’s made`;
    }

    return days === 1 ? 'the next trading day' : `${days} trading days later`;
}

/**
 * one of a hold's results as a sentence names it (#300): '5-day result', or
 * 'combined score', or '3-month result' (#350), or '15-minute result' (#361),
 * or a weather model's 'weekly result' (#370).
 */
export function resultName(hold) {
    if (isWeekHold(hold)) {
        return 'weekly result';
    }

    return hold === COMBINED ? 'combined score' : `${lengthOf(hold)} result`;
}

/**
 * what a hold with no results yet shows in place of its figures and its chart
 * (#279, #300): 'No 5-day results yet: each one comes in 6 trading days after
 * its prediction.' A month hold's by month (#350): 'No 3-month results yet:
 * each one comes in 3 months after its prediction.' -- see firstMonthLine for
 * one whose first month is known. For no hold, as on the page of a model that
 * predicts one and names none (#361), 'No results yet: each one comes in the next
 * trading day.'
 *
 * Where the day the first comes in is known, `first`, as an option pairs model's
 * is from the night it went live (#365) -- see firstResultDay -- it says that day
 * instead: 'No 20-day results yet: the first comes in on Thu, Jan 14.'
 */
export function noResultsYet(task, hold = null, first = null) {
    if (first) {
        return `No ${hold ? resultName(hold) : 'result'}s yet: the first comes in on ${weekDay(first)}.`;
    }

    if (!hold) {
        return `No results yet: each one comes in ${comesIn(task, DEFAULT_HOLD)}.`;
    }

    const when = hold === COMBINED ? `with its day’s 20-day result, ${comesIn(task, hold)}` : comesIn(task, hold);

    return `No ${resultName(hold)}s yet: each one comes in ${when}.`;
}

/**
 * a hold as a sentence puts it after 'on' (#279, #300): ' on the 5-day hold', or
 * ' on the combined score', and nothing for no hold.
 */
export function onThe(hold) {
    if (!hold) {
        return '';
    }

    return hold === COMBINED ? ' on the combined score' : ` on the ${holdName(hold)}`;
}

//
// what the weather task's one hold is (#370), next week, as the line under a
// weather model's name says it on its page and on /model's list alike: when each
// prediction is made, which week it is of, and when it's scored -- see weekMade
// and weekScored
//
export const WEEK_LINE = 'Made each Monday night, for the Monday-to-Sunday week that starts the following Monday, and scored once that week is over.';

//
// what the Refiner moves' one hold is (#376), as the line under the score picker
// of their list says it, of every pick at once: not every model has both. A
// model's page says its picked pick's own instead -- see pickLine
//
export const REFINER_LINE = '20-day hold: each pick is bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later. Its picks are Valero, and five refiners averaged: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66. Not every model has both.';

/**
 * what a stock model's hold is, and when its results come in, as the line
 * under its pickers says it (#300): '20-day hold: bought at 9:40 AM on the next
 * trading day and sold at 3:40 PM 20 trading days later. Each result comes in 21
 * trading days after its prediction, about a month.' The 5-day hold's says it
 * runs over the days an options model's 5-day hold does.
 *
 * A home-values model's month hold says what it predicts and when each result
 * comes in (#350): '3-month hold: how much each ZIP code’s home value changes
 * over the next 3 months. Each result comes in 3 months later.' One of 5-minute
 * moves' says which minutes of the day it runs over -- see minuteLine (#361) --
 * and one of the option pairs' when the call and the put are bought and sold --
 * see pairLine (#365). The weather task's one hold says when each prediction is
 * made, which week it is of, and when it's scored, WEEK_LINE (#370), for no hold
 * too, as its page draws no picker. The Refiner moves' says when every pick is
 * bought and sold, REFINER_LINE (#376), on any hold or none. One of the Chip
 * equipment moves' says when the four are bought and sold -- see chipLine
 * (#393) -- and one of the VIX moves' what is called and when it's scored -- see
 * vixLine (#398).
 */
export function holdLine(task, hold) {
    if (inRefiners(task)) {
        return REFINER_LINE;
    }

    if (inWeeks(task) || isWeekHold(hold)) {
        return WEEK_LINE;
    }

    if (inPairs(task)) {
        return pairLine(hold);
    }

    if (inChips(task)) {
        return chipLine(hold);
    }

    if (inVix(task)) {
        return vixLine(hold);
    }

    if (isMinuteHold(hold)) {
        return minuteLine(hold);
    }

    if (isMonthHold(hold)) {
        const months = monthsIn(hold);

        return months === 1
            ? '1-month hold: how much each ZIP code’s home value changes from the month the prediction is made with to the next. Each result comes in a month later, once the next month of home values counts, from the 20th of the month after it.'
            : `${holdName(hold)}: how much each ZIP code’s home value changes over the next ${months} months. Each result comes in ${months === 12 ? 'a year' : `${months} months`} later.`;
    }

    if (hold === COMBINED) {
        return 'Combined: the average of the 1, 5 and 20-day scores of the same prediction days, beside the same average of the baseline’s. It comes in with the 20-day result, so it runs about a month behind the 1-day hold.';
    }

    if (hold === DEFAULT_HOLD) {
        return `1-day hold: from 9:40 AM to 3:40 PM on the next trading day, as the model predicts today. Each result comes in ${comesIn(task, hold)}.`;
    }

    const days = hold === 5 ? ', the days the options models’ 5-day hold uses' : '';

    return `${holdName(hold)}: bought at 9:40 AM on the next trading day and sold at 3:40 PM ${hold} trading days later${days}. Each result comes in ${comesIn(task, hold)}${hold === 20 ? ', about a month' : ''}.`;
}

//
// what a minute hold is (#361), as the line under its pickers says it on the
// model's page and on /model's list alike: '15-minute hold: from each 5-minute
// mark to 15 minutes later, 9:35 AM to 3:45 PM.'
//
function minuteLine(hold) {
    const { until } = MINUTE_HOLDS.find((each) => each.days === hold);

    return `${holdName(hold)}: from each 5-minute mark to ${minutesIn(hold)} minutes later, 9:35 AM to ${until}.`;
}

//
// what an option pairs model's hold is (#365), as the line under its pickers says
// it on the model's page and on /model's list alike: '20-day hold: the call and
// the put are bought at the 9:40 AM ask on the next trading day and sold at the
// 3:40 PM bid 20 trading days later.'
//
function pairLine(hold) {
    return `${holdName(hold)}: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid ${hold} trading days later.`;
}

//
// what a Chip equipment moves model's hold is (#393), as the line under its
// pickers says it on the model's page and on /model's list alike: '3-day hold:
// Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40
// AM ask on the next trading day and sold at the 3:40 PM bid 3 trading days
// later, and their four gains averaged.'
//
function chipLine(hold) {
    return `${holdName(hold)}: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid ${hold} trading days later, and their four gains averaged.`;
}

//
// what a VIX moves model's hold is (#398), as the line under its pickers says it
// on the model's page and on /model's list alike: '5-day hold: whether the VIX
// closes higher 5 trading days later than it closed that day. Scored that night.'
//
function vixLine(hold) {
    return `${holdName(hold)}: whether the VIX closes higher ${hold} trading days later than it closed that day. Scored that night.`;
}

/**
 * what the hold a list of /model is on is, as the line under its pickers says
 * it (#300): a task of stocks' and a task of options' in their own words,
 * '5-day hold: sold at the 3:40 PM bid 5 trading days after the buy day.' Home
 * values' month holds in theirs (#350): '3-month hold: from a month’s home
 * values to those 3 months later. Each result comes in once that month’s values
 * are in, about the 20th of the month after it.' And the minute holds of 5-minute
 * moves as their model's page does (#361), as are the option pairs' (#365), the
 * Chip equipment moves' (#393), the VIX moves' (#398) and the weather task's next
 * week, WEEK_LINE (#370). The Refiner moves' list says REFINER_LINE (#376), on its
 * 20-day hold or none.
 */
export function listLine(task, hold) {
    if (inRefiners(task)) {
        return REFINER_LINE;
    }

    if (inWeeks(task) || isWeekHold(hold)) {
        return WEEK_LINE;
    }

    if (inPairs(task)) {
        return pairLine(hold);
    }

    if (inChips(task)) {
        return chipLine(hold);
    }

    if (inVix(task)) {
        return vixLine(hold);
    }

    if (isMinuteHold(hold)) {
        return minuteLine(hold);
    }

    if (isMonthHold(hold)) {
        const after = 'Each result comes in once that month’s values are in, about the 20th of the month after it.';

        return hold === ONE_MONTH
            ? `1-month hold: from a month’s home values to the next month’s. ${after}`
            : `${holdName(hold)}: from a month’s home values to those ${monthsIn(hold)} months later. ${after}`;
    }

    if (tradesOptions(task)) {
        return hold === DEFAULT_HOLD
            ? '1-day hold: bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid the day after.'
            : `${holdName(hold)}: sold at the 3:40 PM bid ${hold} trading days after the buy day.`;
    }

    if (hold === COMBINED) {
        return 'Combined: the average of the 1, 5 and 20-day scores of the same prediction days, in with the 20-day result. The top 10 has none.';
    }

    return hold === DEFAULT_HOLD
        ? '1-day hold: from 9:40 AM to 3:40 PM on the next trading day, as the stock models predict today.'
        : `${holdName(hold)}: bought at 9:40 AM on the next trading day and sold at 3:40 PM ${hold} trading days later. Each result comes in ${comesIn(task, hold)}.`;
}

/**
 * the note after a Hold picker's name (#311): how long a task's options or
 * stocks are held, and while any of its holds is grayed out, `grayed`, why --
 * see emptyHolds. A task of stocks' says what Combined is too. Home values'
 * says how far ahead each prediction looks, and has no Combined (#350), as
 * 5-minute moves' does (#361). The option pairs' says how long each pair is
 * held, and has no Combined either (#365), and the Chip equipment moves' how
 * long their four stocks are, with none (#393). The VIX moves' says how far ahead
 * each call looks, with none (#398). Null for weather alerts (#370), whose one
 * hold no picker offers.
 */
export function holdNote(task, grayed = false) {
    if (inWeeks(task)) {
        return null;
    }

    const options = tradesOptions(task);
    const months = inMonths(task);
    const minutes = inMinutes(task);
    const pairs = inPairs(task);
    const chips = inChips(task);
    const vix = inVix(task);
    let held = `How long each ${options ? 'option' : 'stock'} is held before it’s sold.`;

    if (months) {
        held = 'How far ahead each prediction looks: 1, 3 or 12 months.';
    } else if (minutes) {
        held = 'How far ahead each prediction looks.';
    } else if (pairs) {
        held = 'How long each pair is held before it’s sold.';
    } else if (chips) {
        held = 'How long the four are held before they’re sold.';
    } else if (vix) {
        held = 'How far ahead each call looks.';
    }

    return [
        held,
        grayed ? 'A hold is grayed out until its first results come in.' : '',
        options || months || minutes || pairs || chips || vix ? '' : 'Combined is the average of the three.',
    ].filter(Boolean).join(' ');
}

//
// what the pages say of each of the Refiner moves' picks (#376), by the id the
// summary gives it -- Valero's stock, `VLO`, and five refiners' averaged,
// `refiners5`, exactly the api's ids:
//
//     line      the line under a model's pickers while it is picked -- see
//               pickLine
//     called    the pick as a sentence names it
//     whose     whose the score card's rows are, as its note says it -- see
//               refinerCardNote
//
const PICK_WORDS = {
    VLO: {
        line: '20-day hold: Valero’s shares are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.',
        called: 'Valero',
        whose: 'Valero’s',
    },
    refiners5: {
        line: '20-day hold: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66 are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later, and their five moves averaged.',
        called: 'the five refiners',
        whose: 'the five refiners’',
    },
};

/**
 * the line under a Refiner moves model's pickers on its page (#376): what its
 * picked pick is, by its id, and when it is bought and sold -- for 'VLO',
 * '20-day hold: Valero’s shares are bought at the 9:40 AM ask ...', and for
 * 'refiners5', the five refiners, each bought, and their five moves averaged.
 * Nothing for any other id, or none.
 */
export function pickLine(pickId) {
    return hasEntry(PICK_WORDS, pickId) ? PICK_WORDS[pickId].line : '';
}

//
// the note after the Pick picker's name on a Refiner moves model's page (#376),
// as the Hold picker's says what a hold is -- see parts.jsx's PickPicker
//
export const PICK_NOTE = 'Which stock, or group of stocks, each figure is of.';

//
// what a Refiner moves model's Up/down accuracy is (#376), as the note on its row
// on /model says it -- see noteOf: over every pick it has, one or two, which its
// page's score card names -- see refinerCardNote
//
export const REFINER_NOTE = 'The percent of calls, up or down, that were right, over its picks, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often its picks went up.';

//
// what a Refiner moves model's Loss and Up/down AUC are (#376), by the calls they
// are over, `over`: 'over its picks' in the notes on its row on /model -- see
// REFINER_LOSS_NOTE and REFINER_AUC_NOTE -- and on its page's score card 'over
// both picks', or its one pick by name, 'for Valero' -- see refinerCardNote. The
// baseline of both is the same model trained without the floods
//
const FLOOD_NOTES = {
    loss: (over) => `How far off its chances of going up were, ${over}, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods.`,
    auc_up: (over) => `How well its chances rank the calls that went up above the ones that went down, ${over} on the last 20 scored nights: 0.5 is a coin flip, and higher is better. The baseline is the same model trained without the floods.`,
};

//
// what a Refiner moves model's Loss and Up/down AUC are (#376), as the notes on
// its row on /model say them -- see noteOf
//
export const REFINER_LOSS_NOTE = FLOOD_NOTES.loss('over its picks');
export const REFINER_AUC_NOTE = FLOOD_NOTES.auc_up('over its picks');

//
// the note on each of the Refiner moves' scores (#376), by its key -- see noteOf
//
const REFINER_NOTES = {
    loss: REFINER_LOSS_NOTE,
    auc_up: REFINER_AUC_NOTE,
    acc_up: REFINER_NOTE,
};

//
// whether a value is a count: a whole number, none or more (#376)
//
function whole(value) {
    return Number.isInteger(value) && value >= 0;
}

//
// a count of something with its noun (#376), '1 night' or '39 nights'
//
function countOf(count, one, many) {
    return `${count} ${count === 1 ? one : many}`;
}

//
// a pick's words in PICK_WORDS, or for a pick they have none of, its own name as
// the summary's `picks` give it, `picks` -- 'the pick' where they give none
// (#376)
//
function pickWords(pickId, picks) {
    if (hasEntry(PICK_WORDS, pickId)) {
        return PICK_WORDS[pickId];
    }

    const listed = (Array.isArray(picks) ? picks : []).find((each) => Boolean(each) && each.id === pickId);
    const called = listed && listed.name ? listed.name : 'the pick';

    return { called: called, whose: `${called}’s` };
}

//
// how many separate 20-day windows a pick's scored nights make (#376): its
// summary's `windows`, which the api counts as its `nights` over 20 rounded down,
// or that count where it gives none. Null where it gives neither
//
function windowsOf(stats) {
    if (whole(stats.windows)) {
        return stats.windows;
    }

    return whole(stats.nights) ? Math.floor(stats.nights / REFINER_HOLD) : null;
}

/**
 * the note on a Refiner moves model's score card (#376): what the score is, over
 * both its picks where it has two, `picks`, the summary's [{ id, name }] -- 'The
 * percent of calls, up or down, that were right, over both picks, averaged over
 * the last 20 scored nights. ...' -- or of its one, by name -- '... how often
 * Valero went up.' That is Up/down accuracy's; on Loss and Up/down AUC, `score`,
 * it says what their notes on /model say, over both picks or for its one by
 * name -- 'How far off its chances of going up were, for Valero, averaged ...'
 * -- and that the baseline is the same model trained without the floods -- see
 * FLOOD_NOTES.
 *
 * Where the picked pick's figures, `stats`, its entry in the summary's
 * `averages.picks`, have nights scored, it says whose the rows under the score
 * are, `pick` the picked pick's id, and what a window is: ' The rows under it
 * are Valero’s, over all 105 scored nights. Nights next to each other share most
 * of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in
 * a year.'
 */
export function refinerCardNote(picks, pick, stats, score = REFINER_SCORE) {
    const two = Array.isArray(picks) && picks.length > 1;
    const words = pickWords(pick, picks);
    const note = hasEntry(FLOOD_NOTES, score)
        ? FLOOD_NOTES[score](two ? 'over both picks' : `for ${words.called}`)
        : `The percent of calls, up or down, that were right${two ? ', over both picks' : ''}, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often ${two ? 'the picks' : words.called} went up.`;
    const nights = stats ? stats.nights : null;

    if (!whole(nights) || nights < 1) {
        return note;
    }

    const all = nights === 1 ? 'its 1 scored night' : `all ${nights} scored nights`;
    const make = `${countOf(nights, 'night', 'nights')} ${nights === 1 ? 'makes' : 'make'} ${countOf(windowsOf(stats), 'separate 20-day window', 'separate 20-day windows')}`;

    return `${note} The rows under it are ${words.whose}, over ${all}. Nights next to each other share most of their 20 days, so ${make}. About 12 fit in a year.`;
}

/**
 * what a Refiner moves model's baseline on a score is called (#376), as the gap
 * after the score names it: on Loss and Up/down AUC the same model trained
 * without the floods, WITHOUT_FLOODS -- '▲ 0.004 better than without the floods,
 * 0.692' -- and on Up/down accuracy always calling up, ALWAYS_UP, as on any
 * other score.
 */
export function refinerBaseline(score) {
    return score === 'loss' || score === 'auc_up' ? WITHOUT_FLOODS : ALWAYS_UP;
}

/**
 * what a gap of none says beside a baseline called `name` (#376): 'level with
 * always up', or for the same model without the floods, 'the same as without
 * the floods', which reads where 'level with without the floods' would not.
 */
export function levelWith(name) {
    return name === WITHOUT_FLOODS ? `the same as ${name}` : `level with ${name}`;
}

/**
 * a Refiner moves model's figure on a score (#376), as every model's prints --
 * see formatScore: Loss and Up/down AUC to three places, '0.687', Up/down
 * accuracy as a percent to one, '57.1%' -- and a dash for none, as for Loss and
 * Up/down AUC until the api gives them.
 */
export function refinerFigure(value, score) {
    return formatScore(value, score);
}

/**
 * a share as a Refiner moves model's figures print it (#376): '57.1%' for 0.571,
 * as Up/down accuracy prints -- see refinerFigure -- and a dash for none.
 */
export function percentOf(value) {
    return refinerFigure(value, REFINER_SCORE);
}

/**
 * the rows of a Refiner moves model's score card for one of its picks (#376),
 * from its entry in the summary's `averages.picks`, `stats`, over every night
 * scored: how often it was called right, beside always up -- { name: 'Valero,
 * called right', value: '57.1%, always up 54.3%' } -- how often it went up on the
 * nights the floods pushed the call toward up, and on the other nights --
 * '66.7% of 39 nights', '1 night' for one -- and how many separate 20-day windows
 * those nights make, '5, about 12 a year'. A share the summary gives none of is a
 * dash, as on the nights the floods never pushed toward up, and so is a count it
 * gives none of, share and all. None for no entry.
 */
export function pickRows(stats) {
    if (!stats) {
        return [];
    }

    const nightsOf = (share, count) => (whole(count) ? `${percentOf(share)} of ${countOf(count, 'night', 'nights')}` : '–');
    const windows = windowsOf(stats);

    return [
        {
            name: stats.name ? `${stats.name}, called right` : 'Called right',
            value: `${percentOf(stats.right)}, ${ALWAYS_UP} ${percentOf(stats.always_up)}`,
        },
        { name: 'Went up when the floods pushed toward up', value: nightsOf(stats.rose_leaned_up, stats.leaned_up_nights) },
        { name: 'Went up on the other nights', value: nightsOf(stats.rose_other, stats.other_nights) },
        { name: 'Separate 20-day windows', value: windows === null ? '–' : `${windows}, about 12 a year` },
    ];
}

/**
 * a model's scores on a hold (#300): the listing's `holds` entry's, `score`,
 * `baseline` and `days`, with `hold` the one they are of -- or, for no hold, or
 * one the listing gives none of, as a listing before format 5, its own scores
 * and scored days, of no hold. A weather model's on its one hold, '2w', are its
 * `holds` entry's, as any model's (#370).
 */
export function scoresOn(model, hold = null) {
    const held = hold && model.holds ? model.holds[holdKey(hold)] : null;

    return held
        ? { score: held.score, baseline: held.baseline, days: held.days, hold: hold }
        : { score: model.score, baseline: model.baseline, days: model.scored_days, hold: null };
}

/**
 * which stage a Chip equipment moves model is in on a hold (#393), 3, 5 or 20
 * days, each of which is in its own -- see scoresOn. Every page and row that
 * reads differently by stage asks it:
 *
 *     'waiting'    no night is scored on the hold yet: its `score` and its
 *                  `baseline` are null
 *     'no-call'    nights are scored, none of them with a buy call: the scores in
 *                  `score` are null, and the baseline's are numbers
 *     'scored'     at least one buy call has a result on the hold
 *
 * For no hold, the stage of the listing's own scores, which are the 3-day hold's.
 * The 20-day hold's call options have a stage too (#395), by their own numbers in
 * the summary, handed as the hold's -- see chip-charts.jsx's CallOptions.
 */
export function chipStage(model, hold = null) {
    const { score, days } = scoresOn(model, hold);

    if (CHIP_SCORES.some((key) => scoreIn(score, key) !== null)) {
        return 'scored';
    }

    return days ? 'no-call' : 'waiting';
}

//
// a count with its noun, as countOf has it, but with its thousands set apart
// (#393), '1,004 nights': a Chip equipment moves model's scores take in every
// night since it started. A dash for a value that is no count
//
function groupedOf(count, one, many) {
    return whole(count) ? `${count.toLocaleString('en-US')} ${count === 1 ? one : many}` : '–';
}

/**
 * a count of nights as a Chip equipment moves model's lines say it (#393): '87
 * nights', '1 night', '1,004 nights', and a dash where there is no count.
 */
export function nightsWords(count) {
    return groupedOf(count, 'night', 'nights');
}

/**
 * how many of a Chip equipment moves model's scored nights had a buy call
 * (#393), as the line under its score says it: '18 buy calls in 87 nights', '1
 * buy call in 13 nights'. The listing counts the nights, and only the model's
 * summary the calls, so where it gives no count, as where it could not be had,
 * the line says the nights alone, '87 nights so far'.
 */
export function buyCallsLine(calls, nights) {
    return whole(calls)
        ? `${groupedOf(calls, 'buy call', 'buy calls')} in ${nightsWords(nights)}`
        : `${nightsWords(nights)} so far`;
}

/**
 * what a Chip equipment moves model's row says while nights are scored and no
 * buy call is (#393): 'No buy call scored yet, in 12 nights' -- see chipStage.
 */
export function noCallLine(nights) {
    return `No buy call scored yet, in ${nightsWords(nights)}`;
}

/**
 * which stage a VIX moves model is in on a hold (#398), 5 or 20 days, each of
 * which is in its own, as a Chip equipment moves model's are -- see chipStage:
 *
 *     'waiting'    no night is scored on the hold yet
 *     'no-call'    nights are scored, and none of them has a call that counts, so
 *                  there is no score: a model that makes a call only on some
 *                  nights can be here for months
 *     'scored'     at least one call has been right or wrong on the hold
 *
 * For no hold, the stage of the listing's own scores, which are the 5-day hold's.
 */
export function vixStage(model, hold = null) {
    const { score, days } = scoresOn(model, hold);

    if (scoreIn(score, VIX_SCORE) !== null) {
        return 'scored';
    }

    return days ? 'no-call' : 'waiting';
}

/**
 * what became of a night of a VIX moves model's track record, `row`, on `hold`
 * (#398), by what the row has of the hold -- see worker/model/report.js:
 *
 *     'waiting'    the hold hasn't ended yet, so there is no close for its end
 *     'no-call'    it has ended, and the model made no call that night
 *     'same'       the VIX closed exactly where it was, which counts for no call
 *     'right'      the VIX went the way it was called
 *     'wrong'      it went the other way
 *
 * 'waiting' for no row, as a night has none until its 5-day result is in.
 */
export function vixResult(row, hold) {
    if (!row || !finite(row[columnOf('close', hold)])) {
        return 'waiting';
    }

    if (!row[columnOf('call', hold)]) {
        return 'no-call';
    }

    const right = scoreIn(row.score, columnOf(VIX_SCORE, hold));

    if (right === null) {
        return 'same';
    }

    return right > 0 ? 'right' : 'wrong';
}

/**
 * how many of a VIX moves model's scored nights it made a call on (#398), as the
 * line under its score says it: '9 calls in 81 nights', '1 call in 5 nights'. The
 * listing counts the nights, and only the model's summary the calls, so where it
 * gives no count, as where it could not be had, the line says the nights alone,
 * '81 nights so far' -- as it does for no count of a model with a call on every
 * night.
 */
export function callsLine(calls, nights) {
    return whole(calls)
        ? `${groupedOf(calls, 'call', 'calls')} in ${nightsWords(nights)}`
        : `${nightsWords(nights)} so far`;
}

/**
 * the holds of `holds` a model has no result on yet (#300), which a picker
 * offers grayed out until one comes in: on a hold the listing gives, one it has
 * scored no day on, and otherwise one its track record, `rows`, has no day on --
 * or every one while the record is on its way. Never the first, which a page
 * opens on.
 */
export function emptyHolds(model, rows, holds) {
    return holds.slice(1).map((each) => each.days).filter((days) => {
        const listed = model.holds ? model.holds[holdKey(days)] : null;

        if (listed) {
            return !listed.days;
        }

        return !Array.isArray(rows) || !rows.some((row) => scoreIn(row.score, columnOf(DEFAULT_SCORE, days)) !== null);
    });
}

/**
 * a model's scores on a hold in /model's list (#300): the listing's, as
 * scoresOn gives them, or where the listing gives none on a hold past the
 * first -- an options model's before format 5 -- its track record's, `rows`:
 * each score's average on the newest day the hold has a result in, the
 * baseline's beside it, and how many days the hold has scored, as the listing's
 * `holds` will have them. `pending` while the record is on its way, and none
 * where it could not be had or has no columns for the hold. A weather model's on
 * next week are the listing's `holds` entry's, as any hold's, or where it gives
 * none its plain scores (#370), as the 1-day hold's and the 5-minute hold's are:
 * its track record has no columns of a hold.
 */
export function scoresAt(model, hold, rows) {
    const on = scoresOn(model, hold);

    if (on.hold || !hold || hold === DEFAULT_HOLD || hold === FIVE_MINUTES || hold === NEXT_WEEK) {
        return on;
    }

    if (rows === undefined) {
        return { score: null, baseline: null, days: 0, hold: hold, pending: true };
    }

    const scored = Array.isArray(rows) ? rows.filter((row) => scoreIn(row.score, columnOf(DEFAULT_SCORE, hold)) !== null) : [];
    const newest = scored.length ? scored[scored.length - 1] : null;
    const of = (field) => (newest
        ? Object.fromEntries(TASK_SCORES.map((each) => [each.key, scoreIn(newest[field], columnOf(each.key, hold))]))
        : null);

    return { score: of('average'), baseline: of('baseline_average'), days: scored.length, hold: hold };
}

/**
 * what a model's track record says of its days on a hold, under the record's
 * title (#300): that they are the predictions the site published (#320), and
 * when each day is scored -- 'The actual predictions the site published each
 * day, scored the next trading day', or on a longer hold once its sell day is in,
 * and that its newest days are not yet -- or Combined's average. For no hold,
 * once the day's prices are in.
 *
 * A home-values model's record goes by month (#350), each scored once the home
 * values its hold ends in count, beside the two simple guesses it is set
 * against: 'Each month’s prediction, scored once the home values for 3 months
 * later count, beside the two simple guesses.' The days of 5-minute moves are
 * scored once their minutes are in, on every hold (#361).
 *
 * A weather model's goes by week (#370), each scored once its week is over,
 * beside its baseline -- for no hold too, as its page names none.
 */
export function trackLine(task, hold) {
    if (inWeeks(task) || isWeekHold(hold)) {
        return 'Each Monday’s prediction, scored once its week is over, beside the baseline.';
    }

    if (!hold) {
        return 'The actual predictions the site published each day, scored once that day’s prices are in.';
    }

    if (isMinuteHold(hold)) {
        return 'The actual predictions the site published each day, scored once that day’s minutes are in.';
    }

    if (isMonthHold(hold)) {
        return `Each month’s prediction, scored once the home values for ${hold === ONE_MONTH ? 'the month after it' : `${monthsIn(hold)} months later`} count, beside the two simple guesses.`;
    }

    if (hold === COMBINED) {
        return 'The average of each day’s 1, 5 and 20-day scores, in once its 20-day result is.';
    }

    if (resultDays(task, hold) === 1) {
        return 'The actual predictions the site published each day, scored the next trading day.';
    }

    return `The actual predictions the site published each day, scored once the ${holdName(hold)}’s sell day is in, ${resultLag(task, hold)}. The newest days aren’t in yet.`;
}

//
// a few holds in a line of text: '1 day', '1 and 5 days', '1, 5 and 20 days', or
// '5, 15 and 30 minutes' (#361), or nothing for none
//
function listDays(holds) {
    if (!holds.length) {
        return '';
    }

    const counts = holds.map((hold) => minutesIn(hold) || hold);
    const words = counts.length === 1 ? String(counts[0]) : `${counts.slice(0, -1).join(', ')} and ${counts[counts.length - 1]}`;
    const unit = isMinuteHold(holds[0]) ? 'minute' : 'day';

    return `${words} ${unit}${counts.length === 1 && counts[0] === 1 ? '' : 's'}`;
}

//
// a hold's entry in HOLD_SCHEDULE, which is the stock models': none for an option
// pairs model (#365), whose 20 days are on from its first night
//
function planOf(model, hold) {
    return inPairs(model) ? null : HOLD_SCHEDULE[hold];
}

//
// a stock model's hold that has yet to switch on, on `today`, by HOLD_SCHEDULE:
// never one with a day scored, which its model's results say is on
//
function notOnYet(model, hold, today) {
    const plan = planOf(model, hold);

    return Boolean(plan && plan.on && today < plan.on && !scoresOn(model, hold).days);
}

/**
 * the holds a stock model predicts, as its Live version card's Predicts row says
 * it (#300): '1, 5 and 20 days', or while one has yet to switch on, when it does
 * -- '1 and 5 days; 20 days from the Nov 21 retrain'. `today` is New York's,
 * 'YYYY-MM-DD'. Nothing for a model the listing gives no holds. The model of
 * 5-minute moves predicts '5, 15 and 30 minutes', and one that predicts the 1-day
 * hold alone 'the next trading day', naming no hold (#361).
 */
export function predictsLine(model, today) {
    if (oneHold(model)) {
        return 'the next trading day';
    }

    const holds = listedHolds(model).map((hold) => hold.days).filter((days) => days !== COMBINED);
    const waiting = holds.filter((days) => notOnYet(model, days, today));

    return [listDays(holds.filter((days) => !waiting.includes(days)))]
        .concat(waiting.map((days) => `${days} days from the ${shortDay(HOLD_SCHEDULE[days].on)} retrain`))
        .filter(Boolean)
        .join('; ');
}

/**
 * the day a hold's first result came in (#300), from a model's track record,
 * `rows`: the day of the row that many rows after the first day scored on the
 * hold as its results take trading days to come in -- the record has a row for
 * each trading day the model predicted -- and that first day, `predicted`. The
 * 1-day hold's are the record's own columns. Null for a record not in, one with
 * no day scored on the hold, or none yet on the day its result came in.
 *
 * A home-values model's record has a row a month, not a row for each night a
 * result comes in (#350), so its first result on a month hold came in on the
 * morning monthResultDay gives for its first month scored on it. A weather
 * model's has a row a week, each its week's Monday (#370), so its first came
 * in on the Monday night after its first week scored -- see weekScored.
 *
 * An option pairs model's record has a night's row only once its 20-day result
 * is in (#365), so the row of the night its first result came in is written
 * weeks after: that day is as many trading days after its first night scored on
 * the hold as its results take -- see tradingDaysAfter.
 */
export function firstResult(rows, task, hold) {
    const column = hold === DEFAULT_HOLD ? DEFAULT_SCORE : columnOf(DEFAULT_SCORE, hold);
    const first = Array.isArray(rows) ? rows.findIndex((row) => scoreIn(row.score, column) !== null) : -1;

    if (first >= 0 && isMonthHold(hold)) {
        return { day: monthResultDay(rows[first].day, hold), predicted: rows[first].day };
    }

    if (first >= 0 && isWeekHold(hold)) {
        return { day: weekScored(rows[first].day), predicted: rows[first].day };
    }

    if (first >= 0 && inPairs(task)) {
        return { day: tradingDaysAfter(rows[first].day, resultDays(task, hold)), predicted: rows[first].day };
    }

    const came = first < 0 ? null : rows[first + resultDays(task, hold)];

    return came ? { day: came.day, predicted: rows[first].day } : null;
}

/**
 * the days a hold's scores average over (#320), as Scores by hold says them under
 * each hold's count: the first and last of the latest `window` days of a model's
 * track record, `rows`, with a result on the hold -- the days the listing's
 * `holds` average -- 'Oct 12 to Oct 23', or one day's, 'Oct 12'. The 1-day hold's
 * are the record's own columns, as firstResult reads them. Nothing while the
 * record is on its way, where it could not be had, or where it has no day on the
 * hold.
 */
export function scoredSpan(rows, hold, window) {
    const column = !hold || hold === DEFAULT_HOLD ? DEFAULT_SCORE : columnOf(DEFAULT_SCORE, hold);
    const scored = Array.isArray(rows) ? rows.filter((row) => scoreIn(row.score, column) !== null).slice(-window) : [];

    if (!scored.length) {
        return '';
    }

    const first = scored[0].day;
    const last = scored[scored.length - 1].day;

    return first === last ? shortDay(first) : `${shortDay(first)} to ${shortDay(last)}`;
}

/**
 * the morning the version that went live on `since` ran (#320), as the attempts
 * name each night -- see nightName: `tested` of the night in `history` whose
 * `day` it is, or where there is none, as on /model, which has no history, the
 * day after it, as the worker's testedOn says a night with no `started`. Nothing
 * for no day.
 */
export function liveNight(since, history = null) {
    if (!since) {
        return '';
    }

    const night = Array.isArray(history) ? history.find((row) => row.day === since && row.tested) : null;

    return night ? night.tested : daysAfter(since, 1);
}

/**
 * the date a model's live version went live, 'YYYY-MM-DD', wherever a page says
 * when (#384), but on a weather model's own card, which names its Monday -- see
 * model-page.jsx's weekLiveFigure. It is the listing's own,
 * `live.went_live_on`, from format 19 on. A version is built from `live.since`
 * and goes live when its run ends, the next morning on most nights, and days
 * later where the run was late: those built from Thu Dec 24, 2026 went live on
 * Sun Dec 27. Where the listing gives no date, it is worked out from
 * `live.since` as before, and from the model's `history` where the page has one
 * -- see liveNight. Nothing for a model with no live version.
 */
export function wentLiveOn(model, history = null) {
    return model.live.went_live_on || liveNight(model.live.since, history);
}

/**
 * the date a model's run for the night of `day` ran, 'YYYY-MM-DD' (#384): where
 * its version is the live one, the date that went live, as its card says it --
 * see wentLiveOn -- and otherwise the morning `history` has the night's run on,
 * or the day after it where it has none -- see liveNight. Nothing for no day.
 */
export function runDate(model, day, history = null) {
    return day && day === model.live.since ? wentLiveOn(model, history) : liveNight(day, history);
}

/**
 * the nights in a model's `history` that a new version went live, for its track
 * record's chart (#384): each its `day`, and `late`, the date the version went
 * live where its run was days late -- see runDate -- as the one for Thu Dec 24,
 * 2026 ran on Sun Dec 27. `late` is null where it ran by the next morning, as
 * most do. None where there is no history.
 */
export function wentLiveNights(model, history) {
    return (Array.isArray(history) ? history : []).filter((row) => row.went_live).map((row) => {
        const ran = runDate(model, row.day, history);

        return { day: row.day, late: ran > liveNight(row.day) ? ran : null };
    });
}

//
// the day `count` days after `day`, each 'YYYY-MM-DD'
//
function daysAfter(day, count) {
    const date = noonOf(day);

    date.setUTCDate(date.getUTCDate() + count);

    return date.toISOString().slice(0, 10);
}

//
// when a stock model's hold was first scored, or will be (#300) -- see whenRows
//
function firstLine(task, model, rows, hold, today) {
    const plan = planOf(model, hold);

    if (scoresOn(model, hold).days) {
        const first = firstResult(rows, task, hold);
        const retrain = first && plan && plan.on && first.predicted >= plan.on && first.predicted < daysAfter(plan.on, 7);

        return first ? `First scored ${shortDay(first.day)}${retrain ? `, from the ${shortDay(plan.on)} retrain` : ''}` : '';
    }

    if (!plan || plan.first < today) {
        return '';
    }

    return notOnYet(model, hold, today)
        ? `Switches on at the ${shortDay(plan.on)} retrain; first scored ${shortDay(plan.first)}`
        : `First scored ${shortDay(plan.first)}`;
}

/**
 * when each of a stock model's holds' results come in (#300), as its page's last
 * card lists them: { key, name: '5 days', when: 'Comes in 6 trading days after
 * the prediction', first }, a row for each hold the listing gives it, and one
 * for Combined.
 *
 * `first` is when the hold was first scored, from its track record, `rows` --
 * 'First scored Nov 11, from the Oct 31 retrain', the retrain named where its
 * first day scored came in the week after it -- or while it has no result in,
 * when its first is due, as HOLD_SCHEDULE has it: 'Switches on at the Nov 21
 * retrain; first scored Dec 24'. Nothing where neither says: a record still on
 * its way, or a day due that has gone by.
 */
export function whenRows(task, model, rows, today) {
    return listedHolds(model).map((hold) => ({
        key: holdKey(hold.days),
        name: hold.label,
        when: comesInLine(task, hold.days),
        first: firstLine(task, model, rows, hold.days, today),
    }));
}

/**
 * the note under the take-down checks (#300): what 'not yet' means, and what a
 * check that reaches its limit does -- and while a stock model, `stock`, has a
 * hold yet to switch on, when it does: 'The 20-day hold switches on at the Nov 21
 * retrain.' A model with no holds says it of its checks alone, and so does one
 * that predicts one hold and names none, which says what 'not yet' means only
 * while a check says it (#361).
 */
export function checksNote(model, today, stock = false) {
    const behind = Array.isArray(model.behind) ? model.behind : [];
    const takesDown = 'One that reaches its limit takes the version down.';

    if (oneHold(model)) {
        return behind.some((check) => !finite(check.in_a_row))
            ? `A check says “not yet” until it has the scored days it needs. ${takesDown}`
            : takesDown;
    }

    const held = behind.some((check) => check.hold);
    const waiting = stock ? listedHolds(model).filter((hold) => notOnYet(model, hold.days, today)) : [];

    return waiting
        .map((hold) => `The ${holdName(hold.days)} switches on at the ${shortDay(HOLD_SCHEDULE[hold.days].on)} retrain.`)
        .concat(held
            ? 'A check says “not yet” until its hold has the scored days it needs. A hold that reaches its limit takes the version down.'
            : `A check says “not yet” until it has the scored days it needs. ${takesDown}`)
        .join(' ');
}

//
// the colors of the models compared, kept by each while it stays ticked: the
// first three of the charts' categorical colors, the same in either theme
//
export const COMPARE_COLORS = colors_categorical.slice(0, COMPARE_MAX);

//
// better and worse, as the site draws them: the darkest of /stream's bars' blues
// and the red of a miss there, each a theme pair, as '--stream-shade-0' and
// '--stream-missed' are in '_stream.scss'
//
const BETTER = { light: '#1c5cab', dark: '#86b6ef' };
const WORSE = { light: '#d03b3b', dark: '#e66767' };

//
// the live version, in the green of a Live model's pill -- '$green-6', and a
// darker green on a dark page, where the pill's would sit too near the red --
// and the know-nothing baseline in amber, dashed. Checked as a set with better
// and worse, since any two of the four may meet on the attempts chart: apart
// under each kind of colorblindness and to a full-color eye. By day the
// baseline's amber is under 3:1 on the page, and is read beside its legend and
// the table of numbers rather than alone
//
const LIVE = { light: '#237616', dark: '#4a993e' };
const BASELINE = { light: '#c98500', dark: '#eda100' };

//
// how long each attempt took, in the charts' teal, which no other part of the
// page draws: a color already meaning better, worse, live or the baseline
// would say so of a bar too
//
const TOOK = { light: '#1baf7a', dark: '#199e70' };

//
// the new version's fine-tuning, on top of its bar (#318, #324): a
// dark teal by day and a light one by night, each apart from the training under
// it and from the scoring's lighter top -- under each kind of colorblindness
// too -- and 7.5:1 and 10.3:1 on the page
//
const TOOK_AGAIN = { light: '#0b5f58', dark: '#7fdcc8' };

//
// the simple guess of last month's change carried forward, which a home-values
// model is set beside (#350), drawn dotted on its charts: a purple no other line
// on the page is drawn in, 8.6:1 and 6.9:1 on the page
//
const CARRIED = { light: '#4a3aa7', dark: '#a99cf0' };

//
// NOAA's outlook, which a weather model is set beside once the api serves it
// (#370), drawn solid in a rust of its own: neither better, worse nor the
// baseline, so it reads as a forecast of its own. Checked apart from the model's
// blue, the baseline's amber and the carried-forward purple in both themes, and
// under each kind of colorblindness
//
const NOAA = { light: '#a3501d', dark: '#d8684a' };

export const STATUSES = [
    { key: 'live', label: 'Live' },
    { key: 'new', label: 'New' },
    { key: 'down', label: 'Behind baseline' },
    { key: 'retired', label: 'Retired' },
];

//
// what each way a live version came to be live is called, a home-values model's
// monthly retrain among them (#350): built from scratch once a month
//
const LIVE_KINDS = {
    first: 'first version',
    nightly: 'nightly update',
    weekly: 'weekly retrain',
    monthly: 'monthly retrain',
};

/**
 * a score by its key, or the default for a key that is none.
 */
export function scoreOf(key) {
    return KNOWN_SCORES.find((score) => score.key === key) || SCORES.find((score) => score.key === DEFAULT_SCORE);
}

/**
 * whether a key is a score the pages know (#279).
 */
export function isScore(key) {
    return KNOWN_SCORES.some((score) => score.key === key);
}

/**
 * the scores a task's models have, in the order its picker offers them (#279):
 * those the listing names that the pages know, or the four stock scores for a
 * task that names none, as every task before format 3. Loss, which every
 * listing gives, for one that names only scores the pages do not know. Never the
 * size of the move on its own, which only a model that lists it in PREDICTS_ONLY
 * offers (#361) -- see scoresBy.
 *
 * The option pairs' come in an order of their own, PAIR_SCORES's (#365), Top 10
 * right first, and after them any other they name.
 *
 * The Refiner moves' are their three, REFINER_SCORES (#376), whatever the
 * listing names: Loss and Up/down AUC are a dash until the api gives them. The
 * VIX moves' is their one (#398), VIX_SCORE, whatever the listing names too: the
 * others it gives them are always none.
 */
export function scoresFor(task) {
    if (inRefiners(task)) {
        return REFINER_SCORES;
    }

    if (inVix(task)) {
        return VIX_SCORES;
    }

    if (!task || !Array.isArray(task.scores)) {
        return SCORES.map((score) => score.key);
    }

    const known = task.scores.filter((key) => TASK_SCORES.some((score) => score.key === key));
    const ordered = inPairs(task)
        ? PAIR_SCORES.filter((key) => known.includes(key)).concat(known.filter((key) => !PAIR_SCORES.includes(key)))
        : known;

    return ordered.length ? ordered : [DEFAULT_SCORE];
}

/**
 * the scores a model has, in the order its page's picker offers them (#361): its
 * own from PREDICTS_ONLY, or its `task`'s -- see scoresFor.
 */
export function scoresBy(model, task) {
    const only = predictsOnly(model);

    return only ? only.scores : scoresFor(task);
}

/**
 * whether a task's models trade options (#279): it names a score only an
 * options model has. Not the option pairs (#365), which name none: a pair is a
 * call and a put bought together, and no options model's pick. Nor are they
 * stocks, so a place that asks this asks inPairs too.
 */
export function tradesOptions(task) {
    return scoresFor(task).some((key) => scoreOf(key).options);
}

//
// the order /model lists the tasks of each period in (#370): days first, then
// months (#350), then weeks -- see periodOf. The Refiner moves (#376) count days,
// and come after every other task of days, by their id, and the Chip equipment
// moves (#393) after them, by theirs, and the VIX moves (#398) after those
//
const LIST_ORDER = ['day', REFINERS, CHIP_MOVES, VIX_MOVES, 'month', 'week'];

//
// where a task stands in LIST_ORDER: the Refiner moves by their id (#376), the
// Chip equipment moves by theirs (#393), the VIX moves by theirs (#398), and every
// other task by its period
//
function placeOf(task) {
    if (inRefiners(task)) {
        return REFINERS;
    }

    if (inVix(task)) {
        return VIX_MOVES;
    }

    return inChips(task) ? CHIP_MOVES : periodOf(task);
}

/**
 * a listing's tasks in the order /model lists them (#350): the tasks of days in
 * the listing's order, then Home values, which the listing, sorting its tasks
 * by id, puts first -- and then Weather alerts (#370), after Home values, each
 * period's tasks in the listing's order. The Refiner moves come after every other
 * task of days, Option picks among them, and before Home values (#376), with the
 * Chip equipment moves between the two (#393), and the VIX moves after those
 * (#398). None for a listing with none.
 */
export function orderTasks(tasks) {
    const all = Array.isArray(tasks) ? tasks : [];

    return LIST_ORDER.flatMap((place) => all.filter((task) => placeOf(task) === place));
}

/**
 * what a score measures, for the models of `task` (#279): loss and the top 10's
 * mean something else for a task that trades options. On a stock model's `hold`
 * (#300), loss on Combined is an average of its holds' losses, and the top 10 on
 * its 5 and 20-day holds is sold days after it is bought. A home-values task's
 * loss, or its model's, has a note of its own (#350) -- see HOME_LOSS_NOTE -- and
 * so do the loss and the top 10's of 5-minute moves (#361), and the option pairs'
 * scores, of pairs, on every hold (#365). On its own page, a `model` whose loss is
 * partly the baseline's says so. A weather task's loss, or its model's, has a
 * note of its own too (#370) -- see WEATHER_LOSS_NOTE -- and so has each of the
 * Refiner moves' three scores, of calls over their picks (#376): REFINER_NOTE,
 * REFINER_LOSS_NOTE and REFINER_AUC_NOTE. The Chip equipment moves' two are no
 * other task's, so each has one note, the same on every hold (#393). The VIX
 * moves' one is of their calls, VIX_NOTE, on either hold (#398).
 */
export function noteOf(key, task, hold = null, model = null) {
    const score = scoreOf(key);
    const words = onlyWords(model);

    if (words && score.key === DEFAULT_SCORE) {
        return words.loss;
    }

    if (inMinutes(task)) {
        return score.minutesNote || score.note;
    }

    if (inMonths(task) && score.key === DEFAULT_SCORE) {
        return HOME_LOSS_NOTE;
    }

    if (inWeeks(task) && score.key === DEFAULT_SCORE) {
        return WEATHER_LOSS_NOTE;
    }

    if (inRefiners(task) && hasEntry(REFINER_NOTES, score.key)) {
        return REFINER_NOTES[score.key];
    }

    if (inVix(task) && score.key === VIX_SCORE) {
        return VIX_NOTE;
    }

    if (inPairs(task)) {
        return score.pairsNote || score.note;
    }

    if (tradesOptions(task)) {
        return score.optionsNote || score.note;
    }

    if (hold === COMBINED && score.combinedNote) {
        return score.combinedNote;
    }

    return hold && hold !== DEFAULT_HOLD && score.heldNote ? score.heldNote : score.note;
}

/**
 * the score a task's list and pages show (#279): the one `scores` holds for it,
 * which the reader picked, where the task has it, and otherwise loss.
 *
 * The page of a `model` in PREDICTS_ONLY has a pick of its own (#361), which
 * `scores` holds under the model's name -- see scoreKeeper -- so picking a score
 * no other model has leaves the list and the other pages on theirs. Until there
 * is one, it is on the score picked for its task, where that is one it has, and
 * otherwise on the first of its own.
 *
 * The option pairs' list and their models' pages open on Top 10 right (#365),
 * where the task has it -- see PAIR_SCORES.
 *
 * The Refiner moves' list and their models' pages open on the first score the
 * listing names of their three, REFINER_SCORES (#376), and on Up/down accuracy
 * where it names none of them: a format 16 listing names it alone, and a format
 * 17 one opens on Loss.
 *
 * A task with no loss opens on the first score it names, as the Chip equipment
 * moves' list and their model's page do on Gain per buy call (#393), and the VIX
 * moves' list on Up/down accuracy, their one (#398).
 */
export function chosenScore(scores, task, model = null) {
    const only = predictsOnly(model);
    const offered = scoresBy(model, task);
    const picked = [only ? model.name : null, task ? task.id : null]
        .map((key) => (scores && key ? scores[key] : null))
        .find((key) => offered.includes(key));

    if (picked) {
        return picked;
    }

    if (inRefiners(task)) {
        return (Array.isArray(task.scores) ? task.scores : []).find((key) => REFINER_SCORES.includes(key)) || REFINER_SCORE;
    }

    if (inPairs(task) && offered.includes(PAIR_SCORES[0])) {
        return PAIR_SCORES[0];
    }

    return !only && offered.includes(DEFAULT_SCORE) ? DEFAULT_SCORE : offered[0];
}

/**
 * what a score picked on a model's page is kept under (#361): its task, as the
 * list's and every page's of the task is, or the model itself where its page has a
 * pick of its own -- see chosenScore.
 */
export function scoreKeeper(model) {
    return predictsOnly(model) ? model.name : model.task;
}

/**
 * the scores models of every task in `tasks` can be compared on (#279): those
 * of what each one's picks would have made that every one of them names. None
 * for tasks before format 3, which name none of them.
 *
 * None either where the option pairs are among them with any other task (#365):
 * their top 10 is of pairs, a call and a put each, so a pairs model is compared
 * only with pairs models.
 */
export function sharedScores(tasks) {
    if (tasks.some((task) => inPairs(task)) && !tasks.every((task) => inPairs(task))) {
        return [];
    }

    return scoresFor(tasks[0]).filter((key) => scoreOf(key).across && tasks.every((task) => scoresFor(task).includes(key)));
}

function finite(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
 * a score's value in a set of them, or null where the set has none (#279): a
 * set carries a format 3 score only where its report gave it.
 */
export function scoreIn(scores, key) {
    return scores && finite(scores[key]) ? scores[key] : null;
}

//
// how a score is printed: a share as a percentage, to its places or one, a
// count to one place, and the rest to three -- but loss to four for a
// home-values task or model, `task` (#350), whose losses are a few thousandths:
// 0.0042 is off by about 0.42% of a home's value, and at three places its
// months, and it and the simple guesses, would print alike. A weather task's
// or model's loss is near 1, so it prints to three, as the stock models' does
// (#370): 0.912 beside its baseline's 1.016. `plus` is whether a figure above
// zero has a plus sign, which a gain per buy call has and no other score does
// (#393)
//
function printOf(key, task) {
    const score = scoreOf(key);

    if (score.share) {
        return { scale: 100, places: score.places || 1, unit: '%', gap: ' pts', plus: score.plus };
    }

    if (score.key === DEFAULT_SCORE && inMonths(task)) {
        return { scale: 1, places: 4, unit: '', gap: '' };
    }

    return { scale: 1, places: score.count ? 1 : 3, unit: '', gap: '' };
}

//
// a printed number below zero with a minus sign, as a signed tick has, and one
// that prints as zero without one
//
function signed(text) {
    return Number(text) === 0 ? text.replace('-', '') : text.replace('-', '−');
}

//
// a printed number with its sign (#393): a plus on one above zero, a minus on
// one below it, and neither on one that prints as zero
//
function plussed(text) {
    return Number(text) > 0 ? `+${text}` : signed(text);
}

/**
 * a value as the pages print it: three places, a share as a percentage to one
 * -- the top 10's gain to two -- or a count to one, and a dash where there is
 * none. A home-values task's or model's loss, `task`, to four (#350): '0.0042'.
 * A gain per buy call to two, with its sign (#393): '+0.98%', '−0.33%', and
 * '0.00%' for one that prints as zero.
 */
export function formatScore(value, key, task = null) {
    if (!finite(value)) {
        return '–';
    }

    const { scale, places, unit, plus } = printOf(key, task);
    const text = (value * scale).toFixed(places);

    return `${plus ? plussed(text) : signed(text)}${unit}`;
}

/**
 * how far apart two values are, unsigned: '0.034', or '1.2 pts' for a share --
 * or for a home-values `task`'s loss '0.0009' (#350).
 */
export function formatGap(value, key, task = null) {
    if (!finite(value)) {
        return '–';
    }

    const { scale, places, gap } = printOf(key, task);

    return `${(Math.abs(value) * scale).toFixed(places)}${gap}`;
}

/**
 * a gain as a Chip equipment moves model's page prints it wherever it is not a
 * score's (#393): the share as a percent with its sign, to two places or as many
 * as `places` says -- '+0.98%' for 0.0098, '−1.2%' to one for -0.012175 -- and
 * with no sign where it prints as zero, '0.00%'. A dash where there is none.
 */
export function formatGain(value, places = 2) {
    return finite(value) ? `${plussed((value * 100).toFixed(places))}%` : '–';
}

/**
 * a share as a Chip equipment moves model's page prints how it did in its test
 * on past years (#393): to a whole percent, '60%' for 0.598639, where a score's
 * is to a tenth -- see formatScore. A dash where there is none.
 */
export function formatShare(value) {
    return finite(value) ? `${(value * 100).toFixed(0)}%` : '–';
}

/**
 * where the VIX closed, as a VIX moves model's page prints it (#398), to two places:
 * '16.20'. A dash where there is none, as at the end of a hold that isn't over.
 */
export function formatClose(value) {
    return finite(value) ? value.toFixed(2) : '–';
}

//
// whether a score is drawn on an axis of round steps (#361) -- see roundAxis
//
function onRoundAxis(key) {
    return OWN_SCORES.some((score) => score.key === key);
}

/**
 * a value on an axis: as few places as it needs, up to three, or a share's
 * percentage to one -- or up to four for a home-values `task`'s loss (#350), and
 * for the size of the move on its own (#361), whose axis can step by half of its
 * third place: 0.26, 0.2605, 0.261. Never with a plus sign, a gain per buy
 * call's among them (#393): '1%', '0%', '−1%'.
 */
export function formatTick(value, key, task = null) {
    if (!finite(value)) {
        return '';
    }

    const { scale, places, unit } = printOf(key, task);

    return `${signed(String(Number((value * scale).toFixed(places + (onRoundAxis(key) ? 1 : 0)))))}${unit}`;
}

/**
 * the side axis of a chart that draws each of `fields` of its `points`, on the
 * score `key`: the chart's own, but for the size of the move (#361). Its values
 * are so close together that the chart's own steps fall between the thousandths
 * it prints, 0.2596 and 0.2607, so it has round ones: from one round number to
 * another past every value, with a line every 1, 2 or 5 of a power of ten between
 * them, 0.259, 0.26 and 0.261.
 */
export function roundAxis(points, fields, key) {
    const values = onRoundAxis(key) ? points.flatMap((point) => fields.map((field) => point[field])).filter(finite) : [];

    if (!values.length) {
        return { domain: ['auto', 'auto'] };
    }

    //
    // at least a thousandth each way where every value is the same, so the axis
    // has a length
    //
    const same = Math.max(...values) === Math.min(...values) ? 0.001 : 0;
    const low = Math.min(...values) - same;
    const high = Math.max(...values) + same;
    const power = 10 ** Math.floor(Math.log10((high - low) / 5));
    const step = [1, 2, 5, 10].map((each) => each * power).find((each) => (high - low) / each <= 5);
    const from = Math.floor(low / step + 1e-6);
    const to = Math.ceil(high / step - 1e-6);
    const ticks = Array.from({ length: to - from + 1 }, (each, at) => Number(((from + at) * step).toFixed(8)));

    return { domain: [ticks[0], ticks[ticks.length - 1]], ticks: ticks };
}

/**
 * a difference on an axis, signed, where up is better: '+0.01', '−0.01',
 * '+1 pts', or '0' -- '+0.0002' for a home-values `task`'s loss (#350).
 */
export function formatSignedTick(value, key, task = null) {
    if (!finite(value)) {
        return '';
    }

    const { scale, places, gap } = printOf(key, task);
    const size = Number((Math.abs(value) * scale).toFixed(places));

    if (size === 0) {
        return '0';
    }

    return `${value > 0 ? '+' : '−'}${size}${gap}`;
}

/**
 * how much better `value` is than `than` on a score: positive where it is
 * better, negative where it is worse, whichever way the score runs -- lower for
 * loss, higher for the rest. Null where either is missing.
 */
export function betterBy(value, than, key) {
    if (!finite(value) || !finite(than)) {
        return null;
    }

    return scoreOf(key).lower ? than - value : value - than;
}

/**
 * 'better', 'worse' or 'level', for a difference betterBy gave, as the pages
 * print it -- so two values the page prints alike are level, not a hair apart.
 * For a home-values `task`'s loss, as it prints, to four places (#350): 0.0002
 * apart is better or worse, not level.
 */
export function standing(gap, key, task = null) {
    if (!finite(gap) || formatGap(gap, key, task) === formatGap(0, key, task)) {
        return 'level';
    }

    return gap > 0 ? 'better' : 'worse';
}

/**
 * how a weather model did beside NOAA's outlook (#370), from its summary's
 * `averages.noaa`, as the worker reads it from format 15: { loss, model, weeks }
 * -- NOAA's average loss over the newest scored weeks it issued an outlook for,
 * `loss`; the model's over those same weeks, `model_loss`, never its own
 * average, which may take in weeks NOAA has none for; and how many weeks that
 * is, `weeks`, or null where the summary gives no whole number of at least one.
 * Null where either loss is no number: for a summary without NOAA's, as until
 * its loss is a number, and for no summary, as while it is on its way or where
 * it could not be had. A page shows nothing of NOAA's where this is null.
 */
export function noaaOf(summary) {
    const averages = summary ? summary.averages : null;
    const noaa = averages && averages.noaa ? averages.noaa : null;

    if (!noaa || !finite(noaa.loss) || !finite(noaa.model_loss)) {
        return null;
    }

    const weeks = Number.isInteger(noaa.weeks) && noaa.weeks >= 1 ? noaa.weeks : null;

    return { loss: noaa.loss, model: noaa.model_loss, weeks: weeks };
}

/**
 * a weather model beside NOAA's outlook in words (#370), from its summary -- see
 * noaaOf -- as its row's NOAA line and its page's Loss card say it: { stands,
 * arrow, text }, where `text` is how many fewer misses, as a percent of NOAA's
 * loss, the model had than NOAA's outlook over the weeks both were scored on --
 * '12% fewer misses than NOAA’s outlook over 13 weeks', better, ▲ -- or more,
 * '12% more misses than NOAA’s outlook over 13 weeks', worse, ▼ -- or, where the
 * percent rounds to none, 'as many misses as NOAA’s outlook over 1 week', level,
 * with no arrow. Where the summary doesn't say over how many weeks, the words
 * stop before ' over'. The arrow is the caller's to draw before `text`, in the
 * color `stands` gives it.
 *
 * The percent is rounded as a size, so a model as far ahead as another is
 * behind reads the same percent either way. Null where the summary gives no
 * NOAA's loss to set the model's beside -- see noaaOf -- and for NOAA's loss of
 * none, which no percent can be of.
 */
export function noaaWords(summary) {
    const noaa = noaaOf(summary);

    if (!noaa || !(noaa.loss > 0)) {
        return null;
    }

    const share = (100 * (noaa.loss - noaa.model)) / noaa.loss;
    const percent = Math.round(Math.abs(share));
    const over = noaa.weeks === null ? '' : ` over ${noaa.weeks} ${noaa.weeks === 1 ? 'week' : 'weeks'}`;

    if (percent === 0) {
        return { stands: 'level', arrow: null, text: `as many misses as ${NOAA_NAME}${over}` };
    }

    return share > 0
        ? { stands: 'better', arrow: '▲', text: `${percent}% fewer misses than ${NOAA_NAME}${over}` }
        : { stands: 'worse', arrow: '▼', text: `${percent}% more misses than ${NOAA_NAME}${over}` };
}

/**
 * the parts of a track record's day's average loss, for the models of `task`:
 * a stock model's three (#265), or an options model's two (#322) -- see
 * partsOf. Each part's average, `value`, the baseline's over the same days,
 * `baseline`, and how the part stands against it, `stands` -- better, worse or
 * level, as loss is compared, or null where the baseline has none. The newest
 * day's are over the same days as the listing's score, so the parts add up to
 * it.
 *
 * None for a day without every part, as in a track record without their
 * columns: the others alone would not add up to the loss.
 *
 * On a `hold` (#300), the hold's own parts, over its own latest scored days, as
 * the listing's `holds` has its loss. An options model's are only a hold's: on
 * none, the 1-day hold's, which its plain columns repeat.
 *
 * Where some of a `model`'s parts are the baseline's (#361), each says whether it
 * is the model's `own`, and its own come first. None for the option pairs'
 * (#365), whose loss has no parts -- see partsOf.
 *
 * Note: compared as the two are printed, since the page prints the word beside
 *       them. tables-gnn's size of the move was 0.26018 against the baseline's
 *       0.26065 over its first five days: less than half a thousandth apart,
 *       which standing calls level, and printed as 0.260 and 0.261.
 */
export function lossParts(row, hold = null, task = undefined, model = null) {
    const on = hold || (tradesOptions(task) ? DEFAULT_HOLD : null);
    const averageOf = (field, key) => (row && row[field] ? row[field][columnOf(key, on)] : null);
    const printed = (value) => Number(formatScore(value, 'loss'));
    const parts = partsOf(task).map((part) => {
        const value = averageOf('average', part.key);
        const baseline = averageOf('baseline_average', part.key);

        return {
            key: part.key,
            label: part.label,
            value: value,
            baseline: baseline,
            stands: finite(value) && finite(baseline) ? standing(betterBy(printed(value), printed(baseline), 'loss'), 'loss') : null,
        };
    });

    if (!parts.every((part) => finite(part.value))) {
        return [];
    }

    if (!predictsOnly(model)) {
        return parts;
    }

    const owned = parts.map((part) => ({ ...part, own: isOwnPart(model, part.key) }));

    return owned.filter((part) => part.own).concat(owned.filter((part) => !part.own));
}

/**
 * the days a model's newest average of a score takes in (#361), oldest first: the
 * latest `window` days of its track record, `rows`, that have the score. None for
 * a record not in, or with no day on it.
 */
export function daysAveraged(rows, score, window) {
    return (Array.isArray(rows) ? rows : [])
        .filter((row) => scoreIn(row.score, score) !== null)
        .slice(-window)
        .map((row) => row.day);
}

/**
 * a model's average on a score over `days` and no others (#361), from its track
 * record, `rows`, so two models are compared on the same days. Null where it did
 * not score every one of them, for no days, and for a record not in.
 */
export function averageOver(rows, score, days) {
    const on = {};

    (Array.isArray(rows) ? rows : []).forEach((row) => {
        on[row.day] = scoreIn(row.score, score);
    });

    if (!days.length || !days.every((day) => finite(on[day]))) {
        return null;
    }

    return days.reduce((sum, day) => sum + on[day], 0) / days.length;
}

/**
 * whether a day of a model's track record, `row`, has a result for a score on
 * `hold`, or in its plain columns for no hold (#393): whether its `score` has the
 * score's column -- see columnOf. A Chip equipment moves model has its two scores
 * only on a night with a buy call, and every night is scored, so on either of
 * them it is whether the row's `baseline` has it: what the four made after the
 * night, whichever way it called. False for no row.
 */
export function rowScored(row, score, hold = null) {
    if (!row) {
        return false;
    }

    return scoreIn(CHIP_SCORES.includes(score) ? row.baseline : row.score, columnOf(score, hold)) !== null;
}

/**
 * the days of a model's track record, `rows`, whose result for a score is still on
 * its way on `hold` (#363): those after the last day that has one -- see
 * rowScored, by which a night with no buy call has one too (#393) -- or every day
 * while none does. An earlier day without one will never have it: the model was
 * not predicting that far ahead yet, or the score was added since. Nor will a
 * Chip equipment moves night on which none of its stocks has a gain, `stocks_5d`
 * a 0 (#393): it came in with no result, where a night on its way has no count.
 * Nor will a VIX moves night without a call, or whose close was exactly where it
 * was (#398): its result is in once the record says where the VIX closed at the
 * hold's end, `close_5d` -- see vixResult. None for no hold, for one of 5-minute
 * moves', whose results all come in with the day (#361), and for a record not in.
 */
export function daysWaiting(rows, score, hold) {
    if (!hold || isMinuteHold(hold) || !Array.isArray(rows)) {
        return [];
    }

    const cameIn = (row) => rowScored(row, score, hold)
        || (CHIP_SCORES.includes(score) && row[columnOf('stocks', hold)] === 0)
        || vixResult(row, hold) !== 'waiting';
    const last = rows.map(cameIn).lastIndexOf(true);

    return rows.slice(last + 1).map((row) => row.day);
}

/**
 * whether /model's list shows loss's parts in place of its sum (#283): while
 * Loss is picked. A total of three things read as nothing a reader could name,
 * and hid which of them a model beat the baseline on. An options model's list
 * showed its sum, until it showed its two parts too (#322). Never for the option
 * pairs, `task` (#365): their loss has no parts, so their rows read on Loss as on
 * any other score.
 */
export function showsParts(score, task = null) {
    return score === DEFAULT_SCORE && !inPairs(task);
}

/**
 * how many scored days a model's scores average, and how many it has to have
 * before it is no longer New (#293): the listing's `average_days`, which the
 * worker gives the listing and every model in it, or WINDOW for one without it.
 * A home-values model's are months, always its latest MONTHS (#350).
 *
 * A weather model's are weeks (#370): its own `average_days`, 13, which the
 * listing doesn't give it but its summary does -- see withSummary -- so the
 * number is the api's and none of the site's. Null where it has none, as while
 * its summary is on its way: the listing's `average_days` are days, and no
 * weather model's number.
 */
export function averageDays(source) {
    if (inMonths(source)) {
        return MONTHS;
    }

    const days = source ? source.average_days : null;
    const whole = Number.isInteger(days) && days >= 1;

    if (inWeeks(source)) {
        return whole ? days : null;
    }

    return whole ? days : WINDOW;
}

/**
 * a weather model as its row and its page show it once its summary is in
 * (#370): a copy of `model` with the summary's `average_days`, how many scored
 * weeks its scores average and it needs to be Live, which the listing doesn't
 * give it -- see averageDays -- so its pill can say 'New · week 4 of 13'.
 * `model` itself where the summary gives no whole number of at least one, and
 * where there is no summary, as while it is on its way or where it could not be
 * had, and for no model.
 */
export function withSummary(model, summary) {
    const days = summary ? summary.average_days : null;

    return model && Number.isInteger(days) && days >= 1 ? { ...model, average_days: days } : model;
}

/**
 * a Refiner moves model's summary's trend (#376) as the rows of a track record
 * a trend line draws, as model-row.jsx's weekRows makes a weather model's: each
 * scored night's 20-night average Up/down accuracy, `average`, and always up's
 * over the same nights, `baseline_average`, by its `day`, oldest first. None for a
 * summary with no trend, and undefined while the summary is on its way and null
 * where it could not be had, as a track record is.
 *
 * On Loss or Up/down AUC, `score`, each night's figure on it and the same model's
 * without the floods: the trend's `loss` and `baseline_loss`, or `auc_up` and
 * `baseline_auc_up`, which the api gives from format 17. Before it they are none
 * on every night, so the line draws nothing.
 *
 * It reads a Chip equipment moves model's trend as it is (#393), `score` being
 * the score's column on the hold picked -- see columnOf -- as 'call_gain_3d',
 * beside 'baseline_call_gain_3d': each night's average over every scored night
 * up to it. So it does a VIX moves model's (#398), on 'acc_up_5d' or 'acc_up_20d'.
 */
export function refinerTrend(summary, score = REFINER_SCORE) {
    if (!summary) {
        return summary === undefined ? undefined : null;
    }

    return (Array.isArray(summary.trend) ? summary.trend : []).map((point) => ({
        day: point.day,
        average: { [score]: point[score] },
        baseline_average: { [score]: point[`baseline_${score}`] },
    }));
}

/**
 * a model's status: Retired once it has stopped being trained, Behind baseline
 * while the trainer has its live version down for doing worse than the baseline
 * (#263), New while it has fewer scored days than its scores average (#293), and
 * Live otherwise. A weather model is New while it has no number of weeks to
 * average (#370), as while its summary is on its way -- see averageDays.
 */
export function statusOf(model) {
    if (model.retired) {
        return 'retired';
    }

    if (model.down) {
        return 'down';
    }

    const days = averageDays(model);

    return days === null || model.scored_days < days ? 'new' : 'live';
}

/**
 * the status as a model's pill says it. New says how far it is through the days
 * it needs to be Live (#293), 'New · day 5 of 20', and is only 'New' before its
 * first day is scored -- or a home-values model's months, 'New · month 5 of 12'
 * (#350), or a weather model's weeks, 'New · week 4 of 13' (#370), each by the
 * period its task counts in -- see periodOf. A weather model with no number of
 * weeks to average, as while its summary is on its way, is only 'New', never
 * 'of 20', which are days.
 */
export function statusLabel(model) {
    const status = statusOf(model);

    if (status === 'new') {
        const days = averageDays(model);

        return model.scored_days && days !== null ? `New · ${periodOf(model)} ${model.scored_days} of ${days}` : 'New';
    }

    return STATUSES.find((each) => each.key === status).label;
}

/**
 * how a live version came to be live, in words.
 */
export function liveKind(kind) {
    return LIVE_KINDS[kind] || '';
}

/**
 * what a live version learned from, from format 4 on (#295), as the oldest and
 * newest of every day it read: 'Oct 5 – Oct 19', or 'Oct 5' for one day, and
 * nothing where the listing gives none, as one before format 4.
 *
 * A home-values model's live version, `months` (#350), learned from months over
 * years, named with them: 'Apr 2016 – Jun 2026', the months it used to decide
 * when to stop among them -- 'Apr 1 – Jun 1' told neither. So is a weather
 * model's, which learned from weeks over years (#370): its first and last are
 * each a week's Monday, 'Jan 2016 – Oct 2026'.
 *
 * Note: no count of its days (#315). The count was of the days it trained on,
 *       while the first and last days also take in the days it stopped on, so
 *       '7 days, Oct 5 to Oct 19' did not add up.
 */
export function trainedOn(live, months = false) {
    const days = live ? live.days : null;
    const name = months ? shortMonth : shortDay;

    if (!days) {
        return '';
    }

    return days.first === days.last
        ? name(days.first)
        : `${name(days.first)} – ${name(days.last)}`;
}

/**
 * how many days a live version trained on (#361), '400 days', for a model that
 * trains on every day of a long run of them: the first and last of two years,
 * without their years, read as days of one week. Nothing where the listing gives
 * none.
 */
export function trainedDays(live) {
    const count = live && live.days ? live.days.training : null;

    return finite(count) ? `${count} ${count === 1 ? 'day' : 'days'}` : '';
}

/**
 * the check of a live version's fine-tune, from the trainer's format 6 (#315),
 * in words: whether it passed, and how much better or worse than the tested
 * model it did on days neither trained on -- 'Passed, 0.002 better', 'Passed,
 * 0.003 worse, within the 0.005 allowed', 'Failed, 0.008 worse, past the 0.005
 * allowed', or 'Passed, level' where the gap prints as 0.000. Each gap to 3
 * places, as every loss gap prints, and nothing where the listing gives no check.
 */
export function fineTuneWords(fineTune) {
    if (!fineTune) {
        return '';
    }

    const verdict = fineTune.passed ? 'Passed' : 'Failed';
    const stands = standing(fineTune.by, 'loss');

    if (stands === 'level') {
        return `${verdict}, level`;
    }

    const gap = `${verdict}, ${formatGap(fineTune.by, 'loss')} ${stands}`;

    return stands === 'better'
        ? gap
        : `${gap}, ${fineTune.passed ? 'within' : 'past'} the ${formatGap(fineTune.slack, 'loss')} allowed`;
}

/**
 * when a live version was taken down, as its figure says it (#263): 'Taken down
 * Oct 19', the day held on one line where a narrow cell wraps the figure.
 */
export function takenDown(day) {
    return `Taken down ${shortDay(day).replace(' ', ' ')}`;
}

/**
 * why a live version was taken down, in words (#263).
 *
 * A check of its scores -- a take-down's `reason` of `worse`, and every one
 * before format 4 -- says which: 'worse than the baseline 5 scored days in a
 * row' for the check of each day on its own, and 'its 5-day average was worse
 * than the baseline’s 10 days in a row' for an average's. A count it does not
 * have is left out, and a check it cannot name is said without one: 'worse than
 * the baseline'.
 *
 * An options model's checks run on each hold, and say which (#279), and from
 * format 5 a stock model's do too (#300): 'its 5-day hold did worse than the
 * baseline 5 scored days in a row', and 'its 5-day hold’s 20-day average was
 * worse than the baseline’s 5 days in a row'.
 *
 * From format 4 a take-down that no check did says why (#295): 'it went live
 * without beating the baseline' for `not_ahead`, and 'its track record showed
 * nothing better than the baseline' for `track_record` -- from format 5, 'its
 * 20-day hold’s track record showed nothing better than the baseline, even on
 * the days this version predicted itself', where it names its hold (#300).
 * `not_ahead` never does: an attempt is judged on the 1-day hold.
 *
 * `down` is the listing's, or { days, in_a_row, hold } as a track record gives
 * the day whose score set it off. A `model` that predicts one hold names none
 * (#361): 'worse than the baseline 5 scored days in a row'.
 */
export function checkWords({ reason = 'worse', days, in_a_row: inARow, hold: checked = null }, model = null) {
    const hold = oneHold(model) ? null : checked;

    if (reason === 'not_ahead') {
        return 'it went live without beating the baseline';
    }

    if (reason === 'track_record') {
        return hold
            ? `its ${holdName(hold)}’s track record showed nothing better than the baseline, even on the days this version predicted itself`
            : 'its track record showed nothing better than the baseline';
    }

    const count = finite(inARow)
        ? ` ${inARow} ${days === 1 ? 'scored ' : ''}${inARow === 1 ? 'day' : 'days'} in a row`
        : '';

    if (!finite(days)) {
        return hold ? `its ${holdName(hold)} did worse than the baseline${count}` : `worse than the baseline${count}`;
    }

    if (hold) {
        return days === 1
            ? `its ${holdName(hold)} did worse than the baseline${count}`
            : `its ${holdName(hold)}’s ${days}-day average was worse than the baseline’s${count}`;
    }

    return days === 1
        ? `worse than the baseline${count}`
        : `its ${days}-day average was worse than the baseline’s${count}`;
}

//
// one of the trainer's checks by name, 'each day' or '5-day average', and how
// many scored days in a row it has been worse than the baseline, '4 of 5', or
// 'not yet' while it has too few days to say
//
function checkName(check) {
    return check.days === 1 ? 'each day' : `${check.days}-day average`;
}

function checkCount(check) {
    return finite(check.in_a_row) ? `${check.in_a_row} of ${check.limit}` : 'not yet';
}

//
// the checks by the hold each is of, in the order they come (#279): one group
// of every check for a model with no holds
//
function byHold(behind) {
    const groups = [];

    behind.forEach((check) => {
        const hold = check.hold || null;
        const group = groups.find((each) => each.hold === hold);

        if (group) {
            group.checks.push(check);
        } else {
            groups.push({ hold: hold, checks: [check] });
        }
    });

    return groups;
}

/**
 * how close each of the trainer's checks is to taking a model's live version
 * down (#263), from the listing's `behind`, as a table, in the Live version card
 * and under a phone's boxes (#300) -- in place of a phone's line of them and a
 * wide screen's row for each (#267): a column for each check, `checks` --
 * { days, name: 'Each day' } -- and a row for each hold, an options model's
 * (#279) and from format 5 a stock model's, `rows` -- { key, hold, name: '5
 * days', counts: ['0 of 5', 'not yet'] } -- with how many scored days in a row
 * it has been worse for each column, 'not yet' while it has too few days to
 * say, or a dash where the hold has no such check. A model with no holds has
 * one row, named for none, and so has a `model` that predicts one hold and names
 * none (#361). Null for a listing that gives no checks, as one before format 2.
 */
export function checksTable(checks, model = null) {
    if (!Array.isArray(checks) || !checks.length) {
        return null;
    }

    const behind = oneHold(model) ? checks.map((check) => ({ ...check, hold: null })) : checks;
    const days = behind.map((check) => check.days).filter((each, at, all) => all.indexOf(each) === at);

    return {
        checks: days.map((each) => {
            const name = checkName({ days: each });

            return { days: each, name: `${name.charAt(0).toUpperCase()}${name.slice(1)}` };
        }),
        rows: byHold(behind).map((group) => ({
            key: group.hold ? `hold-${group.hold}` : 'checks',
            hold: group.hold,
            name: group.hold ? holdLabel(group.hold) : '',
            counts: days.map((each) => {
                const check = group.checks.find((one) => one.days === each);

                return check ? checkCount(check) : '–';
            }),
        })),
    };
}

//
// the know-nothing baseline's dashes, on every chart and in every legend and
// panel: drawn solid, it read as a second model beside the live version
//
export const BASELINE_DASH = '5 4';

//
// the same on a model's own page's two charts, a longer dash for their longer
// lines (#300)
//
export const PAGE_DASH = '7 5';

//
// how much of its bar's color the scoring on top of an attempt's training takes:
// half, a lighter teal that still reads beside the training's (#300)
//
export const SCORING_OPACITY = 0.5;

/**
 * the colors every chart draws in, for `theme`: its text and muted gray, its
 * grid and its page, better and worse, the live version and the baseline, how
 * long an attempt took, and its fine-tuning (#318), and the carried-forward
 * guess a home-values model is set beside (#350), and NOAA's outlook, which a
 * weather model is (#370).
 */
export function chartColors(theme) {
    const shade = themeColors(theme);
    const dark = theme === 'dark';

    return {
        ink: shade['gray-8'],
        muted: shade['gray-6'],
        grid: shade['gray-2'],
        page: shade['white-1'],
        better: dark ? BETTER.dark : BETTER.light,
        worse: dark ? WORSE.dark : WORSE.light,
        live: dark ? LIVE.dark : LIVE.light,
        baseline: dark ? BASELINE.dark : BASELINE.light,
        took: dark ? TOOK.dark : TOOK.light,
        tookAgain: dark ? TOOK_AGAIN.dark : TOOK_AGAIN.light,
        carried: dark ? CARRIED.dark : CARRIED.light,
        noaa: dark ? NOAA.dark : NOAA.light,
    };
}

//
// a day of the api's, 'YYYY-MM-DD', as the instant at its noon in UTC, so it
// reads as the same day in every zone
//
function noonOf(day) {
    return new Date(`${day}T12:00:00Z`);
}

//
// whether a value is a day of the api's, 'YYYY-MM-DD', and one the calendar has
// (#370): '2026-12-14', but never '2026-02-30', which a Date would take for Mar 2,
// a day with a time, or a number
//
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isDay(value) {
    if (typeof value !== 'string' || !DAY.test(value)) {
        return false;
    }

    const noon = noonOf(value);

    return !Number.isNaN(noon.getTime()) && noon.toISOString().slice(0, 10) === value;
}

/**
 * a day as an axis or a row names it: 'Oct 14'.
 */
export function shortDay(day) {
    if (!day) {
        return '';
    }

    return noonOf(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/**
 * a day as a tooltip names it: 'Wed, Oct 14, 2026'.
 */
export function longDay(day) {
    if (!day) {
        return '';
    }

    return noonOf(day).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    });
}

/**
 * a day as an options model's picks name it (#290): 'Tue, Oct 20', with its
 * weekday, since the days they are made from, bought and sold are trading days.
 */
export function weekDay(day) {
    if (!day) {
        return '';
    }

    return noonOf(day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/**
 * a day as a night of the attempts names it (#318), and the market day under
 * it: 'Tue Oct 27', its weekday before it with no comma, as the axis has room
 * for. Nothing where there is none.
 */
export function nightName(day) {
    if (!day) {
        return '';
    }

    return `${noonOf(day).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })} ${shortDay(day)}`;
}

/**
 * the night a weather model's run made a prediction on (#370), as a sentence
 * names it: 'Monday night, Nov 30', its weekday in full -- 'Friday night, Dec
 * 18' for the first run, the night of a Friday -- see madeDay. Nothing where
 * there is none. Not nightName's 'Mon Nov 30', which the attempts name a morning by.
 */
export function nightWords(day) {
    if (!day) {
        return '';
    }

    return `${noonOf(day).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })} night, ${shortDay(day)}`;
}

/**
 * a home-values model's month, 'YYYY-MM-01', as a sentence names it (#350):
 * 'October 2026'. Nothing where there is none.
 */
export function monthName(month) {
    if (!month) {
        return '';
    }

    return noonOf(month).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * a month as a row or a range names it (#350): 'Oct 2026'. Nothing where there
 * is none.
 */
export function shortMonth(month) {
    if (!month) {
        return '';
    }

    return noonOf(month).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/**
 * the month `count` months after `month`, each 'YYYY-MM-01' (#350):
 * '2027-01-01' 3 months after '2026-10-01'. Nothing for no month.
 */
export function monthsAfter(month, count) {
    if (!month) {
        return '';
    }

    const date = noonOf(`${month.slice(0, 7)}-01`);

    date.setUTCMonth(date.getUTCMonth() + count);

    return date.toISOString().slice(0, 10);
}

/**
 * the day a housing market month's values count from (#350): the 20th of the
 * month after it, '2026-11-20' for October 2026. Nothing for no month.
 */
export function countsFrom(month) {
    return month ? `${monthsAfter(month, 1).slice(0, 7)}-20` : '';
}

/**
 * a day as a sentence names it where it may be in another year (#350): 'Nov 20,
 * 2027'. Nothing where there is none.
 */
export function yearDay(day) {
    if (!day) {
        return '';
    }

    return noonOf(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

//
// whether a day is a business day (#350): a weekday that is no federal holiday
// -- see general/federal-holidays.js -- as the trading days and the days the
// prime rate is posted are
//
function isBusinessDay(day) {
    const weekday = noonOf(day).getUTCDay();

    return weekday !== 0 && weekday !== 6 && !federalHoliday(day);
}

/**
 * the business day after `day`, 'YYYY-MM-DD' (#350): the next weekday that
 * general/federal-holidays.js's federalHoliday does not mark -- a Wednesday's
 * Thursday, a Friday's Monday, and the Friday after Thanksgiving for its
 * Wednesday. A day's prime rate is posted on it. Nothing for no day.
 */
export function nextBusinessDay(day) {
    if (!day) {
        return '';
    }

    let next = daysAfter(day, 1);

    while (!isBusinessDay(next)) {
        next = daysAfter(next, 1);
    }

    return next;
}

/**
 * the first trading day on or after `day` (#350): `day` itself where it is a
 * weekday that is no federal holiday, and otherwise the next business day after
 * it -- see nextBusinessDay. Nothing for no day.
 */
export function firstTradingDay(day) {
    if (!day) {
        return '';
    }

    return isBusinessDay(day) ? day : nextBusinessDay(day);
}

/**
 * the morning a home-values model's result on a month `hold` comes in, for its
 * predictions made from `month` (#350), 'YYYY-MM-DD': that of the nightly run
 * for the first trading day on or after the day the month the hold ends in
 * counts from -- see countsFrom -- as the attempts name each night by its
 * morning (#318). October 2026's 1-month result comes in once November 2026's
 * values count, from Sunday Dec 20, in the run for Monday Dec 21: on Tuesday
 * Dec 22. Nothing for no month, or a hold that is not a month hold.
 */
export function monthResultDay(month, hold) {
    if (!month || !isMonthHold(hold)) {
        return '';
    }

    return daysAfter(firstTradingDay(countsFrom(monthsAfter(month, monthsIn(hold)))), 1);
}

/**
 * what a home-values model's month hold with no results yet shows in place of
 * its figures and its chart (#350), from the month the first of its predictions
 * was made with, `firstMonth`: 'No 12-month results yet. The first, made with
 * October 2026’s values, comes in once October 2027’s values count, from Nov
 * 20, 2027.' Without one, what noResultsYet says of any hold: 'No 12-month
 * results yet: each one comes in 12 months after its prediction.' Nothing for a
 * hold that is not a month hold.
 */
export function firstMonthLine(hold, firstMonth = null) {
    const months = monthsIn(hold);

    if (!months) {
        return '';
    }

    if (!firstMonth) {
        return noResultsYet(null, hold);
    }

    const ends = monthsAfter(firstMonth, months);

    return `No ${resultName(hold)}s yet. The first, made with ${monthName(firstMonth)}’s values, comes in once ${monthName(ends)}’s values count, from ${yearDay(countsFrom(ends))}.`;
}

/**
 * the Monday `count` weeks after a weather model's week, `week`, each
 * 'YYYY-MM-DD' (#370): '2026-11-30' 2 weeks after '2026-11-16', and a week's
 * before it for a count below none. `week` itself for a count that is no
 * number, and nothing for no week.
 */
export function weeksAfter(week, count) {
    if (!week) {
        return '';
    }

    return daysAfter(week, 7 * (finite(count) ? count : 0));
}

/**
 * the Monday night a weather model's prediction for `week` was made on (#370),
 * 'YYYY-MM-DD', where its history doesn't say -- see madeDay: the Monday before
 * the week starts, 7 days, as each Monday night's run predicts the week that
 * starts the following Monday -- '2026-11-09' for the week of Nov 16. Nothing for
 * no week.
 */
export function weekMade(week) {
    return weeksAfter(week, -WEEKS_AHEAD);
}

//
// how many weeks the week a weather model's run predicts starts after the newest
// finished week the run learned from (#370): the run of Monday night, Dec 21
// learns through the week of Dec 14 and predicts the week of Dec 28 -- see
// predictedWeek
//
const WEEKS_PAST_LEARNED = 2;

/**
 * the Monday of the week a weather model's night in its history predicts (#370),
 * 'YYYY-MM-DD': two weeks after the row's `week`, 14 days. The history names by
 * its `week` the newest finished week the night's attempt learned from, and not
 * the week it predicts, as the track record and the picks do: the run of Monday
 * night, Dec 21 has the `week` of Dec 14 and predicts the week of Dec 28, and the
 * first run, on Saturday, Dec 19, the `week` of Dec 7 and the week of Dec 21.
 * Null for no row, or one whose `week` is no day.
 */
export function predictedWeek(row) {
    const week = row ? row.week : null;

    return isDay(week) ? weeksAfter(week, WEEKS_PAST_LEARNED) : null;
}

/**
 * the night a weather model's prediction for `week`, the week predicted, as the
 * track record and the picks name it, was made on (#370), 'YYYY-MM-DD': the `day`
 * of the newest night in its `history` that predicted it -- see predictedWeek --
 * the night that run ran, as the first run's, the night of Friday, Dec 18, for
 * the week of Dec 21. Where its history has none, as /model's list has no history, or
 * while it is on its way, the Monday night before the week starts -- see
 * weekMade -- or, where `since`, the listing's night its live version went live,
 * falls after that Monday and before the week starts, that night: the first
 * run's, the night of Friday, Dec 18, made the week of Dec 21 and went live
 * that night, while the Monday before was Dec 14. Never the listing's
 * `started`, a date from the trainer's settings, before its first run. Nothing
 * for a week that is no day.
 */
export function madeDay(week, history, since = null) {
    if (!isDay(week)) {
        return '';
    }

    const nights = Array.isArray(history) ? history.filter((row) => predictedWeek(row) === week && Boolean(row.day)) : [];

    if (nights.length) {
        return nights.map((row) => row.day).sort()[nights.length - 1];
    }

    const monday = weekMade(week);

    return isDay(since) && since > monday && since < week ? since : monday;
}

/**
 * the Monday night a weather model's prediction for `week` is scored on (#370),
 * 'YYYY-MM-DD': the Monday after its Sunday, once the week is over, 7 days after
 * it starts -- '2026-11-23' for the week of Nov 16, 2 weeks after its prediction
 * was made. Nothing for no week.
 */
export function weekScored(week) {
    return weeksAfter(week, 1);
}

/**
 * the Sunday a weather model's week ends on (#370), 'YYYY-MM-DD': 6 days after
 * its Monday, '2026-11-22' for the week of Nov 16. Nothing for no week.
 */
export function weekEnd(week) {
    return week ? daysAfter(week, 6) : '';
}

/**
 * a weather model's week as a line names it (#370), from its Monday to its
 * Sunday: 'Nov 16 – Nov 22', and 'Dec 28 – Jan 3' for one that ends in the next
 * year. Nothing for no week.
 */
export function weekSpan(week) {
    return week ? `${shortDay(week)} – ${shortDay(weekEnd(week))}` : '';
}

/**
 * the weeks from `first` to `last` as a line names them (#370), each a week's
 * Monday: from the first's Monday to the last's Sunday, 'Nov 16 – Dec 13', as a
 * weather row's trend says the weeks it draws -- or one week's, 'Nov 16 – Nov
 * 22', where the two are the same. Nothing where either is missing.
 */
export function weeksSpan(first, last) {
    return first && last ? `${shortDay(first)} – ${shortDay(weekEnd(last))}` : '';
}

//
// whether the NYSE opens on a day (#365): a weekday that is no market holiday --
// see general/market-calendar.js. Not a business day: the market trades on
// Columbus Day and Veterans Day, and closes on Good Friday
//
function marketOpens(day) {
    const weekday = noonOf(day).getUTCDay();

    return weekday !== 0 && weekday !== 6 && !marketHoliday(day);
}

/**
 * the day `count` trading days after `day`, each 'YYYY-MM-DD' (#365), counting
 * only the days the NYSE opens on -- see general/market-calendar.js's
 * marketHoliday: 21 trading days after Mon, Dec 14, 2026 is Thu, Jan 14, 2027,
 * with Christmas and New Year's Day passed over. `day` itself for a count of
 * none, or one that is no number, and nothing for no day.
 */
export function tradingDaysAfter(day, count) {
    if (!day) {
        return '';
    }

    let next = day;
    let left = finite(count) ? count : 0;

    while (left > 0) {
        next = daysAfter(next, 1);

        if (marketOpens(next)) {
            left -= 1;
        }
    }

    return next;
}

/**
 * the day an option pairs model's first result on `hold` comes in (#365),
 * 'YYYY-MM-DD': as many trading days after the night the model went live as its
 * results take -- 21 for the 20-day hold and 31 for the 30-day hold, see
 * resultDays. Live since Mon, Dec 14, 2026, its first 20-day result comes in on
 * Thu, Jan 14, 2027, and its first 30-day result on Fri, Jan 29, with Christmas,
 * New Year's Day and Martin Luther King, Jr. Day passed over.
 *
 * The night the model went live is the first it predicted, `started`, which
 * stays put when a weekly retrain takes over and moves `live.since` on: the
 * first version's predictions are still the first scored. `live.since` stands
 * in for it where the listing gives no start.
 *
 * Null for any other model, any other hold, and a model with no `live.since` --
 * and, given `today`, New York's 'YYYY-MM-DD', for a day before it: a first
 * result that comes in late says no day, rather than one gone by.
 */
export function firstResultDay(model, hold, today = null) {
    const since = inPairs(model) && model.live ? model.live.since : null;

    if (!since || !PAIR_HOLDS.some((each) => each.days === hold)) {
        return null;
    }

    const day = tradingDaysAfter(model.started || since, resultDays(model, hold));

    return today && day < today ? null : day;
}

/**
 * the day a hold's first result comes in, as an option pairs model's row on
 * /model and its pairs page's record say it until then (#365) -- see
 * firstResultDay: 'First result on Thu, Jan 14'. Nothing for no day.
 */
export function firstResultLine(day) {
    return day ? `First result on ${weekDay(day)}` : '';
}

/**
 * the same as a track record says it in place of its chart (#365): 'Its first
 * 30-day result comes in on Fri, Jan 29.' Nothing for no day.
 */
export function firstResultComes(hold, day) {
    return day ? `Its first ${resultName(hold)} comes in on ${weekDay(day)}.` : '';
}

//
// how many trading days after its night a Refiner moves call is scored (#376):
// its pick is bought on the next trading day and sold 20 trading days after that,
// and the call is scored that night, once the sell day's prices are in -- see
// sellDay
//
export const RESULT_NIGHTS = REFINER_HOLD + 1;

//
// the first day the NYSE opens on, on or after `day` (#376): `day` itself where
// it opens, and the next trading day otherwise -- not firstTradingDay's business
// day, which takes Good Friday for one and Columbus Day for none
//
function tradingDayFrom(day) {
    return marketOpens(day) ? day : tradingDaysAfter(day, 1);
}

/**
 * the day a Refiner moves call made on `night` is bought on (#376), and a Chip
 * equipment moves one (#393), 'YYYY-MM-DD': at the 9:40 AM ask on the next
 * trading day -- see tradingDaysAfter. Nothing for no night.
 */
export function buyDay(night) {
    return tradingDaysAfter(night, 1);
}

/**
 * the day a Refiner moves call made on `night` is sold on (#376), 'YYYY-MM-DD',
 * and scored that night: at the 3:40 PM bid 20 trading days after its buy day,
 * RESULT_NIGHTS after the night -- a call of Mon, Dec 21, 2026 is sold on Fri,
 * Jan 22, 2027, with Christmas, New Year's Day and Martin Luther King, Jr. Day
 * passed over. Nothing for no night.
 *
 * Or on a `hold` given, in trading days, as a Chip equipment moves call is on
 * each of its model's (#393): one of Mon, Dec 28, 2026 is sold on Mon, Jan 4,
 * 2027 on 3 days, on Wed, Jan 6 on 5, and on Thu, Jan 28 on 20 (#395).
 */
export function sellDay(night, hold = REFINER_HOLD) {
    return tradingDaysAfter(night, hold + 1);
}

/**
 * the day a VIX moves call made on `night` ends on (#398), 'YYYY-MM-DD', and is
 * scored that night: `hold` trading days after the night itself, as nothing is
 * bought the next morning. A call of Mon, Jan 4, 2027 ends on Mon, Jan 11 on 5
 * days, and on 20 on Tue, Feb 2, with Martin Luther King, Jr. Day passed over.
 * Nothing for no night.
 */
export function holdEnd(night, hold) {
    return tradingDaysAfter(night, hold);
}

/**
 * the first night a Refiner moves model made a call on (#376), a Chip equipment
 * moves one (#393) and a VIX moves one (#398), 'YYYY-MM-DD': the first trading day
 * on or after the listing's `started` -- Mon, Dec 21 for a start of Sat, Dec 19 --
 * or where it gives none, on or after its live version's `since`. Null where it
 * gives neither, as for no model.
 */
export function firstNight(model) {
    const since = model && model.live ? model.live.since : null;
    const from = model ? [model.started, since].find(isDay) : undefined;

    return from ? tradingDayFrom(from) : null;
}

/**
 * the day a Refiner moves model's first result comes in (#376), 'YYYY-MM-DD': the
 * sell day of its first night's call -- see firstNight and sellDay -- Fri, Jan 22,
 * 2027 for a first night of Mon, Dec 21, 2026. Null where it has no first night.
 *
 * A Chip equipment moves model has one on each `hold` (#393): Mon, Jan 4, 2027
 * on 3 days, and for no hold, Wed, Jan 6 on 5, and Thu, Jan 28 on 20 (#395), for
 * a first night of Mon, Dec 28, 2026. A Refiner moves model's is the same whatever
 * the `hold`: it has the one.
 *
 * A VIX moves model's is the day its first night's hold ends (#398) -- see holdEnd
 * -- for no hold, its 5-day one.
 */
export function firstCallResult(model, hold = null) {
    const night = firstNight(model);

    if (!night) {
        return null;
    }

    if (inVix(model)) {
        return holdEnd(night, hold || FIVE_DAYS);
    }

    return inChips(model) ? sellDay(night, hold || THREE_DAYS) : sellDay(night);
}

/**
 * the newest night a Refiner moves model has made its calls on (#376), a Chip
 * equipment moves one (#393) and a VIX moves one (#398), by `today`, New York's
 * 'YYYY-MM-DD': the newest trading day before it -- a Monday's Friday, and a
 * weekend's too, and Thu, Dec 24 for Mon, Dec 28, after Christmas. Nothing for no
 * day.
 */
export function newestNight(today) {
    if (!isDay(today)) {
        return '';
    }

    let night = daysAfter(today, -1);

    while (!marketOpens(night)) {
        night = daysAfter(night, -1);
    }

    return night;
}

/**
 * the nights a Refiner moves model has made calls on whose results aren't in yet
 * (#376), oldest first: every trading day after the newest night its track record
 * has scored, `lastScored`, through the newest night by `today`, New York's
 * 'YYYY-MM-DD' -- see newestNight. A night not in has no row, and no public file
 * lists them, so they are counted from the calendar. None where there are no
 * such nights, and where there is no night scored to count on from.
 *
 * For a Chip equipment moves model, `lastScored` is the newest night with a
 * result on the hold (#393). On 5 and 20 days that is not its record's last row,
 * which is written once the night's 3-day result is in: the newest 2 rows have no
 * 5-day result yet, and the newest 17 no 20-day one (#395). So it is for a VIX
 * moves model (#398), whose newest 15 rows have no 20-day result yet.
 */
export function nightsWaiting(lastScored, today) {
    const newest = newestNight(today);
    const nights = [];

    if (!isDay(lastScored)) {
        return nights;
    }

    for (let night = tradingDaysAfter(lastScored, 1); night <= newest; night = tradingDaysAfter(night, 1)) {
        nights.push(night);
    }

    return nights;
}

/**
 * today in New York, 'YYYY-MM-DD', where the trading days are kept (#290): a
 * pick's buy day has passed once today is after it there, wherever the reader is.
 */
export function newYorkToday(now = new Date()) {
    const parts = {};

    new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/New_York' })
        .formatToParts(now)
        .forEach((part) => {
            parts[part.type] = part.value;
        });

    return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * a duration in seconds, as the pages print it: '1.3 s' to a tenth under ten
 * seconds, as the history keeps it, and to the whole second past them, '52 s',
 * '8 min 52 s', '1 h 0 min 5 s'. Nothing where there is none.
 */
export function formatDuration(seconds) {
    if (!finite(seconds) || seconds < 0) {
        return '';
    }

    if (seconds < 9.95) {
        return `${seconds.toFixed(1)} s`;
    }

    const whole = Math.round(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const rest = whole % 60;

    if (hours) {
        return `${hours} h ${minutes} min ${rest} s`;
    }

    return minutes ? `${minutes} min ${rest} s` : `${rest} s`;
}

//
// an instant as the history writes one: a date and a time, with its offset
//
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/**
 * when an attempt started, as the pages print it: its day and time of day in
 * Eastern time, as the trading days are kept, 'Fri Oct 16, 3:58 AM ET', in
 * summer or winter. The day comes first (#327): a time alone left a reader
 * asking whether it was this morning or yesterday's. It is the day it started
 * in New York, as its night is named -- see worker/model/report.js's testedOn
 * -- so a start past midnight UTC keeps its evening's day. Nothing for text
 * that is not an instant with its offset, which would be read in the reader's
 * own zone.
 *
 * Note: put together from its parts, since a newer Intl writes a narrow space
 *       before AM, which would print differently from one browser to the next.
 */
export function formatStarted(text) {
    const at = typeof text === 'string' && INSTANT.test(text.trim()) ? new Date(text.trim()) : null;

    if (!at || !finite(at.getTime())) {
        return '';
    }

    const parts = {};

    new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/New_York' })
        .formatToParts(at)
        .forEach((part) => {
            parts[part.type] = part.value;
        });

    return `${parts.weekday} ${parts.month} ${parts.day}, ${parts.hour}:${parts.minute} ${parts.dayPeriod} ET`;
}

/**
 * when the newest of a history's nights was tested (#318), as the attempts'
 * card says it beside its title: 'Wed Oct 28, 5:39 AM ET', when it started,
 * whose day is the night's name (#327). Nothing for a history with none, or
 * whose newest night has no start.
 */
export function newestTest(rows) {
    const newest = Array.isArray(rows) && rows.length ? rows[rows.length - 1] : null;

    return newest ? formatStarted(newest.started) : '';
}

/**
 * how long a night's attempt took in all (#318): its training and test, the
 * history's `total_seconds`, and where it was fine-tuned, the fine-tuning after
 * it, `trained_again_seconds`. None where the training and test have no time, as
 * before the trainer kept them, so a night with no fine-tuning reads as it always
 * did.
 */
export function attemptSeconds(row) {
    const first = row ? row.total_seconds : null;

    if (!finite(first) || first < 0) {
        return null;
    }

    return finite(row.trained_again_seconds) && row.trained_again_seconds >= 0 ? first + row.trained_again_seconds : first;
}

/**
 * the note on a night's time where it was fine-tuned (#318), which says what the
 * time is made of, by the name the Live version card gives the fine-tuning's
 * check (#324): '43 min 13 s for the new version’s training and test, then 10
 * min 58 s fine-tuning it.' A fine-tuning whose version did not go live --
 * `trained_again` false: it failed its check, or ran out of time -- still ran,
 * and counts, and the note says the tested version went live instead. Nothing
 * for a night with no fine-tuning.
 */
export function twoPasses(row) {
    if (attemptSeconds(row) === null || !finite(row.trained_again_seconds) || row.trained_again_seconds < 0) {
        return '';
    }

    const passes = `${formatDuration(row.total_seconds)} for the new version’s training and test, then ${formatDuration(row.trained_again_seconds)} fine-tuning it.`;

    return row.trained_again === false ? `${passes} The tested version went live instead.` : passes;
}

/**
 * the models in the order `sort` names, for the score on screen:
 *
 *     score    the best latest score first, which is the lowest loss
 *              and the highest of the rest. A model with none yet comes last
 *     name     by name
 *     went     the most attempts gone live first
 *     since    the live version that went live last first, by the date
 *              wentLiveOn gives (#384), which its row says unless it was taken
 *              down. A retired model's went live before it retired, and comes
 *              after every model still trained
 *
 * Ties are broken by name, so the order never depends on the listing's. On a
 * `hold` (#300), the scores are each model's on it -- see scoresOn -- or with
 * `records`, the track records by name, as /model's list has them -- see
 * scoresAt.
 */
export function sortModels(models, sort, key, hold = null, records = null) {
    const byName = (a, b) => a.name.localeCompare(b.name);
    const scored = (model) => scoreIn((records ? scoresAt(model, hold, records[model.name]) : scoresOn(model, hold)).score, key);

    const compare = {
        name: byName,
        went: (a, b) => b.attempts.went_live - a.attempts.went_live,
        since: (a, b) => {
            const when = (model) => (model.retired ? '' : wentLiveOn(model));

            return when(b).localeCompare(when(a));
        },
        score: (a, b) => {
            const x = scored(a);
            const y = scored(b);

            if (x === null || y === null) {
                return (x === null) - (y === null);
            }

            return scoreOf(key).lower ? x - y : y - x;
        },
    }[sort] || byName;

    return models.slice().sort((a, b) => compare(a, b) || byName(a, b));
}

//
// what a model that has no other to be compared with predicts, by its task's
// id, for a listing that names the task none (#393) -- see compareBlocked
//
const ALONE = {
    [HOME_VALUES]: 'home values',
    [WEATHER_ALERTS]: 'weather alerts',
    [CHIP_MOVES]: 'chip equipment moves',
};

/**
 * why `model` cannot be ticked beside those `picked`, or null where it can: it
 * predicts something else, or three are ticked already. One already ticked can
 * always be unticked.
 *
 * A model of another task can be ticked where `score`, the one compared on, is
 * of what each one's picks would have made and every task ticked names it
 * (#279): the top 10's, Top 10 gain or Top 10 wins. `tasks` are the listing's.
 *
 * A home-values model is never ticked (#350), even with none ticked: no other
 * model predicts what it does, and its months are on no other model's axis.
 * Its task is named as the listing names it, 'home values' where it does not.
 * Nor is a weather model (#370), for the same reasons, its weeks on no other
 * model's axis: 'weather alerts' where the listing names its task none.
 *
 * Nor is a Chip equipment moves model, while no other of `models`, the
 * listing's, is of its task (#393), as where a caller gives none: its holds are
 * results of the same calls, not models of their own. Once there is another, the
 * two are ticked as any task's are, and still never beside another task's.
 *
 * A ticked model can be left out of the comparison (#361), while its list is on a
 * score or a hold it doesn't have: `compared` are those that are in it, every one
 * `picked` unless it says otherwise. One left out still counts toward the three,
 * and says nothing of what the others can be compared on. And a model without the
 * score compared on can't be ticked across tasks, where its task's others can.
 */
export function compareBlocked(model, picked, score = DEFAULT_SCORE, tasks = [], compared = picked, models = []) {
    const alone = inChips(model) && !models.some((each) => inChips(each) && each.name !== model.name);

    if (inMonths(model) || inWeeks(model) || alone) {
        const task = tasks.find((each) => each.id === model.task);
        const name = task && task.name ? `${task.name.charAt(0).toLowerCase()}${task.name.slice(1)}` : ALONE[model.task];

        return `No other model predicts ${name}, so there’s nothing to compare it with.`;
    }

    if (!picked.length || picked.some((each) => each.name === model.name)) {
        return null;
    }

    const ids = compared.map((each) => each.task).concat([model.task])
        .filter((id, at, all) => all.indexOf(id) === at);
    const shared = ids.length > 1 ? sharedScores(ids.map((id) => tasks.find((task) => task.id === id))) : [];

    if (ids.length > 1 && !(shared.includes(score) && hasScore(model, score))) {
        return 'Predicts something else, so it can’t be compared with the ticked models';
    }

    if (picked.length >= COMPARE_MAX) {
        return 'Up to three at once, so the colors stay easy to tell apart';
    }

    return null;
}

//
// how a rates model's name ends (#350): tables-gnn-rates is tables-gnn with the
// three rates added
//
const RATES = '-rates';

/**
 * the model a rates model is set beside (#350): the one of `models`, the
 * listing's, named as `model` is without its `-rates` -- tables-gnn for
 * tables-gnn-rates. Null where that model is not listed, or `model`'s name does
 * not end in `-rates`.
 */
export function withoutRates(model, models) {
    const name = model && typeof model.name === 'string' ? model.name : '';

    if (!name.endsWith(RATES) || !Array.isArray(models)) {
        return null;
    }

    return models.find((each) => each.name === name.slice(0, -RATES.length)) || null;
}

/**
 * whether a rates model's history says which nights' new versions read the
 * rates (#350): its rows carry `rates`, true or false, where the report has the
 * column. Not a history before it, or one not in.
 */
export function readsRates(history) {
    return Array.isArray(history) && history.some((row) => Boolean(row) && Object.prototype.hasOwnProperty.call(row, 'rates'));
}

/**
 * the days of a rates model's track record, `track`, that were predicted with
 * the rates (#350), oldest first: each day's `version` names a night of its
 * history, `history`, by that night's own `version`, whose new version read
 * them, `rates` true. None where either is not in.
 */
export function withRatesDays(track, history) {
    const reading = (Array.isArray(history) ? history : [])
        .filter((row) => row.rates === true && row.version)
        .map((row) => row.version);

    return (Array.isArray(track) ? track : [])
        .filter((row) => reading.includes(row.version))
        .map((row) => row.day)
        .sort();
}

/**
 * one axis of days for several track records: every day any of them holds,
 * oldest first, each with the row of every record that holds it -- so a day a
 * model was not running is a gap in its line rather than a day it is missing
 * from.
 *
 * `records` is { name: rows }, a record that could not be had being null.
 */
export function alignDays(records) {
    const days = {};

    Object.keys(records).forEach((name) => {
        (records[name] || []).forEach((row) => {
            days[row.day] = days[row.day] || { day: row.day };
            days[row.day][name] = row;
        });
    });

    return Object.keys(days).sort().map((day) => days[day]);
}

/**
 * the nights when every one of the VIX moves models compared made a call that has
 * a result on `hold` (#398), oldest first, from their track records, `records`, by
 * name. One of the models makes a call only on some nights, so an average over
 * each one's own nights would set a few of them beside all of them, and these are
 * the same nights for every one. A night the VIX closed exactly where it was has
 * no right or wrong call, so it is none of them -- see vixResult. Each night is:
 *
 *     day         the night, 'YYYY-MM-DD'
 *     count       how many of these nights there are up to it, itself among them
 *     right       the share of them each model called right, by its name
 *     baseline    and the baseline: one number, as it is the same guess for every
 *                 model
 *
 * None where no night is every model's, and where a record isn't in.
 */
export function sharedCalls(records, hold) {
    const names = Object.keys(records);
    const column = columnOf(VIX_SCORE, hold);
    const rightOn = (row) => (row ? scoreIn(row.score, column) : null);

    //
    // how many of the nights so far each model called right, and the baseline
    //
    const rights = {};
    let baseline = 0;

    return alignDays(records)
        .filter((entry) => names.every((name) => rightOn(entry[name]) !== null))
        .map((entry, at) => {
            const right = {};

            names.forEach((name) => {
                rights[name] = (rights[name] || 0) + rightOn(entry[name]);
                right[name] = rights[name] / (at + 1);
            });

            baseline += scoreIn(entry[names[0]].baseline, column);

            return { day: entry.day, count: at + 1, right: right, baseline: baseline / (at + 1) };
        });
}

/**
 * the last `count` days any of the track records holds: the axis every row's
 * trend line is drawn on.
 */
export function recentDays(records, count = TREND_DAYS) {
    return alignDays(records).slice(-count).map((entry) => entry.day);
}
