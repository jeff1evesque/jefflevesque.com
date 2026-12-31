/**
 * report.js: web-worker for the model api's answers (#243): the listing of models,
 * a model's two reports, an options model's picks (#279), a home-values model's
 * predictions (#350), a pairs model's pairs (#365), a weather model's
 * predictions for each state (#370), a refiner model's calls (#376), a chip
 * equipment model's (#393), and a VIX model's (#398).
 *
 *     list            the listing, as the api's json: every task, every model
 *                     with its latest scores, and which layout every model report
 *                     follows (#248). From format 2 on, whether the trainer took a
 *                     model's live version down for doing worse than the baseline,
 *                     and how close each of its checks is to doing so (#263). From
 *                     format 4, how many scored days a model's scores average
 *                     (#293), why a live version was taken down, and what it
 *                     learned from (#295). From format 5, each model's scores on
 *                     each of its holds (#300). From format 12, a home-values
 *                     model's on its holds of 1, 3 and 12 months, and the rates a
 *                     rates model's newest predictions read (#350). From format
 *                     13, the types of model it names, each model's type, and a
 *                     pairs model's scores on its holds of 20 and 30 trading
 *                     days (#365). From format 14, the categories of model it
 *                     names, each model's category, and a weather model's
 *                     scores on its one hold, of 2 weeks (#370). From format
 *                     16, a refiner model's on its one hold, of 20 trading
 *                     days, and how its live version did on its validation
 *                     days (#376). From format 20, a chip equipment model's
 *                     on its holds of 3 and 5 trading days (#393), and from
 *                     format 21 on its hold of 20 (#395). From format 22, a
 *                     VIX model's on its holds of 5 and 20 (#398)
 *     summary         a weather model's summary (#370): whether it is new or
 *                     live, how many scored weeks its averages take in, its
 *                     averages beside the baseline's, its two simple guesses'
 *                     and, once the api has them, NOAA's outlook's, and its
 *                     trend, an average for each scored week. From format 16,
 *                     a refiner model's (#376): the picks it calls, its
 *                     accuracy beside always calling up's, each pick's over
 *                     every scored night, and its trend, an average for each
 *                     scored night. From format 17, its loss and its up/down
 *                     AUC too, beside its no-floods copy's. From format 20, a
 *                     chip equipment model's (#393): the four stocks it calls,
 *                     its two scores on each of its holds beside buying every
 *                     night's, each stock's average gain, how a test of it on
 *                     past years did, and its trend. From format 21, what a
 *                     call option on each of the four made over 20 trading
 *                     days too (#395). From format 22, a VIX model's (#398):
 *                     the share of its calls that were right on each of its
 *                     holds beside the baseline's, how many of its nights had a
 *                     call, how a test of it on past years did, and its trend
 *     history         a model's csv, one row per nightly training attempt: the
 *                     attempt's scores, the live version's and the know-nothing
 *                     baseline's, on the same held-out days, and from 2026-10-15
 *                     on, when the attempt started and how long it took. Each
 *                     names the days it was tested on, the morning its test ran,
 *                     and how long a second pass trained from format 6 (#318).
 *                     From format 12, whether a rates model's attempt reads the
 *                     rates, and its scores with them hidden, and a home-values
 *                     model's monthly retrains (#350). From format 13, a
 *                     formula's go-live checks, and the test days and scores of
 *                     a pairs model's 30-day hold (#365). From format 14, the
 *                     newest finished week a weather model's Monday night
 *                     learned from, the weeks it was tested on, how many it
 *                     trained on, and its two simple guesses' scores (#370).
 *                     From format 16, a refiner model's monthly attempts,
 *                     each of which goes live on schedule, and how many days
 *                     each fit on and was validated on (#376), and from
 *                     format 17 their up/down AUC and the loss of the version
 *                     each would replace
 *     track-record    a model's csv, one row per day it predicted, written once
 *                     that day is scored: its scores and the baseline's, with each
 *                     day's averages worked out here, over the days it is sent
 *                     with. From format 2 on, the check that took the live version
 *                     down, on the day whose score set it off (#263), and the hold
 *                     it ran on where the model has holds (#300). From format 12,
 *                     a home-values model's, one row per month (#350). From
 *                     format 13, a pairs model's, with its 30-day hold's scores,
 *                     how many pairs each hold graded and what all of them made
 *                     (#365). From format 14, a weather model's, one row per
 *                     week, with its alerts, beside two simple guesses and,
 *                     where the record has it, NOAA's outlook (#370). From
 *                     format 16, a refiner model's, one row per night, with
 *                     its call on each pick and how the pick did (#376), and
 *                     from format 17 its loss and its up/down AUC, the AUC
 *                     already pooled over the nights an average takes in. From
 *                     format 20, a chip equipment model's, one row per night,
 *                     with whether it said to buy and what the four stocks
 *                     made after it on each hold, its averages over every
 *                     scored night so far (#393), and from format 21 what a
 *                     call option on each of the four made over 20 trading
 *                     days (#395). From format 22, a VIX model's, one row per
 *                     night, with what it called on each hold and where the VIX
 *                     closed that night and at the hold's end, its averages over
 *                     every scored night so far (#398)
 *
 *     option-picks    an options model's csv of its nightly picks (#279): each
 *                     hold's top 10, or one stock's options best first, up to
 *                     100 for each hold
 *     zip-picks       a home-values model's csv of its newest predictions (#350):
 *                     a row per ZIP code, with the change in its home value the
 *                     model predicts over the next 1, 3 and 12 months
 *     pair-picks      a pairs model's csv of its newest pairs (#365): a row per
 *                     stock, a call and a put on it bought together, the night's
 *                     100 ranked first, best first, and the rest after them
 *     state-picks     a weather model's csv of its newest predictions (#370): a
 *                     row per state, the alerts it expects in the week it
 *                     predicts beside the usual for that week of the year and
 *                     last week's count, and NOAA's risk where the file has it
 *     call-picks      a refiner model's csv of its calls (#376): a row per
 *                     night and pick, the newest 60 nights, each the model's
 *                     chance the pick goes up beside its copy's that reads no
 *                     floods, and once the night is scored, how the pick did
 *     chip-picks      a chip equipment model's csv of its calls (#393): a row per
 *                     night, the newest 60, each whether to buy the four stocks,
 *                     the day they are bought and sold on each hold, and once
 *                     the night is scored on a hold, what they made on it. From
 *                     format 21, each stock's call option that night too (#395)
 *     vix-picks       a VIX model's csv of its calls (#398): a row per night, the
 *                     newest 60, each where the VIX closed, and on each hold the
 *                     day it ends, the call, the chance the VIX closes higher,
 *                     and once the hold is over, where it closed and whether the
 *                     call was right. From format 23, the expected move on each
 *                     hold, and once it is over, how far the VIX moved (#403)
 *
 * It is handed { kind, report, name, average_days } -- `report` as the api's
 * envelope held it, and `average_days` the listing's, for a track record --
 * and answers the same kind and name with what the pages draw: `tasks`,
 * `models`, `format_version`, `average_days`, `types` and `categories` for the
 * listing, `summary` for a summary (#370), `rows` for a report. Each
 * is null where the report is not the shape the api documents,
 * which the page shows as a report it could not load. A report with no rows yet
 * answers none, which is not a failure: a model is listed before its first day
 * is scored. Picks with no rows are, as there is nothing to show of them.
 *
 * Every set of scores carries the three loss adds up beside the four (#265) --
 * see PARTS. A history and a track record give them; the listing does not, and
 * neither would a report without their columns, so there each is null. An
 * options model's track record gives the two its loss adds up for each hold
 * (#322) -- see OPTION_PARTS.
 *
 * From format 3 (#279) a set of scores also carries each of MORE the report
 * gives: an options model's scores, the top 10's of every model, and an options
 * model's for each hold it is held. Only where it gives them, so a report before
 * them reads exactly as it did. A task says which scores its models have, and a
 * live version taken down, and each check, which hold it was where the model
 * has holds. From format 5 a stock model has holds too, and its three averaged,
 * Combined (#300), and the listing gives each model's scores on each of them.
 *
 * A day's average is taken over a model's own scored DAYS, not the calendar. A
 * day it was not running -- before it started, after it retired, a night the
 * trainer did not run -- has no row, so it neither counts as a zero nor shortens
 * the window: the average of a day is of the rows ending at it, as many as the
 * listing's `average_days`, or every row so far while there are fewer.
 *
 * A hold's columns are averaged over the hold's own scored days, as the trainer
 * averages them (#300): a day's 5-day result is in 6 trading days after it, so
 * the newest rows of a longer hold are always empty, and its average over the
 * record's last 20 rows was of 15 days, or of none.
 *
 * From format 12 a home-values model counts months where the others count days
 * (#350) -- see HOME_VALUES. Its track record has a row per month, keyed by
 * `month` where the others have `day`, and a month is read as a day, its first,
 * so whatever goes by day goes by month too. Its holds are 1, 3 and 12 months,
 * and its averages take in its latest 12 scored months, whatever the listing's
 * `average_days`. Its baseline is the better of two simple guesses, and it
 * carries each guess's scores too: no change, and last month's change carried
 * forward.
 *
 * The model of 5-minute moves has holds of minutes (#361) -- see MINUTE_MOVES:
 * 5, 15 and 30 of them, which the listing gives as `5m`, `15m` and `30m`, and its
 * track record in its plain columns, for 5 minutes, and those ending `_15m` and
 * `_30m`. The same `m` is months for a home-values model, whose holds are `1m`,
 * `3m` and `12m`.
 *
 * The pairs models' holds are 20 and 30 trading days (#365) -- see PAIRS: the
 * listing gives them as `20d` and `30d`, and a track record has the 20-day
 * hold's in its plain columns and again in those ending `_20d`, and the 30-day
 * hold's in those ending `_30d`. A night's row is written once its 20-day
 * result is in, and its `_30d` cells fill in 10 trading days later, so the
 * newest nights' are empty, and the 30-day hold's averages are over its own
 * nights, as any hold's are.
 *
 * From format 14 a weather model counts weeks where the others count days
 * (#370) -- see WEATHER_ALERTS. It runs on Monday night, learns from the
 * alerts through the Sunday before, and predicts the Monday-to-Sunday week
 * that starts the following Monday, which is scored once that week is over.
 * Its track record has a row per scored week, keyed by `week` where the others
 * have `day`, a week read as a day, its Monday, as a home-values model's month
 * is read as its first. Its one hold is `2w`, which the listing gives as it
 * gives any model's holds. Its baseline is the better of two simple guesses
 * each week -- the usual count for that week of the year, and last week's
 * count carried forward -- whose scores it carries too, and once the api has
 * them, NOAA's outlook's, scored the same way, on the weeks NOAA issued one.
 * The listing does not say how many scored weeks its scores average: its
 * summary does -- see summary.
 *
 * From format 16 the refiner models call, each night, whether a pick goes up
 * (#376) -- see REFINERS: Valero, `VLO`, and five refiners averaged,
 * `refiners5`, each bought at the 9:40 AM ask on the next trading day and sold
 * at the 3:40 PM bid 20 trading days later, from the flood alerts in the
 * counties where oil refineries are. Their one hold is `20d`, which the listing
 * gives as it gives any model's holds, and their one score is acc_up, the share
 * of their calls that were right, beside always calling up's. Each also trains
 * a copy of itself that reads no floods, the baseline its history's losses are
 * set beside. On the first night of each month a new version is built from
 * scratch and goes live at once, whatever its scores, so a history has a row a
 * month. Their summary names the picks they call and gives each pick's averages
 * over every scored night; their track record, each pick's call on each night
 * and how the pick did; and their calls, each pick's chance of going up beside
 * the copy's.
 *
 * From format 17 they are scored on their loss and their up/down AUC too, each
 * beside the copy's that reads no floods, whose chances are its baseline's
 * (#376) -- see REFINER_SCORES. acc_up's baseline stays always calling up. A
 * night has one or two picks, too few for an AUC, so each night's pools the
 * picks of the nights an average takes in, and is never averaged again -- see
 * pooledAuc.
 *
 * From format 20 a chip equipment model says, each night, whether to buy four
 * makers of chip equipment at the 9:40 AM ask on the next trading day (#393) --
 * see CHIPS. Each call has a result on each hold, what the four made when sold
 * at the 3:40 PM bid 3 trading days later, 5, and from format 21, 20 (#395), so
 * its holds are `3d`, `5d` and `20d`, the last only where a report has it: the
 * listing's own scores, and a track record's plain columns, are the 3-day
 * hold's. Its scores are call_gain, the four's average gain after a buy call,
 * and call_wins, the share of its buy calls that made money, each null until a
 * buy call has a result, and its baseline's are the same two over every night,
 * with a buy call or without one. Buy calls can be few and far between, so its
 * averages take in every scored night since it started, whatever the listing's
 * `average_days`, which still says when it is no longer New. Its summary also
 * has each stock's averages and how a test of it on past years did, each on
 * every hold -- see chipSummary. Now and then it says nothing for a night, which
 * then has no row in its track record or its calls.
 *
 * From format 21 each of its calls is also scored over the 20 trading days with
 * a call option on each of the four, in place of its shares (#395). That is a
 * second number beside the shares' 20-day result, not one of the model's
 * scores. A summary has it in the hold's `options` -- see callOptionAveragesOf
 * -- and a track record in `baseline_option_gain_20d`, and its calls name the
 * call option each stock had that night -- see callOptionsOf. Each is read only
 * where a report has it, so one without them reads as it did.
 *
 * From format 22 the VIX models say, each night, whether the VIX will close
 * higher 5 and 20 trading days later than it closed that day (#398) -- see VIX.
 * Their holds are `5d` and `20d`, the listing's own scores and a track record's
 * plain columns the 5-day hold's, and their one score is acc_up, the share of
 * their calls that were right, beside the baseline's on the same nights. One of
 * them makes a call only on some nights, so its averages can be null long after
 * its nights have results. Averages take in every scored night since the model
 * started, as a chip equipment model's do. A night has its result on a hold once
 * the record says where the VIX closed at the hold's end, `close_5d` or
 * `close_20d`: with a call or without one, and where it closed exactly where it
 * was, which counts for no call.
 *
 * Note: everything this needs is written inside the exported function. A worker
 *       is built from the function's TEXT -- see web-worker.js -- so a helper
 *       outside it, or one the build adds, is not there when it runs. That rules
 *       out syntax the build rewrites into helpers of its own: a spread, for...of,
 *       or `typeof x === 'object'` -- see model-report.test.js, which builds this
 *       file as the bundle does and runs the function's text on its own.
 *
 * Note: the csvs are read here rather than through papaparse, which a worker
 *       cannot import. They hold dates, times, words and numbers, and an
 *       option's contract, whose name holds spaces. A home-values model's picks
 *       hold the names of places too, and a metro's often holds a comma, so its
 *       cell is quoted, as a csv writer quotes any cell that holds a comma or a
 *       quote (#350) -- see cellsOf. A line with no quote splits on every comma,
 *       as before.
 */

export default () => {
    //
    // the scores every report carries, as the api names them
    //
    const SCORES = ['loss', 'auc_up', 'auc_beats', 'acc_up'];

    //
    // the three scores loss adds up (#265): the log loss of whether each stock
    // went up, and of whether it beat the average stock, and the pinball loss of
    // the size of its move. A history and a track record carry each one under
    // every prefix they carry a score under
    //
    const PARTS = ['up_log_loss', 'beats_log_loss', 'move_pinball'];

    //
    // every score a set of scores is read for, and averaged for
    //
    const READ = SCORES.concat(PARTS);

    //
    // the endings of a hold's columns (#279): its picks held 1, 5 or 20 trading
    // days, or from format 13 a pairs model's held 30 (#365), or from format 20
    // a chip equipment model's held 3 (#393), and from format 5 a stock model's
    // three holds averaged (#300)
    //
    const HOLDS = ['_1d', '_3d', '_5d', '_20d', '_30d'];
    const COMBINED = '_combined';

    //
    // the endings of a home-values model's longer holds' columns, from format 12
    // (#350): its predicted changes over 3 and 12 months. Its 1-month hold's are
    // its plain columns, as a stock model's 1-day hold's are. The `m` is months
    //
    const MONTH_ENDS = ['_3m', '_12m'];

    //
    // and those of 5-minute moves (#361): its predictions over 15 and 30 minutes.
    // Its 5-minute hold's are its plain columns. The `m` is minutes here, and
    // none of these ends a column that one of the months' does
    //
    const MINUTE_ENDS = ['_15m', '_30m'];
    const HOLD_ENDS = HOLDS.concat(MONTH_ENDS, MINUTE_ENDS, [COMBINED]);

    //
    // the scores a set carries only where the report gives them (#279): an
    // options model's chance of making money ranked against what did, and every
    // model's top 10 -- the average gain of each night's 10 best picks, and how
    // many of them made money. An options model gives its four scores again for
    // each hold, 1, 5 and 20 trading days, as `<score>_1d`, `_5d` and `_20d`.
    //
    // From format 5 a stock model gives every one of its scores for each hold
    // too, loss's three parts among them, and the four and the parts again as
    // `<score>_combined` (#300): the average of the day's 1, 5 and 20-day ones.
    // The top 10 has none of those, a 20-day gain and a 1-day gain not being the
    // same kind of number.
    //
    // From format 12 a home-values model gives its loss again for its 3 and
    // 12-month holds, as `loss_3m` and `loss_12m`, and so does each set of
    // scores beside it (#350). And the model of 5-minute moves gives every one of
    // its scores again for 15 and 30 minutes, as `<score>_15m` and `_30m` (#361).
    //
    // From format 13 a pairs model's top 10 also says how many of them did
    // better than the middle one of the night's 100 pairs, `top10_right`, and it
    // gives every one of its scores again for its 20 and 30-day holds, as
    // `<score>_20d` and `_30d` (#365)
    //
    // From format 20 a chip equipment model gives two of its own: the average
    // gain of its buy calls, `call_gain`, a share, and the share of them that
    // made money, `call_wins`, and each again for its 3 and 5-day holds, as
    // `<score>_3d` and `_5d` (#393), and from format 21 for its 20-day one, as
    // `<score>_20d` (#395) -- see CHIPS
    //
    const TRADES = ['profit_auc', 'top10_gain', 'top10_wins', 'top10_right', 'call_gain', 'call_wins'];
    const MORE = TRADES.slice();

    //
    // the two scores an options model's loss adds up on each hold (#322): the log
    // loss of the chance each option makes money, and the pinball loss of its
    // gain. Its track record gives them for each hold alone, `<score>_1d` and so
    // on, and averaged as its other columns of the hold are, they add up to its
    // loss
    //
    const OPTION_PARTS = ['profit_log_loss', 'gain_pinball'];

    HOLDS.concat(MONTH_ENDS, MINUTE_ENDS).forEach(function (hold) {
        READ.concat(TRADES, OPTION_PARTS).forEach(function (score) {
            MORE.push(score + hold);
        });
    });

    READ.forEach(function (score) {
        MORE.push(score + COMBINED);
    });

    //
    // the keys the listing gives each hold's scores under, from format 5 on
    // (#300) -- see holdScoresOf
    //
    const HOLD_KEYS = ['1d', '5d', '20d', 'combined'];

    //
    // the keys the listing gives a home-values model's holds under, from format
    // 12 (#350): 1, 3 and 12 months. They are read for a home-values model
    // alone, and its holds are read under no other key
    //
    const MONTH_KEYS = ['1m', '3m', '12m'];

    //
    // the task of the model that predicts, once a month, how each ZIP code's
    // home value changes (#350), and how many of its latest scored months each
    // of its averages takes in -- the listing's, and each month's in its track
    // record -- whatever the listing's `average_days` says
    //
    const HOME_VALUES = 'home-values';
    const MONTHS = 12;

    //
    // the task of the model that predicts, every 5 minutes, how each stock moves
    // over the next 5, 15 and 30 minutes, and the keys the listing gives its
    // holds under (#361). They are read for that task alone, as MONTH_KEYS are
    // for home values: a `5m` on any other task's model is none of its holds
    //
    const MINUTE_MOVES = 'next-5-minutes';
    const MINUTE_KEYS = ['5m', '15m', '30m'];

    //
    // the task of the models that pick, each night, pairs of options -- a call
    // and a put on the same stock, bought together -- and the keys the listing
    // gives their holds under, from format 13 (#365): 20 and 30 trading days.
    // They are read for that task alone: a `30d` on any other task's model is
    // none of its holds, and a `1d` on a pairs model none of its
    //
    const PAIRS = 'option-pairs';
    const PAIR_KEYS = ['20d', '30d'];

    //
    // the task of the model that predicts, each Monday night, how many weather
    // alerts each state will have in the Monday-to-Sunday week that starts the
    // following Monday, from format 14 (#370), and the key the listing gives
    // its one hold under: `2w`, its plain scores. It counts weeks where the
    // others count days. The key is read for that task alone, as MONTH_KEYS
    // are for home values: a `1d` on its model is none of its holds, and a `2w`
    // on any other task's model none of that model's
    //
    const WEATHER_ALERTS = 'weather-alerts';
    const WEEK_KEYS = ['2w'];

    //
    // the task of the models that call, each night, whether a pick goes up from
    // the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading
    // days later, from format 16 (#376), and the key the listing gives their
    // one hold under: `20d`, their plain scores. The key is read for that task
    // alone, as PAIR_KEYS are for pairs: a `1d` or a `combined` on a refiner
    // model is none of its holds
    //
    const REFINERS = 'refiner-moves';
    const REFINER_KEYS = ['20d'];

    //
    // the scores a refiner model's summary gives (#376), in the order its task
    // names them from format 17: its log loss over its picks, how well its
    // chances rank the picks that went up above those that went down, and the
    // share of its calls that were right. Format 16 gives acc_up alone
    //
    const REFINER_SCORES = ['loss', 'auc_up', 'acc_up'];

    //
    // the task of the models that say, each night, whether to buy four makers
    // of chip equipment at the 9:40 AM ask on the next trading day, from format
    // 20 (#393), and the keys the listing gives their holds under: `3d` and
    // `5d`, the one call sold at the 3:40 PM bid 3 trading days later, and 5,
    // and from format 21 `20d`, sold 20 trading days later (#395). Their plain
    // scores are the 3-day hold's. The keys are read for that task alone, as
    // PAIR_KEYS are for pairs: a `3d` on any other task's model is none of its
    // holds, and a `1d` on one of these none of its
    //
    const CHIPS = 'chip-moves';
    const CHIP_KEYS = ['3d', '5d', '20d'];

    //
    // the scores a chip equipment model has (#393), in the order its task names
    // them: the four's average gain after a buy call, and the share of its buy
    // calls that made money
    //
    const CHIP_SCORES = ['call_gain', 'call_wins'];

    //
    // the task of the models that say, each night, whether the VIX will close
    // higher 5 and 20 trading days later than it closed that day, from format 22
    // (#398), and the keys the listing gives their holds under: `5d`, their
    // plain scores, and `20d`. The keys are read for that task alone, as
    // CHIP_KEYS are for the chip equipment models: a `1d` or a `combined` on a
    // VIX model is none of its holds
    //
    const VIX = 'vix-moves';
    const VIX_KEYS = ['5d', '20d'];

    //
    // the one score a VIX model has (#398): the share of its calls that were
    // right
    //
    const VIX_SCORES = ['acc_up'];

    //
    // the sets of scores a report gives beside the model's and the baseline's,
    // each only where it has their columns: a home-values model's two simple
    // guesses, from format 12 (#350) -- every ZIP code's home value stays the
    // same, and each keeps changing as it did over its newest month -- as
    // `no_change_<score>` and `carried_<score>`. Its baseline's scores are its
    // better guess's
    //
    const GUESSES = ['no_change', 'carried'];

    //
    // and a weather model's two, from format 14 (#370): the usual count for
    // that week of the year, and last week's count carried forward, as
    // `baseline_usual_<score>` and `baseline_last_week_<score>`, its baseline
    // being the better of the two each week. A weekly track record may give
    // NOAA's outlook's loss beside them too -- see NOAA
    //
    const WEEK_GUESSES = ['usual', 'last_week'];

    //
    // NOAA's outlook, turned into a count for each state and scored as the
    // model is (#370): a weekly track record gives its loss, empty for a week
    // NOAA issued no outlook for, in a column of its own once the api has it,
    // and none before. A weekly row reads it only where the record has the
    // column, and has none of it otherwise
    //
    const NOAA = 'noaa';

    //
    // how many of a model's scored days an average takes in, where the listing
    // does not say: before format 4, which gives it as `average_days` (#293)
    //
    const WINDOW = 20;

    //
    // how a live version came to be live: the model's first version, a nightly
    // update, or a weekly retrain, and from format 12 a home-values model's
    // monthly retrain (#350), as from format 16 a refiner model's is (#376)
    //
    const LIVE_KINDS = ['first', 'nightly', 'weekly', 'monthly'];

    //
    // why the trainer took a live version down, from format 4 on (#295) -- see
    // downOf
    //
    const REASONS = ['worse', 'not_ahead', 'track_record'];

    //
    // why a night's new version went live or was kept back, as a history gives
    // it from format 11 on, from format 12 a home-values model's kept back for
    // giving every ZIP code the same prediction (#350), and from format 16 a
    // refiner model's monthly version, which goes live on schedule, whatever
    // its scores (#376) -- see history
    //
    const NIGHT_REASONS = [
        'first',
        'ahead_of_baseline',
        'behind_baseline',
        'ahead_of_live',
        'behind_live',
        'same_for_every_stock',
        'same_for_every_zip',
        'monthly_refit',
    ];

    const DAY = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

    //
    // a ZIP code: 5 digits, kept as text, so 02139 keeps its leading zero
    //
    const ZIP = /^[0-9]{5}$/;

    //
    // the format from which the listing names the categories of model there
    // are, and each model its own (#370) -- see listing
    //
    const CATEGORIES_FORMAT = 14;

    //
    // a state, as a weather model's picks name one (#370): its two letters, in
    // capitals
    //
    const STATE = /^[A-Z]{2}$/;

    //
    // NOAA's risk in a state, as a weather model's picks give it from format 15
    // (#370), weakest first: the strongest area NOAA's outlook marks on any part
    // of the state, in NOAA's words. Its flood outlook has no levels
    //
    const RISKS = ['none', 'heavy precipitation', 'flooding possible', 'flooding likely', 'flooding occurring or imminent'];

    //
    // which way a refiner model calls a pick, and which way the floods pushed
    // the call, as its calls give them from format 16 (#376)
    //
    const DIRECTIONS = ['up', 'down'];

    //
    // the ending of the column a refiner model's track record gives each
    // pick's chance under, from format 16 (#376): `VLO_chance`, and beside it
    // `VLO_chance_none`, `VLO_return` and the rest -- see pickIdsIn
    //
    const CHANCE = '_chance';

    //
    // the ending of the column a chip equipment model's calls give each stock's
    // call option's strike under, from format 21 (#395): `AMAT_option_strike`,
    // and beside it `AMAT_option_expiry` and `AMAT_option_last_ask` -- see
    // callOptionsOf
    //
    const STRIKE = '_option_strike';

    function isRecord(value) {
        return value !== null && value !== undefined && value === Object(value) && !Array.isArray(value);
    }

    function has(source, key) {
        return Object.prototype.hasOwnProperty.call(source, key);
    }

    function dayOf(value) {
        return typeof value === 'string' && DAY.test(value.trim()) ? value.trim() : null;
    }

    function textOf(value) {
        return typeof value === 'string' ? value.trim() : '';
    }

    //
    // a csv cell's text, or null for an empty one
    //
    function nameOf(value) {
        return textOf(value) || null;
    }

    //
    // a number, or null for anything that is not one -- an empty csv cell
    // included, which Number would read as 0
    //
    function numberOf(value) {
        if (value === null || value === undefined || String(value).trim() === '') {
            return null;
        }

        const parsed = Number(value);

        return isFinite(parsed) ? parsed : null;
    }

    //
    // a VIX model's points, from format 23 (#403): a number of 0 or more, in a
    // csv cell or in the summary, or null for none. Text in the summary is not
    // read as a number, as its counts are not
    //
    function pointsCellOf(value) {
        const parsed = numberOf(value);

        return parsed !== null && parsed >= 0 ? parsed : null;
    }

    function pointsOf(value) {
        return typeof value === 'number' && isFinite(value) && value >= 0 ? value : null;
    }

    function countOf(value) {
        const parsed = numberOf(value);

        return parsed !== null && parsed >= 0 && Math.round(parsed) === parsed ? parsed : 0;
    }

    //
    // which layout every model report follows (#248): the whole number the
    // listing gives, or 0, the reports as first published, for a listing that
    // gives none or gives something else. Unlike a count, text is not read as a
    // number: the api writes the version as one
    //
    function formatOf(value) {
        return typeof value === 'number' && isFinite(value) && Math.round(value) === value && value >= 0 ? value : 0;
    }

    //
    // a whole number of at least `least`, as the listing writes one, or null.
    // Text is not read as a number, as the format_version's is not
    //
    function wholeOf(value, least) {
        return typeof value === 'number' && isFinite(value) && Math.round(value) === value && value >= least ? value : null;
    }

    //
    // how many of a model's scored days its scores average, and how many it has
    // to have before it is no longer New, from format 4 on (#293): the listing's
    // `average_days`, a whole number of at least 1, or WINDOW, as the trainer
    // averaged before it said
    //
    function averageDaysOf(value) {
        const days = wholeOf(value, 1);

        return days === null ? WINDOW : days;
    }

    //
    // a csv cell's whole number of at least 1, or null for an empty cell and
    // anything that is not one
    //
    function wholeCellOf(value) {
        const parsed = numberOf(value);

        return parsed !== null && Math.round(parsed) === parsed && parsed >= 1 ? parsed : null;
    }

    //
    // a csv cell's count, a whole number of 0 or more, or null for an empty cell
    // and anything that is not one
    //
    function countCellOf(value) {
        return wholeOf(numberOf(value), 0);
    }

    //
    // which hold a check is of, from format 3 on (#279): the trading days an
    // options model's picks are held, or none for a model that has no holds --
    // given as null, or not at all. Anything else is not whole, and undefined
    // here, so the check it is on is read as one that is not
    //
    function holdOf(value) {
        if (!has(value, 'hold') || value.hold === null) {
            return null;
        }

        return wholeOf(value.hold, 1) === null ? undefined : value.hold;
    }

    //
    // a check with the hold it is of, where it is of one
    //
    function withHold(check, hold) {
        if (hold !== null) {
            check.hold = hold;
        }

        return check;
    }

    //
    // a model's live version taken down by the trainer, from format 2 on (#263):
    // the night it was, and the check that did it -- `days`, 1 for each day on
    // its own or 5 or 20 for an average over its latest scored days, and
    // `in_a_row`, how many scored days in a row it was worse than the baseline --
    // and from format 3, the hold it was of (#279).
    //
    // From format 4, why (#295): `worse`, the check that `days` and `in_a_row`
    // name; `not_ahead`, a live version that went live without beating the
    // baseline; and `track_record`, a track record no better than the
    // baseline's. Neither of the last two names a check, so their counts are
    // null. Every take-down before format 4 is `worse`, and so is a reason this
    // does not know.
    //
    // Null while it is live, and for one that names no night. A night is enough
    // to be down: a count or a hold that cannot be read is none, rather than a
    // model taken down read as live
    //
    function downOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        const since = dayOf(value.since);
        const hold = holdOf(value);

        if (!since) {
            return null;
        }

        return withHold({
            since: since,
            reason: REASONS.indexOf(value.reason) >= 0 ? value.reason : 'worse',
            days: wholeOf(value.days, 1),
            in_a_row: wholeOf(value.in_a_row, 1),
        }, hold === undefined ? null : hold);
    }

    //
    // what a live version learned from, from format 4 on (#295): `training`, the
    // days it trained on, `stopping`, those that decided when it stopped, and
    // `first` and `last`, the oldest and newest of all of them. None where the
    // listing gives none, as one before format 4 does, or gives them unreadable.
    // A version learns from a day at least, so none trained on is none read
    //
    function liveDaysOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        const training = wholeOf(value.training, 1);
        const first = dayOf(value.first);
        const last = dayOf(value.last);

        return training !== null && first && last
            ? { training: training, stopping: wholeOf(value.stopping, 0), first: first, last: last }
            : null;
    }

    //
    // the check of the live version's fine-tune, from the trainer's format 6
    // (#315): `passed`, whether the fine-tuned model passed it, `by`, the tested
    // model's loss on its stopping days less the fine-tuned model's -- above 0
    // where the fine-tune did better -- and `slack`, how much worse it may do and
    // still pass. None where the listing gives none, as one before format 6
    // does, or gives it unreadable
    //
    function fineTuneOf(value) {
        if (!isRecord(value) || (value.passed !== true && value.passed !== false)) {
            return null;
        }

        const by = numberOf(value.by);
        const slack = numberOf(value.slack);

        return by !== null && slack !== null && slack >= 0
            ? { passed: value.passed, by: by, slack: slack }
            : null;
    }

    //
    // how a refiner model's live version did on the days its go-live was
    // decided on, its validation days, which it never trained on, from format
    // 16 (#376): `days`, those days, oldest first, each a day on the calendar,
    // anything else passed over; `loss`, its loss on them; `baseline_loss`, its
    // copy's that reads no floods; and `replaced_loss`, the version it replaced,
    // which format 16 gives as null, a monthly version having to beat none, and
    // format 17 as a number but for a first version: each a number or null.
    // Format 17's AUCs, `auc_up` and `baseline_auc_up`, no page draws, so they
    // are passed over. And `reason`, why it went live, as its row of the
    // history says, `monthly_refit`: the text, or null. None where the listing
    // gives none, or gives something other than an object, as it gives null for
    // a version with no row in its history
    //
    function heldOutOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        return {
            days: (Array.isArray(value.days) ? value.days : [])
                .map(calendarDayOf)
                .filter(function (day) { return day !== null; })
                .sort(),
            loss: finiteOf(value.loss),
            baseline_loss: finiteOf(value.baseline_loss),
            replaced_loss: finiteOf(value.replaced_loss),
            reason: nameOf(value.reason),
        };
    }

    //
    // the rates a rates model's newest predictions read, from format 12 (#350):
    // `day`, the day whose 3:40 PM prices they were made from, and for each rate
    // `series`, which it is -- the 30 and 15-year mortgage rates, `apor_30y` and
    // `apor_15y`, or the prime rate, `prime` -- its `level`, in percent, its
    // changes over 1 and 4 weeks, in percentage points, and the day it is of,
    // `date`, each a number or a day, or null. A rate that names no series is
    // passed over. The listing leaves `rates` out until the version in charge
    // reads them, so none where it gives none, gives no day, or gives no rate
    //
    function ratesOf(value) {
        if (!isRecord(value) || !dayOf(value.day) || !Array.isArray(value.rates)) {
            return null;
        }

        const rates = value.rates
            .filter(function (rate) {
                return isRecord(rate) && textOf(rate.series) !== '';
            })
            .map(function (rate) {
                return {
                    series: textOf(rate.series),
                    level: numberOf(rate.level),
                    change_1w: numberOf(rate.change_1w),
                    change_4w: numberOf(rate.change_4w),
                    date: dayOf(rate.date),
                };
            });

        return rates.length ? { day: dayOf(value.day), rates: rates } : null;
    }

    //
    // a number as the api's json writes one, or null (#370). Text is not read
    // as a number, as a whole number's is not -- see wholeOf
    //
    function finiteOf(value) {
        return typeof value === 'number' && isFinite(value) ? value : null;
    }

    //
    // how close each of the trainer's checks is to taking the live version down,
    // as of the newest scored day (#263): `days`, `in_a_row` -- how many scored
    // days in a row it has been worse, or null until it has enough days -- and
    // `limit`, the count that takes it down, and from format 3 the hold it is of
    // (#279), an options model's checks running on each. A check that is not
    // whole is passed over, and a listing before format 2 gives none
    //
    function behindOf(value) {
        return (Array.isArray(value) ? value : [])
            .filter(function (check) {
                return isRecord(check)
                    && wholeOf(check.days, 1) !== null
                    && wholeOf(check.limit, 1) !== null
                    && (check.in_a_row === null || wholeOf(check.in_a_row, 0) !== null)
                    && holdOf(check) !== undefined;
            })
            .map(function (check) {
                return withHold({ days: check.days, in_a_row: check.in_a_row, limit: check.limit }, holdOf(check));
            });
    }

    //
    // the scores a task's models have, in the order the pages offer them, from
    // format 3 on (#279): each name once, as text. Undefined for a task that does
    // not say, as one before format 3 does not
    //
    function taskScoresOf(value) {
        if (!Array.isArray(value)) {
            return undefined;
        }

        const named = [];

        value.forEach(function (name) {
            const score = textOf(name);

            if (score && named.indexOf(score) < 0) {
                named.push(score);
            }
        });

        return named;
    }

    //
    // the types of model the listing names, from format 13 on (#365): each an
    // `id` and a `name`, as text, in the listing's order, and each id once. One
    // without both is passed over, and a listing before format 13 names none.
    // From format 14 the categories of model it names are read alike (#370)
    //
    function typesOf(value) {
        const types = [];
        const named = {};

        (Array.isArray(value) ? value : []).forEach(function (entry) {
            const id = isRecord(entry) ? textOf(entry.id) : '';
            const name = isRecord(entry) ? textOf(entry.name) : '';

            if (id && name && !named[id]) {
                named[id] = true;
                types.push({ id: id, name: name });
            }
        });

        return types;
    }

    //
    // the four scores and loss's three parts, read off a csv row's columns named
    // `prefix` and the score, or off an object of them, and each of MORE that it
    // has a column or a key for (#279)
    //
    function scoresOf(source, prefix) {
        const scores = {};

        READ.forEach(function (score) {
            scores[score] = numberOf(source[prefix + score]);
        });

        MORE.forEach(function (score) {
            if (has(source, prefix + score)) {
                scores[score] = numberOf(source[prefix + score]);
            }
        });

        return scores;
    }

    //
    // a model's scores on each of its holds, from format 5 on (#300): `days`, how
    // many scored days the hold has, and `score` and `baseline`, its scores
    // averaged over its own latest `average_days` of them, each read as the
    // listing's own are, or null before the first. Only the holds the listing
    // gives under `keys` -- see keysOf -- and none for one before format 5, which
    // gives none
    //
    function holdScoresOf(value, keys) {
        if (!isRecord(value)) {
            return null;
        }

        const holds = {};

        keys.forEach(function (key) {
            const hold = value[key];

            if (isRecord(hold)) {
                holds[key] = {
                    days: countOf(hold.days),
                    score: isRecord(hold.score) ? scoresOf(hold.score, '') : null,
                    baseline: isRecord(hold.baseline) ? scoresOf(hold.baseline, '') : null,
                };
            }
        });

        return Object.keys(holds).length ? holds : null;
    }

    //
    // the keys a task's models have their holds under: days and Combined, or a
    // home-values model's months (#350), the minutes of 5-minute moves (#361),
    // a pairs model's 20 and 30 days (#365), a weather model's one hold of 2
    // weeks (#370), a refiner model's one hold of 20 trading days (#376), a
    // chip equipment model's 3 and 5 days (#393), and 20 (#395), or a VIX
    // model's 5 and 20 (#398)
    //
    function keysOf(task) {
        if (task === HOME_VALUES) {
            return MONTH_KEYS;
        }

        if (task === PAIRS) {
            return PAIR_KEYS;
        }

        if (task === WEATHER_ALERTS) {
            return WEEK_KEYS;
        }

        if (task === REFINERS) {
            return REFINER_KEYS;
        }

        if (task === CHIPS) {
            return CHIP_KEYS;
        }

        if (task === VIX) {
            return VIX_KEYS;
        }

        return task === MINUTE_MOVES ? MINUTE_KEYS : HOLD_KEYS;
    }

    //
    // each of `readers`' columns that a csv row has, read by its reader into
    // `target` under the column's name. A report written before a column has
    // none, and reads as it did (#350)
    //
    function withColumns(target, row, readers) {
        Object.keys(readers).forEach(function (column) {
            if (has(row, column)) {
                target[column] = readers[column](row[column]);
            }
        });

        return target;
    }

    //
    // each set of scores in `sets` that a csv row has, read as scoresOf reads
    // one off the columns named `<set>_<score>`, into `target` under the set's
    // name: only where the csv has the set's loss, so a report written before
    // it reads as it did (#350). A weather model's simple guesses' columns
    // start `baseline_`, its `prefix`, as each is a baseline (#370)
    //
    function withScores(target, row, sets, prefix = '') {
        sets.forEach(function (set) {
            if (has(row, prefix + set + '_loss')) {
                target[set] = scoresOf(row, prefix + set + '_');
            }
        });

        return target;
    }

    //
    // a csv's rows, each an object keyed by the header -- see cellsOf
    //
    function rowsOf(csv) {
        const lines = String(csv).split(/\r?\n/).filter(function (line) {
            return line.trim() !== '';
        });

        if (!lines.length) {
            return [];
        }

        const header = cellsOf(lines[0]).map(function (name) {
            return name.trim();
        });

        return lines.slice(1).map(function (line) {
            const cells = cellsOf(line);
            const row = {};

            header.forEach(function (name, at) {
                row[name] = at < cells.length ? cells[at].trim() : '';
            });

            return row;
        });
    }

    //
    // a csv line's cells, read as python's csv module reads them (#350). A cell
    // whose first character is a quote is quoted, as a csv writer quotes one
    // that holds a comma or a quote: it is read up to the quote that closes it,
    // commas and all, each two quotes in a row inside it read as one, and on
    // to the next comma as written. A quote anywhere else is a character like
    // any other, so a cell that holds one but is not quoted reads as it did,
    // and a quote that is never closed holds the rest of the line. A line with
    // no quote splits on every comma, as before
    //
    function cellsOf(line) {
        if (line.indexOf('"') < 0) {
            return line.split(',');
        }

        const cells = [];
        let cell = '';
        let start = 0;
        let quoted = false;

        for (let at = 0; at < line.length; at += 1) {
            const char = line.charAt(at);

            if (quoted && char === '"' && line.charAt(at + 1) === '"') {
                cell += '"';
                at += 1;
            } else if (quoted && char === '"') {
                quoted = false;
            } else if (quoted) {
                cell += char;
            } else if (char === ',') {
                cells.push(cell);
                cell = '';
                start = at + 1;
            } else if (char === '"' && at === start) {
                quoted = true;
            } else {
                cell += char;
            }
        }

        cells.push(cell);

        return cells;
    }

    //
    // whether a track record goes by month, as a home-values model's does from
    // format 12 (#350): its header names a `month` and no `day`. Only a track
    // record does: a history goes by day, whatever its header names
    //
    function byMonth(rows) {
        return rows.length > 0 && has(rows[0], 'month') && !has(rows[0], 'day');
    }

    //
    // whether a track record goes by week, as a weather model's does from
    // format 14 (#370): its header names a `week`, and neither a `day` nor a
    // `month`. Only a track record does: a weather model's history names the
    // newest finished week each night learned from, and goes by day
    //
    function byWeek(rows) {
        return rows.length > 0 && has(rows[0], 'week') && !has(rows[0], 'day') && !has(rows[0], 'month');
    }

    //
    // the column a track record's rows are keyed by: `month` for one by month
    // (#350), `week` for one by week (#370), and `day` for every other
    //
    function keyOf(rows) {
        if (byMonth(rows)) {
            return 'month';
        }

        return byWeek(rows) ? 'week' : 'day';
    }

    //
    // whether a day is one on the calendar. '2026-13-01' and '2026-02-30' are
    // written as days, but a date made of the first is invalid, and of the
    // second is invalid in one browser and the 2nd of March in another; a day
    // a row is keyed on goes into such a date -- see testedOn
    //
    function onCalendar(day) {
        const at = new Date(day + 'T12:00:00Z');

        return isFinite(at.getTime()) && at.toISOString().slice(0, 10) === day;
    }

    //
    // a day on the calendar, or null for anything else (#376): a day a page
    // writes out as a date, as a refiner model's validation days and its calls'
    // nights are -- see heldOutOf and callPicks
    //
    function calendarDayOf(value) {
        const day = dayOf(value);

        return day && onCalendar(day) ? day : null;
    }

    //
    // one row per day, oldest first, each keyed by its `key` column: `day`, or
    // a track record's `month`, read as a day (#350), or its `week` (#370) --
    // see keyOf. A day written twice keeps the later row, as a rerun night
    // writes its day again, and a row whose day is not on the calendar is
    // passed over, as is one with no day
    //
    function byDay(rows, read, key) {
        const days = {};

        rows.forEach(function (row) {
            const day = dayOf(row[key]);

            if (day && onCalendar(day)) {
                days[day] = read(row, day);
            }
        });

        return Object.keys(days).sort().map(function (day) {
            return days[day];
        });
    }

    //
    // one score's mean over `days`, those of them that have one, into `average`,
    // or null where none does -- and into `counts`, how many have one (#363), so
    // the pages say how many days a number averages rather than how many it
    // looked back over
    //
    function averageScore(days, field, score, average, counts) {
        const values = days
            .map(function (row) { return row[field][score]; })
            .filter(function (value) { return value !== null; });

        average[score] = values.length
            ? values.reduce(function (sum, value) { return sum + value; }, 0) / values.length
            : null;
        counts[score] = values.length;
    }

    //
    // each score's mean over `recent`, and how many days it takes in, in `counts`
    // -- see averageScore. Loss's three parts are averaged alike, so where every
    // day has them, their averages add up to loss's. Every row of one report
    // carries the same scores, its header's -- see scoresOf -- so the newest's are
    // every row's
    //
    function averageOf(recent, field, counts = {}) {
        const average = {};

        Object.keys(recent[recent.length - 1][field]).forEach(function (score) {
            averageScore(recent, field, score, average, counts);
        });

        return average;
    }

    //
    // the listing: the models with a name and a task, each named once, and the
    // tasks they name, in the listing's order. A task a model names that the
    // listing does not describe is named by its id, after the rest; one no model
    // names is left out, having nothing to list. A task keeps the scores it names
    // from format 3 on (#279). Every model carries the listing's `average_days`
    // (#293), so whatever has a model has its number, and from format 5 its
    // scores on each hold, where the listing gives them (#300).
    //
    // From format 12 (#350) a home-values model's scores average its latest
    // MONTHS scored months, so it carries that number instead, and its holds
    // are read in months alone -- see MONTH_KEYS -- as those of 5-minute moves
    // are in minutes (#361). A rates model carries the rates its newest
    // predictions read, where the listing gives them -- see ratesOf.
    //
    // From format 13 (#365) the listing names the types of model there are --
    // see typesOf -- and each model its own, `type`, which a model carries only
    // where it is given as text, so one before format 13 reads as it did. A
    // pairs model's holds are read in its 20 and 30 days alone -- see PAIR_KEYS.
    //
    // From format 14 (#370) the listing names the categories of model there
    // are, finance and weather, each as a type is named -- see typesOf -- and
    // each model its own, `category`, which a model carries only where it is
    // given as text, as its type. A weather model's holds are read in its one
    // hold of 2 weeks alone -- see WEEK_KEYS. It carries no `average_days`:
    // how many scored weeks its scores average, and how many it has to have
    // before it is no longer New, is in its summary, not the listing, whose
    // `average_days` counts the daily models' days.
    //
    // From format 16 (#376) a refiner model's holds are read in its one hold of
    // 20 trading days alone -- see REFINER_KEYS -- and its live version carries
    // how it did on its validation days, `held_out`, where the listing gives it
    // as an object -- see heldOutOf -- for its attempts' days. The listing has
    // given every model's live version one since format 10, but no page draws
    // another's, so every other model reads as it did, without it.
    //
    // From format 17 (#376) the task of refiner moves names loss and auc_up
    // before acc_up, and a refiner model's scores and its hold's give them,
    // each read as any score is: its loss averaged over its newest scored
    // nights, and its AUC its newest night's, already pooled over them. Its
    // `held_out` gives a number for the loss of the version it replaced, read
    // as before, and its AUCs on its validation days, which no page draws, so
    // they are passed over -- see heldOutOf
    //
    // From format 19 (#384) a live version has the date it went live,
    // `went_live_on`, beside the day it was built from, `since`: the next
    // morning, or later where its run was late. Null in an older listing, and
    // where the trainer doesn't know the date.
    //
    function listing(report) {
        if (!isRecord(report) || !Array.isArray(report.models)) {
            return null;
        }

        const averageDays = averageDaysOf(report.average_days);
        const format = formatOf(report.format_version);
        const models = [];
        const seen = {};

        report.models.forEach(function (entry) {
            if (!isRecord(entry)) {
                return;
            }

            const name = textOf(entry.name);
            const task = textOf(entry.task);

            if (!name || !task || seen[name]) {
                return;
            }

            const months = task === HOME_VALUES;
            const live = isRecord(entry.live) ? entry.live : {};
            const attempts = isRecord(entry.attempts) ? entry.attempts : {};
            const holds = holdScoresOf(entry.holds, keysOf(task));
            const rates = ratesOf(entry.rates);
            const type = textOf(entry.type);
            const category = textOf(entry.category);
            const heldOut = task === REFINERS ? heldOutOf(live.held_out) : null;

            seen[name] = true;

            const model = {
                name: name,
                task: task,
                description: textOf(entry.description),
                started: dayOf(entry.started),
                retired: dayOf(entry.retired),
                scored_days: countOf(entry.scored_days),
                average_days: months ? MONTHS : averageDays,
                live: {
                    since: dayOf(live.since),
                    went_live_on: dayOf(live.went_live_on),
                    kind: LIVE_KINDS.indexOf(live.kind) >= 0 ? live.kind : null,
                    days: liveDaysOf(live.days),
                    fine_tune: fineTuneOf(live.fine_tune),
                },
                attempts: {
                    total: countOf(attempts.total),
                    went_live: countOf(attempts.went_live),
                },
                score: isRecord(entry.score) ? scoresOf(entry.score, '') : null,
                baseline: isRecord(entry.baseline) ? scoresOf(entry.baseline, '') : null,
                down: downOf(entry.down),
                behind: behindOf(entry.behind),
            };

            //
            // a weather model's number of weeks is its summary's, and the
            // pages take it from there (#370), so it carries none of the
            // listing's days
            //
            if (task === WEATHER_ALERTS) {
                delete model.average_days;
            }

            if (heldOut) {
                model.live.held_out = heldOut;
            }

            if (holds) {
                model.holds = holds;
            }

            if (rates) {
                model.rates = rates;
            }

            if (type) {
                model.type = type;
            }

            if (category) {
                model.category = category;
            }

            models.push(model);
        });

        const named = {};
        const tasks = [];

        (Array.isArray(report.tasks) ? report.tasks : []).forEach(function (entry) {
            const id = isRecord(entry) ? textOf(entry.id) : '';

            if (id && !named[id]) {
                const task = { id: id, name: textOf(entry.name) || id, description: textOf(entry.description) };
                const scores = taskScoresOf(entry.scores);

                if (scores) {
                    task.scores = scores;
                }

                named[id] = true;
                tasks.push(task);
            }
        });

        models.forEach(function (model) {
            if (!named[model.task]) {
                named[model.task] = true;
                tasks.push({ id: model.task, name: model.task, description: '' });
            }
        });

        return {
            tasks: tasks.filter(function (task) {
                return models.some(function (model) { return model.task === task.id; });
            }),
            models: models,
            format_version: format,
            average_days: averageDays,
            types: typesOf(report.types),
            categories: format >= CATEGORIES_FORMAT ? typesOf(report.categories) : [],
        };
    }

    //
    // a set of scores as a weather model's summary gives one (#370): its loss,
    // or where it gives none, its loss on its one hold, `loss_2w`, the same
    // number under the hold's name. Null where neither is a number, and for a
    // set that is not an object
    //
    function lossOf(set) {
        if (!isRecord(set)) {
            return null;
        }

        const loss = finiteOf(set.loss);

        return loss === null ? finiteOf(set.loss_2w) : loss;
    }

    //
    // one of the summary's averages as the pages draw it (#370): { loss }, or
    // null where it has no loss -- see lossOf
    //
    function averagedOf(set) {
        const loss = lossOf(set);

        return loss === null ? null : { loss: loss };
    }

    //
    // NOAA's outlook's average in a weather model's summary, from format 15
    // (#370): { loss, weeks, model_loss } -- NOAA's average loss over the newest
    // scored weeks it issued an outlook for, `loss`; how many weeks that is,
    // `weeks`, a whole number of at least 1, or null; and the model's average
    // over those same weeks, `model_loss`, the one to set beside NOAA's, as the
    // model's own average is over weeks NOAA may have none for. Null until
    // `loss` is a number: the pages show nothing of NOAA's before then, whatever
    // else the api gives
    //
    function noaaAveragedOf(set) {
        const loss = isRecord(set) ? finiteOf(set.loss) : null;

        if (loss === null) {
            return null;
        }

        return { loss: loss, weeks: wholeOf(set.weeks, 1), model_loss: finiteOf(set.model_loss) };
    }

    //
    // a weather model's summary, from format 14 (#370), as the api's json gives
    // it: none where it is not an object. Each of its fields is read as the
    // pages draw it, or null where it is missing or not the shape the api
    // documents:
    //
    //     status          'new' until the model has as many scored weeks as its
    //                     averages take in, then 'live': its text, trimmed
    //     average_days    how many scored weeks its averages take in, and how
    //                     many it has to have before it is no longer New: a
    //                     whole number of at least 1. Named in days, as every
    //                     model's is, though it counts weeks
    //     averages        `days`, how many scored weeks they take in so far, a
    //                     whole number of 0 or more, given as `days`, or as
    //                     `2w_days`, its one hold's; and each average, { loss }
    //                     -- see lossOf -- the model's with `alerts` too, the
    //                     alerts in an average week, across the 48 states: the
    //                     model's own, `model`; the baseline's, the better of
    //                     the two simple guesses each week, `baseline`; each
    //                     guess's, `usual` and `last_week`; and from format 15,
    //                     NOAA's outlook's, `noaa` -- see noaaAveragedOf. Each
    //                     is null where it has no loss
    //     trend           an entry for each scored week, oldest first: its
    //                     Monday, `day`, and the model's and the baseline's
    //                     averages over the weeks up to it, `loss` and
    //                     `baseline`, each a number or null. An entry that
    //                     names no day on the calendar is passed over, and a
    //                     day given twice keeps the later entry, as a report's
    //                     rows do -- see byDay
    //
    // It says nothing of how many weeks it ought to average or show: the api's
    // numbers are the pages', whatever they are.
    //
    // From format 16 a summary whose `picks` is a list is a refiner model's
    // (#376), and is read as one -- see refinerSummary. One with no list of
    // picks, a weather model's, reads as it did.
    //
    // From format 20 a chip equipment model's is told by its `task` (#393), as
    // its `picks` is a list too -- see chipSummary. So is a VIX model's, from
    // format 22 (#398), which has no `picks`, and would have read as a weather
    // model's -- see vixSummary
    //
    function summary(report) {
        if (!isRecord(report)) {
            return null;
        }

        const averages = isRecord(report.averages) ? report.averages : {};
        const trend = (Array.isArray(report.trend) ? report.trend : []).filter(isRecord);

        if (textOf(report.task) === CHIPS) {
            return chipSummary(report, averages, trend);
        }

        if (textOf(report.task) === VIX) {
            return vixSummary(report, averages, trend);
        }

        if (Array.isArray(report.picks)) {
            return refinerSummary(report, averages, trend);
        }

        const days = wholeOf(averages.days, 0);
        const model = averagedOf(averages.model);

        if (model) {
            model.alerts = finiteOf(averages.model.alerts);
        }

        return {
            status: nameOf(report.status),
            average_days: wholeOf(report.average_days, 1),
            averages: {
                days: days === null ? wholeOf(averages['2w_days'], 0) : days,
                model: model,
                baseline: averagedOf(averages.baseline),
                usual: averagedOf(averages.usual),
                last_week: averagedOf(averages.last_week),
                noaa: noaaAveragedOf(averages.noaa),
            },
            trend: byDay(trend, function (entry, day) {
                return { day: day, loss: lossOf(entry.score), baseline: lossOf(entry.baseline) };
            }, 'day'),
        };
    }

    //
    // a refiner model's summary, from format 16 (#376): one whose `picks` is a
    // list -- see summary -- its `averages` and its `trend`, each entry an
    // object, as summary hands them on. Its status and its average_days are
    // read as a weather model's are, and:
    //
    //     picks           the picks it calls, in the summary's order, each
    //                     { id, name } -- see summaryPicksOf
    //     averages        `days`, how many scored nights they take in so far, a
    //                     whole number of 0 or more, given as `days`, or as
    //                     `20d_days`, its one hold's; the model's scores and
    //                     the baseline's over those nights, `model` and
    //                     `baseline` -- see summaryAverageOf -- and none of a
    //                     weather model's guesses, nor NOAA's; and `picks`,
    //                     each pick's averages over every scored night, by its
    //                     id -- see pickAveragesOf
    //     trend           an entry for each scored night, oldest first: its
    //                     `day`, and the model's and the baseline's scores over
    //                     the nights up to it, `loss`, `auc_up` and `acc_up`,
    //                     and `baseline_loss`, `baseline_auc_up` and
    //                     `baseline_acc_up`, each a number or null -- see
    //                     summaryTrendOf -- its entries read as a weather
    //                     model's are -- see byDay. Format 16 gives each the
    //                     acc_up pair alone, so the rest are null
    //
    function refinerSummary(report, averages, trend) {
        const days = wholeOf(averages.days, 0);

        return {
            status: nameOf(report.status),
            average_days: wholeOf(report.average_days, 1),
            picks: summaryPicksOf(report.picks),
            averages: {
                days: days === null ? wholeOf(averages['20d_days'], 0) : days,
                model: summaryAverageOf(averages.model, REFINER_SCORES),
                baseline: summaryAverageOf(averages.baseline, REFINER_SCORES),
                usual: null,
                last_week: null,
                noaa: null,
                picks: pickAveragesOf(averages.picks),
            },
            trend: summaryTrendOf(trend, REFINER_SCORES),
        };
    }

    //
    // the picks a refiner model's summary names (#376), in its order, each
    // { id, name }: `VLO`, Valero, and `refiners5`, five refiners averaged --
    // the GNN's VLO alone. Each as text, trimmed. An entry with no id, or that
    // is not an object, is passed over, as is an id given twice, which keeps
    // its first; one with no name is named by its id
    //
    function summaryPicksOf(value) {
        const picks = [];
        const named = {};

        value.forEach(function (entry) {
            const id = isRecord(entry) ? textOf(entry.id) : '';

            if (id && !has(named, id)) {
                named[id] = true;
                picks.push({ id: id, name: textOf(entry.name) || id });
            }
        });

        return picks;
    }

    //
    // a set of scores in a refiner model's summary (#376), or a chip equipment
    // model's (#393), the model's or the baseline's: each of `names`, a number
    // or null, and each null for a set that is not an object. Any other score
    // the set gives is passed over, as format 16's acc_up alone was read.
    //
    // A refiner model's are { loss, auc_up, acc_up } -- see REFINER_SCORES.
    // acc_up is the share of its calls that were right, or for the baseline,
    // the share of its picks that went up, always calling up's score. From
    // format 17, loss is its log loss over its picks, and auc_up how well its
    // chances ranked the picks that went up above those that went down, the
    // baseline's of each its copy's that reads no floods.
    //
    // A chip equipment model's are { call_gain, call_wins } -- see CHIP_SCORES
    // -- on one hold, read off the names ending `end`, `_3d`, `_5d` or `_20d`,
    // or with no ending for its call options', whose set is of one hold (#395)
    //
    function summaryScoresOf(set, names, end = '') {
        const scores = {};

        names.forEach(function (name) {
            scores[name] = isRecord(set) ? finiteOf(set[name + end]) : null;
        });

        return scores;
    }

    //
    // one of the averages in a refiner model's summary (#376), or a chip
    // equipment model's (#393), the model's or the baseline's: its scores -- see
    // summaryScoresOf -- or null where none of them is a number, as before its
    // first scored night, and for a set that is not an object
    //
    function summaryAverageOf(set, names, end) {
        const scores = summaryScoresOf(set, names, end);
        const scored = names.some(function (name) {
            return scores[name] !== null;
        });

        return scored ? scores : null;
    }

    //
    // the trend in a refiner model's summary (#376), or a chip equipment
    // model's (#393): an entry for each scored night, oldest first -- see byDay
    // -- its `day`, each of `names` for the model, and each for the baseline,
    // as `baseline_<score>`, each a number or null
    //
    function summaryTrendOf(trend, names) {
        return byDay(trend, function (entry, day) {
            const score = summaryScoresOf(entry.score, names);
            const baseline = summaryScoresOf(entry.baseline, names);
            const point = { day: day };

            names.forEach(function (name) {
                point[name] = score[name];
            });

            names.forEach(function (name) {
                point['baseline_' + name] = baseline[name];
            });

            return point;
        }, 'day');
    }

    //
    // each pick's averages in a refiner model's summary (#376), over every
    // scored night, keyed by its id: its `name`, the text or null; how many
    // nights have a result, `nights`, how many of them the floods pushed the
    // call toward up, `leaned_up_nights`, and how many they did not,
    // `other_nights`, and how many separate 20-day windows the nights make,
    // `windows`, each a whole number of 0 or more, or null; and the share of
    // the nights it was called right, `right`, the share it went up,
    // `always_up`, always calling up's score, and the share it went up on the
    // nights the floods pushed toward up and on the others, `rose_leaned_up`
    // and `rose_other`, each a number or null. An entry that is not an object
    // is passed over, and averages that are not an object give none
    //
    function pickAveragesOf(value) {
        const picks = {};

        if (!isRecord(value)) {
            return picks;
        }

        Object.keys(value).forEach(function (id) {
            const pick = value[id];

            if (isRecord(pick)) {
                picks[id] = {
                    name: nameOf(pick.name),
                    nights: wholeOf(pick.nights, 0),
                    right: finiteOf(pick.right),
                    always_up: finiteOf(pick.always_up),
                    leaned_up_nights: wholeOf(pick.leaned_up_nights, 0),
                    rose_leaned_up: finiteOf(pick.rose_leaned_up),
                    other_nights: wholeOf(pick.other_nights, 0),
                    rose_other: finiteOf(pick.rose_other),
                    windows: wholeOf(pick.windows, 0),
                };
            }
        });

        return picks;
    }

    //
    // a chip equipment model's summary, from format 20 (#393) -- see summary --
    // its `averages` and its `trend` as summary hands them on. Its status and
    // its average_days are read as a weather model's are, and:
    //
    //     picks           the four stocks it calls, in the summary's order, each
    //                     { id, name } -- see summaryPicksOf
    //     averages        `days`, how many scored nights they take in so far, a
    //                     whole number of 0 or more, or null; and `holds`, what
    //                     they are on each hold, by its key -- see chipKeysIn
    //                     and chipHoldOf
    //     check           how a test of it on past years did, before it started,
    //                     or null where the summary has none -- see checkOf
    //     trend           an entry for each scored night, oldest first: its
    //                     `day`, and the model's and the baseline's scores from
    //                     the first scored night to it, plain and for each hold
    //                     in `averages`, `call_gain`, `call_gain_3d`,
    //                     `baseline_call_gain_5d` and so on, each a number or
    //                     null -- see summaryTrendOf. The `_5d` and the `_20d`
    //                     ones are null on a night with no result on that hold
    //                     yet, as the newest are
    //
    function chipSummary(report, averages, trend) {
        const names = CHIP_SCORES.slice();
        const holds = {};

        chipKeysIn(averages.holds).forEach(function (key) {
            holds[key] = chipHoldOf(averages, key);

            CHIP_SCORES.forEach(function (score) {
                names.push(score + '_' + key);
            });
        });

        return {
            status: nameOf(report.status),
            average_days: wholeOf(report.average_days, 1),
            picks: summaryPicksOf(Array.isArray(report.picks) ? report.picks : []),
            averages: { days: wholeOf(averages.days, 0), holds: holds },
            check: checkOf(report.check),
            trend: summaryTrendOf(trend, names),
        };
    }

    //
    // the keys of the holds a chip equipment model's summary has (#395), by the
    // `holds` of its averages or of its test on past years: `3d` and `5d`
    // whatever it gives, and `20d` only where it gives one, so a summary before
    // format 21, which gives none, reads as it did
    //
    function chipKeysIn(holds) {
        return CHIP_KEYS.filter(function (key) {
            return key !== '20d' || (isRecord(holds) && isRecord(holds[key]));
        });
    }

    //
    // a chip equipment model's averages on the hold `key` names (#393): how many
    // nights have a result on it, `days`, how many of those had a buy call,
    // `call_nights`, and how many separate trades those calls make, `trades`,
    // each a whole number of 0 or more, or null; the model's scores on it and
    // the baseline's, buying every night, `score` and `baseline` -- see
    // summaryAverageOf -- so `score` is null until a buy call has a result on
    // it; and each stock's averages on it, `picks` -- see stockAveragesOf. Those
    // are the shares', and `options` is what a call option on each of the four
    // made over the same days (#395) -- see callOptionAveragesOf
    //
    function chipHoldOf(averages, key) {
        const given = isRecord(averages.holds) ? averages.holds[key] : null;
        const hold = isRecord(given) ? given : {};

        return {
            days: wholeOf(hold.days, 0),
            call_nights: wholeOf(hold.call_nights, 0),
            trades: wholeOf(hold.trades, 0),
            score: summaryAverageOf(averages.model, CHIP_SCORES, '_' + key),
            baseline: summaryAverageOf(averages.baseline, CHIP_SCORES, '_' + key),
            picks: stockAveragesOf(hold.picks),
            options: callOptionAveragesOf(hold.options),
        };
    }

    //
    // what a call option on each of the four stocks made on a hold, in place of
    // its shares, in a chip equipment model's summary, from format 21 (#395).
    // Each part is read as the hold's own is: how many nights have a result for
    // the call options, `days`, how many of those had a buy call,
    // `call_nights`, the four averaged on the buy calls and on every night,
    // `score` and `baseline`, and each stock's averages, `picks`. A gain is a
    // share of what the call option cost, so -1 is all of it lost. Null for a
    // hold the summary gives none for, as it does the 3 and 5-day ones, and
    // every hold before format 21
    //
    function callOptionAveragesOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        return {
            days: wholeOf(value.days, 0),
            call_nights: wholeOf(value.call_nights, 0),
            score: summaryAverageOf(value.score, CHIP_SCORES),
            baseline: summaryAverageOf(value.baseline, CHIP_SCORES),
            picks: stockAveragesOf(value.picks),
        };
    }

    //
    // each stock's averages on one hold in a chip equipment model's summary
    // (#393), its shares' or its call option's (#395), keyed by its id: its
    // `name`, the text or null, and its average gain on the nights with a buy
    // call, `call_gain`, and on every night, `gain`, each a share or null. An
    // entry that is not an object is passed over, and averages that are not an
    // object give none
    //
    function stockAveragesOf(value) {
        const stocks = {};

        Object.keys(isRecord(value) ? value : {}).forEach(function (id) {
            const stock = value[id];

            if (isRecord(stock)) {
                stocks[id] = {
                    name: nameOf(stock.name),
                    call_gain: finiteOf(stock.call_gain),
                    gain: finiteOf(stock.gain),
                };
            }
        });

        return stocks;
    }

    //
    // how a test of a chip equipment model on past years did, before the model
    // started (#393): the `first` and the `last` day of the test, each a day on
    // the calendar or null; how many copies of it had their dates mixed up,
    // `copies`, a whole number of 0 or more, or null; and how it did on each
    // hold, `holds`, by its key -- see chipKeysIn and checkHoldOf. None for a
    // summary that gives none
    //
    function checkOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        const holds = {};

        chipKeysIn(value.holds).forEach(function (key) {
            holds[key] = checkHoldOf(isRecord(value.holds) ? value.holds[key] : null);
        });

        return {
            first: calendarDayOf(value.first),
            last: calendarDayOf(value.last),
            copies: wholeOf(value.copies, 0),
            holds: holds,
        };
    }

    //
    // how that test did on one hold (#393): its separate trades, `trades`, a
    // whole number of 0 or more, their average gain after costs, `gain`, and the
    // share of them that made money, `wins`; the same three of buying every
    // morning, `baseline_trades`, `baseline_gain` and `baseline_wins`; the share
    // of its copies that made as much, `copies_as_good`; and each year's,
    // `years` -- see yearsOf. Each is null where the summary gives no such
    // number, and the hold itself where it gives nothing of it
    //
    function checkHoldOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        return {
            trades: wholeOf(value.trades, 0),
            gain: finiteOf(value.gain),
            wins: finiteOf(value.wins),
            baseline_trades: wholeOf(value.baseline_trades, 0),
            baseline_gain: finiteOf(value.baseline_gain),
            baseline_wins: finiteOf(value.baseline_wins),
            copies_as_good: finiteOf(value.copies_as_good),
            years: yearsOf(value.years),
        };
    }

    //
    // each year of that test (#393), oldest first, whatever order the summary has
    // them in: the `year`, its separate trades, `trades`, their average gain,
    // `gain`, and the share of them that made money, `wins`, and buying every
    // morning's average gain that year, `baseline_gain`. A year with no trades
    // has 0 of them, and no gain or share, so null. An entry that names no year
    // is passed over, and a year given twice keeps the later entry, as a day
    // does -- see byDay
    //
    function yearsOf(value) {
        const years = {};

        (Array.isArray(value) ? value : []).forEach(function (entry) {
            const year = isRecord(entry) ? wholeOf(entry.year, 1) : null;

            if (year !== null) {
                years[year] = {
                    year: year,
                    trades: wholeOf(entry.trades, 0),
                    gain: finiteOf(entry.gain),
                    wins: finiteOf(entry.wins),
                    baseline_gain: finiteOf(entry.baseline_gain),
                };
            }
        });

        return Object.keys(years)
            .map(function (year) { return years[year]; })
            .sort(function (a, b) { return a.year - b.year; });
    }

    //
    // a VIX model's summary, from format 22 (#398) -- see summary -- its
    // `averages` and its `trend` as summary hands them on. Its status and its
    // average_days are read as a weather model's are, the last null, as the
    // listing's says when it is no longer New, and:
    //
    //     averages        `days`, how many nights have a 5-day result, a whole
    //                     number of 0 or more, or null; and `holds`, what they
    //                     are on each hold, by its key -- see vixHoldOf
    //     check           how a test of it on past years did, before it started,
    //                     or null where the summary has none -- see vixCheckOf
    //     trend           an entry for each of its newest nights with a 5-day
    //                     result, oldest first: its `day`, and the model's and
    //                     the baseline's share right from the first scored night
    //                     to it, plain and for each hold, `acc_up`, `acc_up_5d`,
    //                     `baseline_acc_up_20d` and so on, each a number or null
    //                     -- see summaryTrendOf. The `_20d` ones are null on a
    //                     night with no 20-day result yet, as the newest are,
    //                     and every one is until a call has a result
    //
    function vixSummary(report, averages, trend) {
        const names = VIX_SCORES.slice();
        const holds = {};

        VIX_KEYS.forEach(function (key) {
            holds[key] = vixHoldOf(averages, key);

            VIX_SCORES.forEach(function (score) {
                names.push(score + '_' + key);
            });
        });

        return {
            status: nameOf(report.status),
            average_days: wholeOf(report.average_days, 1),
            averages: { days: wholeOf(averages.days, 0), holds: holds },
            check: vixCheckOf(report.check),
            trend: summaryTrendOf(trend, names),
        };
    }

    //
    // a VIX model's averages on the hold `key` names (#398): how many nights
    // have a result on it, `days`, with a call or without one, and how many of
    // those had a call, `call_nights`, each a whole number of 0 or more, or
    // null; and the share of its calls that were right and the baseline's on the
    // same nights, `score` and `baseline` -- see summaryAverageOf -- each null
    // until a call has a result on it.
    //
    // From format 23, a model that gives an expected move also has how far it was
    // off on average, in VIX points, `size_miss`, and how far the usual move was
    // off on the same nights, `usual_size_miss` (#403), each null where it is
    // not a number of 0 or more -- see pointsOf. A summary written before format
    // 23 has neither, and reads as it did
    //
    function vixHoldOf(averages, key) {
        const given = isRecord(averages.holds) ? averages.holds[key] : null;
        const hold = isRecord(given) ? given : {};

        const read = {
            days: wholeOf(hold.days, 0),
            call_nights: wholeOf(hold.call_nights, 0),
            score: summaryAverageOf(averages.model, VIX_SCORES, '_' + key),
            baseline: summaryAverageOf(averages.baseline, VIX_SCORES, '_' + key),
        };

        ['size_miss', 'usual_size_miss'].forEach(function (field) {
            if (has(hold, field)) {
                read[field] = pointsOf(hold[field]);
            }
        });

        return read;
    }

    //
    // how a test of a VIX model on past years did, before the model started
    // (#398): the `first` and the `last` day of the test, each a day on the
    // calendar or null, and how it did on each hold, `holds`, by its key -- see
    // vixPastOf. None for a summary that gives none
    //
    function vixCheckOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        const holds = {};

        VIX_KEYS.forEach(function (key) {
            holds[key] = vixPastOf(isRecord(value.holds) ? value.holds[key] : null);
        });

        return { first: calendarDayOf(value.first), last: calendarDayOf(value.last), holds: holds };
    }

    //
    // how that test did on one hold (#398): over its nights with a call -- see
    // vixNightsOf -- in how many years it was ahead of the baseline,
    // `years_ahead`, and behind it, `years_behind`, each a whole number of 0 or
    // more, or null; each year's, `years` -- see vixYearsOf -- and the same as
    // over all of its nights, but on the nights every VIX model made a call,
    // `shared`, or null where the summary gives none. The hold itself is null
    // where the summary gives nothing of it
    //
    function vixPastOf(value) {
        if (!isRecord(value)) {
            return null;
        }

        const past = vixNightsOf(value);

        past.years_ahead = wholeOf(value.years_ahead, 0);
        past.years_behind = wholeOf(value.years_behind, 0);
        past.years = vixYearsOf(value.years);
        past.shared = isRecord(value.shared) ? vixNightsOf(value.shared) : null;

        return past;
    }

    //
    // how that test did over some of its nights (#398): how many there were with
    // a call, `nights`, a whole number of 0 or more, or null, the share of them
    // called right, `acc_up`, and the baseline's on the same nights,
    // `baseline_acc_up`, each a number or null
    //
    function vixNightsOf(value) {
        return {
            nights: wholeOf(value.nights, 0),
            acc_up: finiteOf(value.acc_up),
            baseline_acc_up: finiteOf(value.baseline_acc_up),
        };
    }

    //
    // each year of that test (#398), oldest first, whatever order the summary
    // has them in: the `year`, and how it did over its nights -- see
    // vixNightsOf. An entry that names no year is passed over, and a year given
    // twice keeps the later entry, as a chip equipment model's does -- see
    // yearsOf
    //
    function vixYearsOf(value) {
        const years = {};

        (Array.isArray(value) ? value : []).forEach(function (entry) {
            const year = isRecord(entry) ? wholeOf(entry.year, 1) : null;

            if (year !== null) {
                years[year] = vixNightsOf(entry);
                years[year].year = year;
            }
        });

        return Object.keys(years)
            .map(function (year) { return years[year]; })
            .sort(function (a, b) { return a.year - b.year; });
    }

    //
    // the history: every nightly attempt, and whether it went live. A night is a
    // weekly retrain, or a monthly one, only where it says so -- see kindOf --
    // and went live only where it says so -- in either spelling, since a trainer
    // writing its csv from python writes True.
    //
    // From 2026-10-15 on, a night also says when it started, kept as the text it
    // is, and how long it took in seconds: training, and the whole attempt. An
    // older night's cells are empty, and a history written before the columns has
    // none: either way, each is null
    //
    // From the trainer's format 6 (#315), a night says whether its attempt
    // trained again with its held-out days -- see flagOf -- and how long that
    // second pass trained (#318) -- see secondsOf.
    //
    // Each night also says which days it was tested on, `held_out_days`, and how
    // many earlier days it studied or used to decide when to stop, `training_days`
    // (#318). Once the trainer lists them, it says which days it studied, used to
    // decide when to stop, skipped, had no results for yet, and left unpicked --
    // `studied_days`, `stopping_days`, `skipped_days`, `pending_days` and
    // `unpicked_days` -- each none until then. From the trainer's format 8 a night
    // whose new version was fine-tuned lists the days the fine-tuning trained on,
    // `trained_again_days` (#334): its test days and 3 older days it trained on,
    // even where the fine-tuned version did not go live. From them, and from when
    // it started, each night is named for the morning its test ran, `tested` --
    // see testedOn -- and a nightly update says the morning the version it started
    // from took over, `from`: the newest earlier night that went live. A weekly
    // retrain starts from scratch, and has none. And whether that version went
    // live fine-tuned, `from_tuned` (#336): the trainer starts an update from the
    // version as it was tested, so from its weights before the fine-tune -- false
    // where it went live as it was tested, and where there is no `from`.
    //
    // Every night says the morning the version in charge took over, `charge`
    // (#334): the same newest earlier night that went live, the version the
    // night's new one was tested against, for a weekly retrain as for a nightly
    // update -- or none, where no night before it went live, as on a model's first
    // night.
    //
    // A night names its new version, `version` -- the history's `attempt`, the
    // name the track record gives the version that predicted each day -- and
    // from format 11 on says why it went live or was kept back, `reason` -- see
    // NIGHT_REASONS. From format 12 (#350) a rates model's night says whether
    // its new version reads the rates, `rates`, as trained_again says yes or no,
    // and gives that version's scores with the rates hidden, `no_rates`, on the
    // same test days: empty where it does not read them. A home-values model's
    // night is a monthly retrain, which starts from scratch as a weekly retrain
    // does, so it has no `from`. It names the month its new version predicts
    // from, `month`, and its months as a daily model's night names its days --
    // `held_out_months`, `training_months`, `studied_months` and
    // `stopping_months` -- how many ZIP codes each hold scored, `zips`,
    // `zips_3m` and `zips_12m`, the 1-month hold's counted once for each test
    // month, and the two simple guesses' scores beside the
    // baseline's, `no_change` and `carried`. Each is there only where the
    // history has its column, so one written before it reads as it did.
    //
    // From format 13 (#365) a pairs model's night is a weekly retrain, or
    // tables-pairs', a formula's, a go-live check: a formula never changes, so
    // a check, like a weekly retrain, starts from no version before it, and has
    // no `from`. Its `held_out_days` are the nights its 20-day hold was tested
    // on, and `held_out_days_30d` its 30-day hold's, and each of its scores is
    // the 20-day hold's, and again, ending `_30d`, the 30-day hold's -- see HOLDS.
    //
    // From format 14 (#370) a weather model's night is a Monday night's weekly
    // retrain, which names the newest finished week it learned from, `week`,
    // the Monday 7 days before it -- not the week its new version predicts,
    // which is 14 days after that, the Monday after the night, as the track
    // record and the picks name a week. It names the weeks it was tested on,
    // `held_out`, each its Monday, from its `held_out_weeks`; how many weeks it
    // trained on, `training_weeks`; and its two simple guesses' scores beside
    // the baseline's, `usual` and `last_week` -- see WEEK_GUESSES. It gives no
    // `live_loss`, so the version in charge's scores are null, as any column a
    // history does not have. A night still goes by its `day`.
    //
    // From format 16 (#376) a refiner model's night is the first night of a
    // month, a monthly attempt, built from scratch, so it has no `from`, and it
    // goes live at once, whatever its scores, its reason `monthly_refit`. Its
    // baseline's scores are those of its copy that reads no floods, on the same
    // validation days. Its history counts the days rather than listing them:
    // how many it fit on, `fitting_days`, and was validated on,
    // `stopping_days`, read as `fitting_count` and `stopping_count`, each a
    // whole number of 0 or more, or null -- only where the history has a
    // `fitting_days` column, so every other history reads as it did. Its
    // `stopping_days` lists none.
    //
    // From format 17 (#376) a refiner model's night gives its up/down AUC on
    // its validation days beside its copy's, `attempt_auc_up` and
    // `baseline_auc_up`, and the loss there of the live version it would
    // replace, `live_loss`, each read as any score is, into `attempt`,
    // `baseline` and `live`. Each is empty on a night that has none, as a
    // first version replaces none, so null
    //
    function history(csv) {
        const rows = byDay(rowsOf(csv), function (row, day) {
            const started = textOf(row.started) || null;
            const night = {
                day: day,
                kind: kindOf(row.kind),
                went_live: /^(true|1)$/i.test(String(row.went_live)),
                trained_again: flagOf(row.trained_again),
                started: started,
                tested: testedOn(started, day),
                held_out_days: daysIn(row.held_out_days),
                training_days: wholeCellOf(row.training_days),
                studied_days: daysIn(row.studied_days),
                stopping_days: daysIn(row.stopping_days),
                skipped_days: daysIn(row.skipped_days),
                pending_days: daysIn(row.pending_days),
                unpicked_days: daysIn(row.unpicked_days),
                trained_again_days: daysIn(row.trained_again_days),
                training_seconds: numberOf(row.training_seconds),
                total_seconds: numberOf(row.total_seconds),
                trained_again_seconds: secondsOf(row.trained_again_seconds),
                attempt: scoresOf(row, 'attempt_'),
                live: scoresOf(row, 'live_'),
                baseline: scoresOf(row, 'baseline_'),
            };

            if (has(row, 'attempt')) {
                night.version = nameOf(row.attempt);
            }

            withColumns(night, row, {
                reason: reasonOf,
                rates: flagOf,
                month: dayOf,
                held_out_months: daysIn,
                training_months: wholeCellOf,
                studied_months: daysIn,
                stopping_months: daysIn,
                zips: countCellOf,
                zips_3m: countCellOf,
                zips_12m: countCellOf,
                held_out_days_30d: daysIn,
                week: dayOf,
                training_weeks: wholeCellOf,
            });

            if (has(row, 'held_out_weeks')) {
                night.held_out = daysIn(row.held_out_weeks);
            }

            if (has(row, 'fitting_days')) {
                night.fitting_count = countCellOf(row.fitting_days);
                night.stopping_count = countCellOf(row.stopping_days);
            }

            withScores(night, row, ['no_rates'].concat(GUESSES));

            return withScores(night, row, WEEK_GUESSES, 'baseline_');
        }, 'day');
        let tookOver = null;
        let tunedOver = false;

        rows.forEach(function (row) {
            row.from = row.kind === 'nightly' ? tookOver : null;
            row.from_tuned = row.from !== null && tunedOver;
            row.charge = tookOver;

            if (row.went_live) {
                tookOver = row.tested;
                tunedOver = row.trained_again === true;
            }
        });

        return rows;
    }

    //
    // what a night's attempt was: a weekly retrain, or from format 12 a
    // home-values model's monthly retrain (#350), as from format 16 a refiner
    // model's monthly attempt is (#376), or from format 13 a formula's go-live
    // check (#365), only where it says so, in capitals or not, and a nightly
    // update otherwise
    //
    const NIGHT_KINDS = ['weekly', 'monthly', 'check'];

    function kindOf(value) {
        const kind = String(value).toLowerCase();

        return NIGHT_KINDS.indexOf(kind) >= 0 ? kind : 'nightly';
    }

    //
    // why a night's new version went live or was kept back, from format 11 on:
    // one of NIGHT_REASONS, or null for an empty cell and one this does not know
    //
    function reasonOf(value) {
        const reason = textOf(value);

        return NIGHT_REASONS.indexOf(reason) >= 0 ? reason : null;
    }

    //
    // an instant as the history writes one: a date and a time, with its offset
    //
    const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

    //
    // the morning a night's test ran (#318): the day it started in New York, where
    // the trading days are kept, 'YYYY-MM-DD' -- a market day's test runs early
    // the next morning. A night from before the trainer kept times, or whose start
    // is not an instant with its offset, is named for the day after its own, when
    // the trainer runs
    //
    function testedOn(started, day) {
        const at = started && INSTANT.test(started) ? new Date(started) : null;

        if (!at || !isFinite(at.getTime())) {
            const next = new Date(day + 'T12:00:00Z');

            next.setUTCDate(next.getUTCDate() + 1);

            return next.toISOString().slice(0, 10);
        }

        const parts = {};

        new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/New_York' })
            .formatToParts(at)
            .forEach(function (part) {
                parts[part.type] = part.value;
            });

        return parts.year + '-' + parts.month + '-' + parts.day;
    }

    //
    // the days a cell lists (#318), as `held_out_days` lists a night's test days:
    // each a day, a space between them, oldest first. Anything that is not a day
    // is passed over, and an empty cell lists none. A home-values model's months
    // are listed alike, each as its first day (#350)
    //
    function daysIn(value) {
        return textOf(value).split(/\s+/)
            .map(dayOf)
            .filter(function (day) { return day !== null; })
            .sort();
    }

    //
    // how long a night's second pass trained, from the trainer's format 6 (#318):
    // a number of seconds, 0 or more, or null where there was none -- a version
    // kept back, a night with no time left to start one, and every night before
    // format 6 -- or the cell is anything else
    //
    function secondsOf(value) {
        const parsed = numberOf(value);

        return parsed !== null && parsed >= 0 ? parsed : null;
    }

    //
    // a cell that says yes or no, as went_live does: true or false, in either
    // spelling, or null for an empty cell and anything else.
    //
    // A night's `trained_again`, from the trainer's format 6 (#315), says
    // whether its attempt trained again with its held-out days: true where it
    // passed and trained again, false where it was kept back or did not. A night
    // before format 6 has an empty cell, and a history written before the
    // column has none: either way it is null, a night the live version's loss
    // judged too. A rates model's `rates`, from format 12 (#350), says whether
    // the night's new version reads the rates. From format 16 a refiner model's
    // track record and calls say with it whether each pick went up, and was
    // called right, and its track record whether the floods pushed the call
    // toward up (#376)
    //
    function flagOf(value) {
        const text = textOf(value);

        if (/^(true|1)$/i.test(text)) {
            return true;
        }

        return /^(false|0)$/i.test(text) ? false : null;
    }

    //
    // whether a column's name ends as a hold's do, '_5d' or '_combined'
    //
    function endsWith(name, end) {
        return name.slice(-end.length) === end;
    }

    //
    // the endings of the holds a track record has columns for (#279): none for
    // one before format 3, nor for a stock model's before format 5 (#300). Every
    // row of one report carries the same scores, its header's
    //
    function holdsIn(rows) {
        const names = rows.length ? Object.keys(rows[0].score) : [];

        return HOLD_ENDS.filter(function (end) {
            return names.some(function (name) { return endsWith(name, end); });
        });
    }

    //
    // whether a day has a hold's result in yet: a number in any of its columns.
    //
    // A chip equipment model's own scores are empty on a night with no buy call
    // (#393), so its night has one where the baseline's gain has, which is what
    // the four made after that night, with a buy call or without one. No other
    // record has that column
    //
    function hasHold(row, end) {
        if (has(row.baseline, 'call_gain' + end)) {
            return row.baseline['call_gain' + end] !== null;
        }

        return Object.keys(row.score).some(function (name) {
            return endsWith(name, end) && row.score[name] !== null;
        });
    }

    //
    // each of a hold's columns in `average`, averaged over `days`, the hold's own
    // latest scored days, in place of averageOf's over the record's latest rows
    // (#300), and its count in `counts` with it (#363). Where none has the hold
    // yet, each is null, over no days
    //
    function averageHold(days, field, end, average, counts = {}) {
        Object.keys(average).forEach(function (name) {
            if (endsWith(name, end)) {
                averageScore(days, field, name, average, counts);
            }
        });
    }

    //
    // what a pairs model's track record says of each night beside its scores,
    // from format 13 (#365), each column by its reader: how many pairs each
    // hold graded, a count, and the average gain of all of them, a share,
    // 0.031 for +3.1% -- the plain columns the 20-day hold's, as its scores'
    // are. The newest nights' `_30d` cells are empty, so null
    //
    const PAIR_COUNTS = {
        pairs: countCellOf,
        pairs_20d: countCellOf,
        pairs_30d: countCellOf,
        all_gain: numberOf,
        all_gain_20d: numberOf,
        all_gain_30d: numberOf,
    };

    //
    // the picks a csv has columns for: one for each column whose name ends
    // `end`, named by what comes before it, in the header's order. A refiner
    // model's track record has them from format 16 (#376), `end` being CHANCE:
    // `VLO`, then `refiners5`. A column ending `_chance_none` is a pick's
    // copy's chance, not a pick. A chip equipment model's calls have them from
    // format 21 (#395), `end` being STRIKE: `AMAT`, `KLAC`, `LRCX`, then `TER`.
    // None for every other csv, which has no such column, as for one with no
    // rows
    //
    function pickIdsIn(rows, end) {
        return (rows.length ? Object.keys(rows[0]) : [])
            .filter(function (name) { return name.length > end.length && endsWith(name, end); })
            .map(function (name) { return name.slice(0, -end.length); });
    }

    //
    // a night's call on each of `picks` in a refiner model's track record
    // (#376), keyed by its id: the model's chance the pick goes up, `chance`,
    // its copy's that reads no floods, `chance_none`, and the pick's return,
    // bought at the 9:40 AM ask and sold at the 3:40 PM bid, `return`, each a
    // number or null; and whether it went up, `went_up`, was called right,
    // `right`, and the floods pushed the call toward up, `leaned_up`, each true
    // or false, or null -- see flagOf. A pick whose chance cell is empty is
    // left out, as the GNN's five refiners are on every night: it calls Valero
    // alone
    //
    function byPickOf(row, picks) {
        const read = {};

        picks.forEach(function (pick) {
            if (row[pick + CHANCE] === '') {
                return;
            }

            read[pick] = {
                chance: numberOf(row[pick + CHANCE]),
                chance_none: numberOf(row[pick + '_chance_none']),
                return: numberOf(row[pick + '_return']),
                went_up: flagOf(row[pick + '_went_up']),
                right: flagOf(row[pick + '_right']),
                leaned_up: flagOf(row[pick + '_leaned_up']),
            };
        });

        return read;
    }

    //
    // a refiner model's up/down AUC on a night of its track record, from format
    // 17 (#376), the model's and the baseline's. A night has too few picks for
    // one, so the row's already pools the picks of that night and the scored
    // nights before it that an average takes in, `recent`. Its average is the
    // row's own, then, never averaged again -- averaging 20 rows that each pool
    // 20 nights would count every night 20 times -- and takes in each of those
    // nights, or none where the row has no AUC: it has none until the nights it
    // pools have a pick that went up and one that went down. A record before
    // format 17 has no AUC, so each is null, of no nights, as averaging gave it
    //
    function pooledAuc(row, recent) {
        [['score', 'average'], ['baseline', 'baseline_average']].forEach(function (sets) {
            const auc = row[sets[0]].auc_up;

            row[sets[1]].auc_up = auc;
            row[sets[1] + '_counts'].auc_up = auc === null ? 0 : recent.length;
        });
    }

    //
    // whether a track record is a chip equipment model's, from format 20 (#393):
    // its header names a `baseline_call_gain`, which no other record's does
    //
    function ofBuyCalls(rows) {
        return rows.length > 0 && has(rows[0], 'baseline_call_gain');
    }

    //
    // what a chip equipment model says on a night, in its track record and its
    // calls (#393): `buy`, in capitals or not, or null where there is no buy
    // call, whose cell is empty, and for anything else
    //
    function buyCallOf(value) {
        return textOf(value).toLowerCase() === 'buy' ? 'buy' : null;
    }

    //
    // whether a track record is a VIX model's, from format 22 (#398): its header
    // names a `call_5d`, which no other record's does
    //
    function ofVixCalls(rows) {
        return rows.length > 0 && has(rows[0], 'call_5d');
    }

    //
    // the track record: every scored day, with the averages ending at it, the
    // model's and the baseline's, over `averageDays` days -- the listing's
    // `average_days` (#293). A hold's columns are averaged over its own latest
    // `averageDays` scored days up to the day, as the trainer averages them
    // (#300).
    //
    // Beside each day's averages are how many days each one takes in (#363), by
    // the same names, `average_counts` and `baseline_average_counts`: fewer than
    // `averageDays` in a record's first days, a hold's first results, and where a
    // score was added later. A day had one count for them all, and one for each
    // hold, which said 16 days of an average of one.
    //
    // From format 2 on, the day whose score set off a check that took the live
    // version down says which check, as the listing's `down` does (#263), and from
    // format 3 the hold whose scores set it off, for a model that has holds. Every
    // other day's cells are empty, and a track record written before the columns
    // has none: either way, each is null.
    //
    // A day names the version that predicted it, `version`, where the track
    // record has the column (#350). From format 12 a home-values model's has a
    // row per month -- see byMonth -- each keyed by its month, its `day` and its
    // `month` alike, with how many ZIP codes each hold scored, `zips`, `zips_3m`
    // and `zips_12m`, and the two simple guesses' scores beside the baseline's,
    // `no_change` and `carried`, each averaged as the baseline's are, as
    // `no_change_average` and `carried_average`. Its averages take in its latest
    // MONTHS rows, and each hold's its latest MONTHS scored months, whatever
    // `averageDays` says.
    //
    // From format 13 a pairs model's row is a night's (#365), its plain scores
    // the 20-day hold's, with how many pairs each hold graded, `pairs`,
    // `pairs_20d` and `pairs_30d`, and what all of them made, `all_gain`,
    // `all_gain_20d` and `all_gain_30d` -- see PAIR_COUNTS. Each is there only
    // where the record has its column, and the gains only in a record that
    // counts pairs: a stock model's has an `all_gain` too, which the pages do
    // not read.
    //
    // From format 14 a weather model's has a row per scored week (#370) -- see
    // byWeek -- each keyed by the Monday the week starts, its `day` and its
    // `week` alike, with that week's alerts across the 48 states, `alerts`, a
    // count, and the version that made the prediction, as any record's. Beside
    // the baseline's scores, the better guess's, are its two simple guesses',
    // `usual` and `last_week` -- see WEEK_GUESSES -- and NOAA's outlook's,
    // `noaa`, { loss }, its loss null for a week NOAA issued no outlook for,
    // where the record has the column, and null on every week where it has not
    // -- see NOAA. Each is averaged as the baseline's are, as `usual_average`,
    // `last_week_average` and `noaa_average`, over `averageDays` rows, as any
    // record's, though no page draws them: NOAA's over the weeks among them
    // with an outlook alone, as any score's are over the rows that have it. Its
    // record has no holds' columns.
    //
    // From format 16 a refiner model's has a row per night (#376), written once
    // its 20 trading days are over, by the run on its sell day: its acc_up, the
    // share of its picks called right, and the baseline's, the share that went
    // up, each averaged over `averageDays` rows as any record's are, and the
    // version that made the call. Beside them, how many picks have a result,
    // `pick_count`, a whole number of 0 or more, or null, and each pick's call
    // and how it did, `by_pick` -- see byPickOf -- each only where the record
    // has a column ending `_chance` -- see pickIdsIn -- so every other record
    // reads as it did. Its record has no holds' columns.
    //
    // From format 17 a refiner model's row gives its loss and its up/down AUC
    // too, and the baseline's, its no-floods copy's, each read as any score is.
    // Its loss is averaged as its acc_up is, but its AUC already pools the
    // nights an average takes in, so its average is the row's own -- see
    // pooledAuc.
    //
    // From format 20 a chip equipment model's has a row per night (#393) -- see
    // ofBuyCalls -- written on the night of its 3-day sell day, its `_5d` cells
    // empty until they are filled in 2 trading days later. It says whether there
    // was a buy call, `call` -- see buyCallOf -- and how many of the four stocks
    // have a gain, `stocks`, and on each hold, `stocks_3d` and `stocks_5d`, each
    // a whole number, 0 where none of them has one, or null where the result is
    // not in yet. `call_gain` and `call_wins` are null on a night with no buy
    // call, and the baseline's are what the four made after the night either
    // way. Buy calls can be few and far between, so an average is over every row
    // up to its own with a result, however many days `averageDays` says, and a
    // hold's over the rows with a result on that hold -- see hasHold. A night the
    // model said nothing for has no row, so a record may skip a trading day, and
    // no average counts it.
    //
    // From format 21 it has a 20-day hold too (#395), its `_20d` cells empty
    // until they are filled in 17 trading days after the row is written. Its
    // scores are read and averaged as the other holds' are, and `stocks_20d` is
    // how many of the four have a gain on it. Beside them is what a call option
    // on each of the four made over the same 20 trading days, averaged, with a
    // buy call or without one, `baseline_option_gain_20d`: a share of what it
    // cost, or null where the result is not in yet. Each is there only where
    // the record has its column, and the call options' other columns are passed
    // over.
    //
    // From format 22 a VIX model's has a row per night (#398) -- see ofVixCalls
    // -- written once the night's 5-day result is in, its `_20d` cells empty
    // until they are filled in 15 trading days later. Beside its acc_up on each
    // hold, 1 or 0, are where the VIX closed that night, `close`, and on each
    // hold which way it called, `call_5d` and `call_20d` -- see directionOf --
    // and where the VIX closed at the hold's end, `close_5d` and `close_20d`,
    // each a number or null. Together they say what became of the night on a
    // hold: no `close_5d` is a result not in yet; a `close_5d` and no `call_5d`
    // a night without a call; and a call with no `acc_up_5d` a night the VIX
    // closed exactly where it was, which counts for neither. Its averages are
    // over every row up to its own that has a score, however many days
    // `averageDays` says, as a chip equipment model's are
    //
    function trackRecord(csv, averageDays) {
        const written = rowsOf(csv);
        const key = keyOf(written);
        const buyCalls = ofBuyCalls(written);
        const vixCalls = ofVixCalls(written);
        const newest = key === 'month' ? MONTHS : averageDays;
        const averageOver = buyCalls || vixCalls ? written.length : newest;
        const picks = pickIdsIn(written, CHANCE);
        const rows = byDay(written, function (row, day) {
            const scored = {
                day: day,
                score: scoresOf(row, ''),
                baseline: scoresOf(row, 'baseline_'),
                down_days: wholeCellOf(row.down_days),
                down_in_a_row: wholeCellOf(row.down_in_a_row),
                down_hold: wholeCellOf(row.down_hold),
            };

            withColumns(scored, row, {
                month: dayOf,
                week: dayOf,
                version: nameOf,
                alerts: countCellOf,
                zips: countCellOf,
                zips_3m: countCellOf,
                zips_12m: countCellOf,
            });

            if (has(row, 'pairs')) {
                withColumns(scored, row, PAIR_COUNTS);
            }

            if (picks.length) {
                scored.pick_count = countCellOf(row.picks);
                scored.by_pick = byPickOf(row, picks);
            }

            if (buyCalls) {
                scored.call = buyCallOf(row.call);
                scored.stocks = countCellOf(row.stocks);
                scored.stocks_3d = countCellOf(row.stocks_3d);
                scored.stocks_5d = countCellOf(row.stocks_5d);

                withColumns(scored, row, {
                    stocks_20d: countCellOf,
                    baseline_option_gain_20d: numberOf,
                });
            }

            if (vixCalls) {
                scored.close = numberOf(row.close);
                scored.call_5d = directionOf(row.call_5d);
                scored.close_5d = numberOf(row.close_5d);
                scored.call_20d = directionOf(row.call_20d);
                scored.close_20d = numberOf(row.close_20d);
            }

            if (key === 'week') {
                scored[NOAA] = has(row, NOAA + '_loss') ? { loss: numberOf(row[NOAA + '_loss']) } : null;
            }

            withScores(scored, row, GUESSES);

            return withScores(scored, row, WEEK_GUESSES, 'baseline_');
        }, key);

        //
        // the days each hold has its result on so far, oldest first
        //
        const ends = holdsIn(rows);
        const held = {};

        ends.forEach(function (end) {
            held[end] = [];
        });

        rows.forEach(function (row, at) {
            const recent = rows.slice(Math.max(0, at - averageOver + 1), at + 1);
            const guesses = GUESSES.concat(WEEK_GUESSES, [NOAA]).filter(function (set) {
                return isRecord(row[set]);
            });

            row.average_counts = {};
            row.average = averageOf(recent, 'score', row.average_counts);
            row.baseline_average_counts = {};
            row.baseline_average = averageOf(recent, 'baseline', row.baseline_average_counts);

            if (picks.length) {
                pooledAuc(row, recent);
            }

            guesses.forEach(function (set) {
                row[set + '_average'] = averageOf(recent, set);
            });

            ends.forEach(function (end) {
                if (hasHold(row, end)) {
                    held[end].push(row);
                }

                const latest = held[end].slice(-averageOver);

                averageHold(latest, 'score', end, row.average, row.average_counts);
                averageHold(latest, 'baseline', end, row.baseline_average, row.baseline_average_counts);

                guesses.forEach(function (set) {
                    averageHold(latest, set, end, row[set + '_average']);
                });
            });
        });

        return rows;
    }

    //
    // an options model's picks (#279): a row per option, each hold's apart and
    // best first, so the pages draw each hold's in the order it was ranked. A
    // row names the night it was picked, its hold and its rank, and the stock;
    // one without them is passed over. What the option is -- its contract, call
    // or put, strike and expiry -- when it is bought and sold, its last bid and
    // ask, and the model's chance it makes money beside the usual chance for
    // options like it, and the gain it guesses, low, middle and high, are each
    // as the csv has them, or null.
    //
    // Note: a contract's name holds spaces, never a comma, so the cells split as
    //       every other csv's do, and only the ends of each are trimmed
    //
    function optionPicks(csv) {
        const rows = rowsOf(csv)
            .map(function (row) {
                return {
                    day: dayOf(row.day),
                    hold: wholeCellOf(row.hold),
                    rank: wholeCellOf(row.rank),
                    ticker: textOf(row.ticker),
                    contract: textOf(row.contract),
                    call_put: textOf(row.call_put).toLowerCase(),
                    strike: numberOf(row.strike),
                    expiry: dayOf(row.expiry),
                    buy_on: dayOf(row.buy_on),
                    sell_on: dayOf(row.sell_on),
                    last_bid: numberOf(row.last_bid),
                    last_ask: numberOf(row.last_ask),
                    chance: numberOf(row.chance),
                    usual_chance: numberOf(row.usual_chance),
                    gain_low: numberOf(row.gain_low),
                    gain_middle: numberOf(row.gain_middle),
                    gain_high: numberOf(row.gain_high),
                };
            })
            .filter(function (row) {
                return row.day && row.hold !== null && row.rank !== null && row.ticker;
            })
            .sort(function (a, b) {
                return a.hold - b.hold || a.rank - b.rank;
            });

        return rows.length ? rows : null;
    }

    //
    // a home-values model's newest predictions (#350): a row per ZIP code, in
    // ZIP code order. A row names its ZIP code, 5 digits kept as text, so 02139
    // keeps its leading zero; one without is passed over. It also names the
    // night the predictions were made, `day`, and the month they start from,
    // `month`; the housing market's names for the place, `city`, `county`,
    // `metro` and `state`, any of them empty; its home value, `value`, in
    // dollars, and how much it changed over the month before, `last_change`;
    // and the change the model predicts over the next 1, 3 and 12 months,
    // `predicted_1m`, `predicted_3m` and `predicted_12m`. Each change is a
    // share, 0.012 for +1.2%, and null -- never 0 -- for a hold the version in
    // charge does not predict.
    //
    // Note: a metro's name often holds a comma, so its cell is quoted -- see
    //       cellsOf
    //
    function zipPicks(csv) {
        const rows = rowsOf(csv)
            .filter(function (row) {
                return ZIP.test(textOf(row.zip));
            })
            .map(function (row) {
                return {
                    day: dayOf(row.day),
                    month: dayOf(row.month),
                    zip: textOf(row.zip),
                    city: textOf(row.city),
                    county: textOf(row.county),
                    metro: textOf(row.metro),
                    state: textOf(row.state),
                    value: numberOf(row.value),
                    last_change: numberOf(row.last_change),
                    predicted_1m: numberOf(row.predicted_1m),
                    predicted_3m: numberOf(row.predicted_3m),
                    predicted_12m: numberOf(row.predicted_12m),
                };
            })
            .sort(function (a, b) {
                return Number(a.zip) - Number(b.zip);
            });

        return rows.length ? rows : null;
    }

    //
    // a pairs model's newest pairs (#365): a row per stock, each a call and a
    // put on it, with the same strike and expiry, bought together. A row names
    // the night they were made from, `day`, and the stock, `ticker`; one
    // without them is passed over. Its `rank` among the night's 100 pairs with
    // the smallest gap between the buy and sell prices, 1 to 10 for its 10
    // best, and the model's `chance` it does better than the middle one of
    // them, are null for a stock outside the 100. The rest are each as the csv
    // has them, or null: the two contracts, `call` and `put`, their `strike` and
    // `expiry`, the day both are bought, `buy_on`, and sold on each hold,
    // `sell_on_20d` and `sell_on_30d`, the stock's price, the call's and the
    // put's last bid and ask added together, in dollars a share, and the size of
    // an average day's move, up or down, that the options are priced for and
    // that the stock usually makes, `priced_move` and `usual_move`, each a
    // share: 0.0343 for 3.43%.
    //
    // The ranked come first, best first, then the rest by ticker.
    //
    // Note: a contract's name holds spaces, never a comma, as an option pick's
    //       does -- see optionPicks
    //
    function pairPicks(csv) {
        const read = rowsOf(csv)
            .map(function (row) {
                return {
                    day: dayOf(row.day),
                    rank: wholeCellOf(row.rank),
                    ticker: textOf(row.ticker),
                    call: textOf(row.call),
                    put: textOf(row.put),
                    strike: numberOf(row.strike),
                    expiry: dayOf(row.expiry),
                    buy_on: dayOf(row.buy_on),
                    sell_on_20d: dayOf(row.sell_on_20d),
                    sell_on_30d: dayOf(row.sell_on_30d),
                    stock_price: numberOf(row.stock_price),
                    last_bid: numberOf(row.last_bid),
                    last_ask: numberOf(row.last_ask),
                    priced_move: numberOf(row.priced_move),
                    usual_move: numberOf(row.usual_move),
                    chance: numberOf(row.chance),
                };
            })
            .filter(function (row) {
                return row.day && row.ticker;
            });
        const ranked = read
            .filter(function (row) { return row.rank !== null; })
            .sort(function (a, b) { return a.rank - b.rank; });
        const unranked = read
            .filter(function (row) { return row.rank === null; })
            .sort(function (a, b) { return a.ticker < b.ticker ? -1 : Number(a.ticker > b.ticker); });
        const rows = ranked.concat(unranked);

        return rows.length ? rows : null;
    }

    //
    // a weather model's predictions (#370): a row per state and week, the
    // newest week first, then in the order of the states' two letters. Format
    // 14's file has the newest week alone; format 15's the newest 53 predicted
    // weeks. A row names its state, two letters, read in capitals; one without
    // is passed over, as is one with no prediction, and a state written twice
    // in a week keeps its later row. It also names the Monday of the week the
    // predictions are for, `week`; the alerts the model expects in the state
    // that week, `predicted`, beside the average count for that week of the
    // year, `usual`, and the newest finished week's count when they were made,
    // `last_week`, carried forward -- each a number, or null for a cell that is
    // not one, as the trainer writes a count as 17.0. From format 15, it gives
    // the state's alerts that week too, `alerts`, null until the week is scored;
    // NOAA's count for the state that week, `noaa`; and NOAA's risk, `noaa_risk`,
    // one of RISKS, in capitals or not. Each is null where the cell is empty or
    // not one of them, and on every row of a file without its column. A row
    // that names no week on the calendar comes last, as no week is newer
    //
    function statePicks(csv) {
        const read = {};

        rowsOf(csv).forEach(function (row) {
            const risk = textOf(row.noaa_risk).toLowerCase().replace(/\s+/g, ' ');
            const week = dayOf(row.week);
            const pick = {
                week: week && onCalendar(week) ? week : null,
                state: textOf(row.state).toUpperCase(),
                usual: numberOf(row.usual),
                predicted: numberOf(row.predicted),
                last_week: numberOf(row.last_week),
                alerts: numberOf(row.alerts),
                noaa: numberOf(row.noaa),
                noaa_risk: RISKS.indexOf(risk) >= 0 ? risk : null,
            };

            if (STATE.test(pick.state) && pick.predicted !== null) {
                read[(pick.week || '') + ' ' + pick.state] = pick;
            }
        });

        const rows = Object.keys(read).map(function (key) {
            return read[key];
        }).sort(function (a, b) {
            if (a.week !== b.week) {
                return (b.week || '') < (a.week || '') ? -1 : 1;
            }

            return a.state < b.state ? -1 : Number(a.state > b.state);
        });

        return rows.length ? rows : null;
    }

    //
    // which way a refiner model's call goes, or the floods' push on it (#376), or
    // a VIX model's call on a hold (#398): 'up' or 'down', in capitals or not, or
    // null for an empty cell and anything else
    //
    function directionOf(value) {
        const direction = textOf(value).toLowerCase();

        return DIRECTIONS.indexOf(direction) >= 0 ? direction : null;
    }

    //
    // a refiner model's calls (#376): a row per night and pick, the newest
    // night first, and each night's in the file's order, `VLO` before
    // `refiners5`. The file has the newest 60 nights the model called. A row
    // names the night the call was made, `day`, and its pick's id, `pick`; one
    // without them is passed over, as is one whose night is not on the
    // calendar. It also names the pick, `name`, as text; the day it is bought
    // at the 9:40 AM ask, `buy_on`, and sold at the 3:40 PM bid, `sell_on`,
    // each a day on the calendar or null; the model's chance the pick goes up,
    // `chance`, and its copy's that reads no floods, `chance_none`, each a
    // number or null; its call, `call`, up where its chance is over 0.5, and
    // which way the floods pushed it, `lean`, up where its chance is higher
    // than the copy's -- see directionOf. Once the night is scored, the pick's
    // return, `return`, a number, and whether it went up, `went_up`, and was
    // called right, `right` -- see flagOf. Until then their cells are empty,
    // and each is null
    //
    function callPicks(csv) {
        const nights = {};

        rowsOf(csv).forEach(function (row) {
            const call = {
                day: calendarDayOf(row.day),
                pick: textOf(row.pick),
                name: textOf(row.name),
                buy_on: calendarDayOf(row.buy_on),
                sell_on: calendarDayOf(row.sell_on),
                chance: numberOf(row.chance),
                chance_none: numberOf(row.chance_none),
                call: directionOf(row.call),
                lean: directionOf(row.lean),
                return: numberOf(row.return),
                went_up: flagOf(row.went_up),
                right: flagOf(row.right),
            };

            if (call.day && call.pick) {
                if (!has(nights, call.day)) {
                    nights[call.day] = [];
                }

                nights[call.day].push(call);
            }
        });

        const rows = Object.keys(nights).sort().reverse().reduce(function (all, day) {
            return all.concat(nights[day]);
        }, []);

        return rows.length ? rows : null;
    }

    //
    // the call option each of `stocks` had on a night of a chip equipment
    // model's calls, from format 21 (#395), keyed by the stock's id: its
    // `strike`, in dollars, the day it expires, `expiry`, a day on the calendar
    // or null, and its last asking price that night, `last_ask`, in dollars a
    // share, or null where the cell is empty or the file has no such column. A
    // stock with no call option that night has an empty strike, so it is null,
    // never one with a strike of 0
    //
    function callOptionsOf(row, stocks) {
        const options = {};

        stocks.forEach(function (id) {
            const strike = numberOf(row[id + STRIKE]);

            options[id] = strike === null ? null : {
                strike: strike,
                expiry: calendarDayOf(row[id + '_option_expiry']),
                last_ask: numberOf(row[id + '_option_last_ask']),
            };
        });

        return options;
    }

    //
    // a chip equipment model's calls (#393): a row per night, the newest first.
    // The file has the newest 60 nights, and no row for a night the model said
    // nothing for, so its newest may be older than the newest trading day. A row
    // names the night, `day`; one without a day on the calendar is passed over,
    // and a night written twice keeps the later row -- see byDay. It also names
    // the day a buy call buys the four at the 9:40 AM ask, `buy_on`, and the days
    // they are sold at the 3:40 PM bid on each hold, `sell_on_3d` and
    // `sell_on_5d`, each a day on the calendar or null, and whether there is a
    // buy call, `call` -- see buyCallOf. Once the night is scored on a hold, what
    // the four made on it, averaged, `gain_3d` or `gain_5d`, a share, and whether
    // that was money made, `won_3d` or `won_5d` -- see flagOf. Until then their
    // cells are empty, and each is null.
    //
    // From format 21 a row has the 20-day hold's too, `sell_on_20d`, `gain_20d`
    // and `won_20d`, and the call option each stock had that night, `options`,
    // with a buy call or without one (#395) -- see callOptionsOf. Each is there
    // only where the file has its columns, and what the call options made is
    // passed over
    //
    function chipPicks(csv) {
        const written = rowsOf(csv);
        const stocks = pickIdsIn(written, STRIKE);
        const rows = byDay(written, function (row, day) {
            const night = {
                day: day,
                buy_on: calendarDayOf(row.buy_on),
                sell_on_3d: calendarDayOf(row.sell_on_3d),
                sell_on_5d: calendarDayOf(row.sell_on_5d),
                call: buyCallOf(row.call),
                gain_3d: numberOf(row.gain_3d),
                won_3d: flagOf(row.won_3d),
                gain_5d: numberOf(row.gain_5d),
                won_5d: flagOf(row.won_5d),
            };

            withColumns(night, row, {
                sell_on_20d: calendarDayOf,
                gain_20d: numberOf,
                won_20d: flagOf,
            });

            if (stocks.length) {
                night.options = callOptionsOf(row, stocks);
            }

            return night;
        }, 'day').reverse();

        return rows.length ? rows : null;
    }

    //
    // a VIX model's calls (#398): a row per night, the newest first. The file has
    // the newest 60 nights, and no row for a night the model said nothing for, so
    // its newest may be older than the newest trading day. A row names the night,
    // `day`; one without a day on the calendar is passed over, and a night
    // written twice keeps the later row -- see byDay. It also says where the VIX
    // closed that night, `close`, and on each hold, 5 trading days and 20, the
    // day it ends, `ends_on_5d`, a day on the calendar or null; its call,
    // `call_5d`, null on a night without one -- see directionOf -- and the chance
    // the VIX closes higher then, `chance_5d`, whichever way it called, null for
    // a model that gives none. Once the hold is over, where the VIX closed,
    // `close_5d`, and whether the call was right, `right_5d` -- see flagOf. Until
    // then their cells are empty, and each is null.
    //
    // From format 23, a model that gives one says on each hold how far the VIX is
    // expected to move, either way, in VIX points, `size_5d`, and once the hold is
    // over, how far it moved, without its sign, `moved_5d` (#403). Each is null
    // where its cell is empty, as the formula's are, and a file written before
    // format 23 has neither, and reads as it did
    //
    function vixPicks(csv) {
        const rows = byDay(rowsOf(csv), function (row, day) {
            const night = { day: day, close: numberOf(row.close) };

            VIX_KEYS.forEach(function (key) {
                night['ends_on_' + key] = calendarDayOf(row['ends_on_' + key]);
                night['call_' + key] = directionOf(row['call_' + key]);
                night['chance_' + key] = numberOf(row['chance_' + key]);
                night['close_' + key] = numberOf(row['close_' + key]);
                night['right_' + key] = flagOf(row['right_' + key]);

                ['size_', 'moved_'].forEach(function (field) {
                    if (has(row, field + key)) {
                        night[field + key] = pointsCellOf(row[field + key]);
                    }
                });
            });

            return night;
        }, 'day').reverse();

        return rows.length ? rows : null;
    }

    self.onmessage = (event) => {
        const asked = isRecord(event.data) ? event.data : {};
        const answer = { kind: asked.kind, name: asked.name || null };

        //
        // a report the api answered with null holds no rows yet. Anything that is
        // neither null nor text is not a report
        //
        const csv = asked.report === null || asked.report === undefined ? '' : asked.report;

        if (asked.kind === 'list') {
            const read = listing(asked.report);

            answer.tasks = read ? read.tasks : null;
            answer.models = read ? read.models : null;
            answer.format_version = read ? read.format_version : null;
            answer.average_days = read ? read.average_days : null;
            answer.types = read ? read.types : null;
            answer.categories = read ? read.categories : null;
        } else if (asked.kind === 'summary') {
            answer.summary = summary(asked.report);
        } else if (asked.kind === 'history') {
            answer.rows = typeof csv === 'string' ? history(csv) : null;
        } else if (asked.kind === 'track-record') {
            answer.rows = typeof csv === 'string' ? trackRecord(csv, averageDaysOf(asked.average_days)) : null;
        } else if (asked.kind === 'option-picks') {
            answer.rows = typeof csv === 'string' ? optionPicks(csv) : null;
        } else if (asked.kind === 'zip-picks') {
            answer.rows = typeof csv === 'string' ? zipPicks(csv) : null;
        } else if (asked.kind === 'pair-picks') {
            answer.rows = typeof csv === 'string' ? pairPicks(csv) : null;
        } else if (asked.kind === 'state-picks') {
            answer.rows = typeof csv === 'string' ? statePicks(csv) : null;
        } else if (asked.kind === 'call-picks') {
            answer.rows = typeof csv === 'string' ? callPicks(csv) : null;
        } else if (asked.kind === 'chip-picks') {
            answer.rows = typeof csv === 'string' ? chipPicks(csv) : null;
        } else if (asked.kind === 'vix-picks') {
            answer.rows = typeof csv === 'string' ? vixPicks(csv) : null;
        } else {
            answer.rows = null;
        }

        self.postMessage(answer);
    };
};
