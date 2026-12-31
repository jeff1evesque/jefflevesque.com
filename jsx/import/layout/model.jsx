/**
 * model.jsx: /model, every model trained each night and how it scores (#243).
 *
 * What the models predict, what they read, and how they're graded against the
 * baseline are on the docs' page on the models, which an icon leads to (#296):
 * /stream's docs icon, at the right end of the title's row. It took the place of
 * five sentences under the title, which a phone folded behind a 'More' (#287),
 * and from #300 it sits there on a computer too: the page has no sort menu, whose
 * row it shared, and each list is best score first.
 * One list per task -- what a model predicts -- beside a column of filters, by
 * status and by task, which folds to a rail as /graph's columns do and is a
 * folded band on a phone (#251). Every row carries the model's live version, how
 * many of its attempts went live, a trend line of its score, and last its latest
 * score against the know-nothing baseline, over as many scored days as the
 * listing's `average_days` (#293); see model/model-row.jsx. Each
 * list has a score picker of its own, of the scores its task has (#279), which
 * chooses what its rows and their trend lines show, and is shared with each of
 * its models' own pages -- see redux/container/model.jsx -- and each list is in
 * order of its score, best first. While Loss is picked, a list of stock models shows
 * loss's three parts in its place, each under its own name (#283). From #300 a
 * list is laid out as #300 lays it out: the task's name, its count and what
 * it predicts, its pickers, then its rows in a box, with no headings over them.
 *
 * From format 5, where the listing gives its models' scores on each hold, a
 * list has a hold picker beside its score picker (#300): 1, 5 and 20 days, and
 * Combined for a task of stocks. Its rows' scores, days, trend lines and parts
 * follow it, and it opens on 1 day, so the list reads as it did until another
 * is picked. Each list's hold is kept as its score is, but apart from a model
 * page's -- see redux/container/model.jsx.
 *
 * From format 12 a task of Home values comes last, in the filters and the
 * lists, after the daily tasks in the listing's order (#350), though the listing
 * names it first. Its model counts months: its list's hold picker is of 1, 3 and
 * 12 months, its rows' trend lines are drawn on an axis of months of their own,
 * apart from the days every other row shares, and it has no loss parts. No other
 * model predicts home values, so its box is never ticked -- see scores.js's
 * compareBlocked.
 *
 * A model is listed only where it has a score (#361): tables-gnn-prices, which
 * predicts the size of the next trading day's move and nothing else, on Loss with
 * the 1-day hold -- see scores.js's PREDICTS_ONLY. On any other score or hold its
 * list leaves it out, and the list's heading says '3 of 4 models'. The list of
 * 5-minute moves has holds of its own, 5, 15 and 30 minutes, and no Combined.
 *
 * From format 13 the listing says what type of model each one is (#365), and the
 * filters have a third set, Model type, last, under what a model predicts: a
 * row for each of the listing's `types`, in its order and by its names,
 * but GNN and RNN in short (#368), so a new type needs no change here -- see
 * scores.js's typeName. Each row's model has the same name in a badge after its
 * status. A model with no type, or one the types don't name, is always shown, and
 * has no badge. Before format 13 the column keeps its two sets.
 * Format 13 also brings a task of Option pairs, listed between Stock moves and
 * Option picks, as its id sorts: pairs of a call and a put on one stock, held 20
 * or 30 days, with no Combined. Its list opens on Top 10 right, and lays its rows
 * out as on any score other than Loss, even on Loss, as its loss has no parts --
 * see scores.js's showsParts. Its models are compared with each other alone --
 * see scores.js's sharedScores.
 *
 * From format 14 the listing says what each model is about, Finance or Weather
 * (#370), and the filters have a fourth set, Category, between its status and
 * what it predicts: a row for each of the listing's `categories`, in its order and
 * by its names, each with a dot in the color of its badge, so a new category
 * needs no change here. Each row's model has its category in a badge after its
 * type's -- see parts.jsx's CategoryPill. A model with no category, or one the
 * categories don't name, is always shown, and has no badge. Before format 14 the
 * column keeps its three sets.
 * Format 14 also brings a task of Weather alerts, listed last, after Home values.
 * Its model counts weeks, and has one hold, '2w', the Monday-to-Sunday week that
 * starts the Monday after it runs, so its list has a score picker and no hold
 * picker, and the line under the picker says what that hold is. Its rows are
 * laid out as Home values' are, with no loss parts, and their trend lines are
 * drawn on an axis of weeks of their own, apart from the days and the months. No
 * other model predicts weather alerts, so its box is never ticked either.
 * A weather model's summary is asked for in place of its track record, once for
 * each: its row's trend line, each scored week's average beside the baseline's,
 * and how many weeks its scores average, 13, which its status counts up to --
 * see scores.js's withSummary -- so the Status filter counts and hides it by its
 * summary once that is in. The listing gives it neither.
 *
 * From format 16 a task of Refiner moves (#376) is listed after the other daily
 * tasks, before Home values -- see scores.js's orderTasks. Its models call
 * Valero, and five refiners averaged, up or down over 20 trading days, on their
 * one hold, so its list has no hold picker, and the line under its score picker
 * says what the hold is and which picks a model may have. Its score picker
 * offers Loss, Up/down AUC and Up/down accuracy, and opens on the first of them
 * the listing gives: Up/down accuracy until format 17 gives the other two, which
 * print a dash till then -- see scores.js's scoresFor and chosenScore. Its rows
 * are sorted on the figures they print -- see sortedOn. Its new type, MLP, and
 * the task itself are rows of the filters as any listing's are. A refiner
 * model's summary is asked for beside its track record: its row's trend line is
 * the summary's, and so are the picks the comparison names under its title --
 * see model/compare-chart.jsx's picksNote -- while the comparison draws its
 * track record.
 *
 * From format 20 a task of Chip equipment moves (#393) is listed after Refiner
 * moves, before Home values -- see scores.js's orderTasks. Its model is a formula
 * that says each night whether to buy four makers of chip equipment, and each
 * call is scored on more than one hold, so its list has a hold picker of those
 * the listing gives, 3 days and 5, and 20 from format 21 on (#395), opens on 3
 * days, whose scores are the listing's own, and says under its pickers what the
 * hold is. Its score picker offers Gain per buy call, which it opens on, and Buy
 * calls that made money, and it has no Loss. Its summary is asked for beside its
 * track record, as a refiner model's is: its row's trend line and how many buy
 * calls it has made are the summary's, and the comparison draws its track record.
 * While it is the only model of its task its box is off, and says why, and a
 * second one needs no change here: compareBlocked is told every model the listing
 * holds.
 *
 * From format 22 a task of VIX moves (#398) is listed after Chip equipment moves,
 * before Home values -- see scores.js's orderTasks. Each night its three models say
 * whether the VIX will close higher 5 and 20 trading days later than it closed that
 * day, so its list has a hold picker of those two, opens on 5 days, and says under
 * its pickers what the hold is. One of them makes a call only on some nights, so each
 * score is over a model's own calls, and ranking them by it would be misleading: its
 * rows keep the listing's order -- see sortedOn. A fair comparison is the three
 * ticked, over the nights when all of them made a call -- see
 * model/compare-chart.jsx's VixCompare. They have one score, Up/down accuracy, which
 * the list's score picker offers alone, as Home values' offers Loss. Each one's
 * summary is asked for beside its track record: its row's trend line, how many calls
 * it has made, and its test on past years, which the comparison has a table of.
 *
 * Ticking two or three models of one task draws their track records on one chart
 * over the lists, on the score its list shows; see model/compare-chart.jsx. A
 * model of another task can be ticked beside them only on a score of what each
 * one's picks would have made that both tasks name, the top 10's (#279), and the
 * chart then has a picker of those scores of its own. Neither can a fourth. The
 * address carries what is ticked, '?compare=a,b', so a comparison can be linked,
 * and the page reopens it -- one of models of different tasks on the first score
 * they share. A model stays ticked while its list is on a score or a hold it
 * doesn't have, and counts toward the three, and the comparison leaves it out
 * until the list is back on one it has (#361) -- see ModelLayout.comparing.
 *
 * Each row's bell leads to its model's alarm page, and rings for a reader who holds
 * the alarm (#255). The reader's subscriptions are asked for once, for every row, as
 * /stream asks for its own; signed out, or where they could not be had, every bell
 * is plain.
 *
 * Note: the listing says everything a row prints but its trend line, so the
 *       lists and the filters are drawn from it alone, and each row's
 *       track record fills its trend line in as it arrives. A weather
 *       model's summary fills in its row's trend line, and its status too,
 *       which the Status filter counts it by (#370), a refiner model's its
 *       trend line alone (#376), and a chip equipment model's its trend line
 *       and how many buy calls it has made (#393).
 *
 * Note: the model api is built after this page (#243). Until it answers, the
 *       page says it has no models to show, rather than that something failed:
 *       for a reader, there are none.
 */

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { ErrorBoundary } from 'react-error-boundary';
import Tooltip from '@mui/material/Tooltip';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import ErrorFallback from '../formatter/boundary-error.jsx';
import ModelRow, { refinerOn } from './model/model-row.jsx';
import CompareChart from './model/compare-chart.jsx';
import { FoldTitle, HoldPicker, ScorePicker, modelsHeld, useFolds } from './model/parts.jsx';
import { isPhone } from '../general/phone.js';
import { PendingGroup, STAGGER } from './model/pending.jsx';
import { PendingBar } from './graph/pending.jsx';
import { readLayout, writeLayout } from '../general/layout-preference.js';
import { listSubscriptions } from '../general/account-api.js';
import { GUIDES } from '../general/api-url.js';
import { loadListing, loadReport, loadSummary } from './model/source.js';
import {
    COMPARE_MAX,
    NAMED_HOLDS,
    STATUSES,
    TREND_MONTHS,
    TREND_WEEKS,
    averageDays,
    categoriesOf,
    categoryOf,
    chosenScore,
    columnOf,
    compareBlocked,
    emptyHolds,
    hasScore,
    heldOut,
    holdNote,
    holdsAmong,
    holdsFor,
    inChips,
    inMonths,
    inRefiners,
    inVix,
    inWeeks,
    listLine,
    modelTypeName,
    orderTasks,
    periodOf,
    recentDays,
    refinerTrend,
    scoreOnHold,
    scoresFor,
    sharedScores,
    showsParts,
    sortModels,
    statusOf,
    typeName,
    typesOf,
    withSummary,
} from './model/scores.js';

//
// the tasks `models` predict, as the listing describes them, each once and in
// the order of the models: a task the listing does not describe, as itself
//
function tasksOf(models, tasks) {
    return models
        .map((model) => model.task)
        .filter((id, at, all) => all.indexOf(id) === at)
        .map((id) => tasks.find((task) => task.id === id) || { id: id, name: id });
}

//
// a list's models, the best on its `score` first, on its `hold` -- see
// scores.js's sortModels -- and a Refiner moves list's on the figures its rows
// print (#376): each one's hold's, or its own for a score the hold gives none
// of, as from format 17 its loss and Up/down AUC may be -- see
// model/model-row.jsx's refinerOn. `records` are the track records by name. A VIX
// moves list keeps the listing's order, as each score is over that model's own calls
// (#398)
//
function sortedOn(models, task, score, hold, records) {
    if (inVix(task)) {
        return models;
    }

    if (!inRefiners(task)) {
        return sortModels(models, 'score', score, hold, records);
    }

    const figured = models.map((model) => ({ ...model, score: refinerOn(model, hold, records[model.name]).score }));

    return sortModels(figured, 'score', score).map((each) => models.find((model) => model.name === each.name));
}

/**
 * the comparison an address names -- '?compare=a,b' -- as the models it ticks,
 * each with the color slot it is drawn in: the first named the first color. A
 * name the listing does not hold is passed over, and so is one that could not be
 * ticked beside those before it: a fourth, or another task's, where the tasks
 * share no score of what each one's picks would have made (#279), or it doesn't
 * have the one they share (#361). So is a Chip equipment moves model while no
 * other is among `models` (#393), which are the listing's, as `tasks` are -- see
 * scores.js's compareBlocked.
 *
 * Note: names are joined by commas, which no model's name holds.
 */
export function linkedCompare(search, models, tasks = []) {
    const asked = (new URLSearchParams(search).get('compare') || '').split(',').map((name) => name.trim());
    const ticked = [];

    asked.forEach((name) => {
        const model = models.find((each) => each.name === name);

        if (!model || ticked.includes(model)) {
            return;
        }

        const [shared] = sharedScores(tasksOf(ticked.concat([model]), tasks));

        if (!compareBlocked(model, ticked, shared, tasks, ticked, models)) {
            ticked.push(model);
        }
    });

    return ticked.map((model, slot) => ({ name: model.name, slot: slot }));
}

/**
 * the address with the comparison in it: the names ticked, in the order of
 * their colors, or no '?compare=' where none is. Put in place of the address
 * rather than pushed, so the back button leaves the page rather than unticking
 * one box at a time, as /stream's window is. Anything else the address carries
 * is kept, and an address that already says it is left as it is.
 *
 * Note: the commas are written as commas. URLSearchParams escapes them, and
 *       '?compare=a%2Cb' is the same address, harder to read.
 */
export function writeCompare(names) {
    const params = new URLSearchParams(window.location.search);

    if (names.length) {
        params.set('compare', names.join(','));
    } else {
        params.delete('compare');
    }

    const search = params.toString().replace(/%2C/gi, ',');
    const address = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`;

    if (address !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState(window.history.state, '', address);
    }
}

//
// how the filters' column is kept between visits -- see layout-preference.js --
// apart on a phone and a wide screen, as /graph keeps its columns
//
const LAYOUT = 'model';

//
// how wide the filters' column may be dragged, in px against the site's 14px
// rem: from 10rem to 22rem, room for a longer task's name than this page has
// yet, against the 14rem it opens at. A drag that goes FILTERS_FOLD past the
// narrowest folds the column into its rail, as /graph's columns fold
//
const FILTERS_MIN = 140;
const FILTERS_MAX = 308;
const FILTERS_FOLD = 48;

//
// how to start a comparison, over the lists until a model is ticked, and while
// the listing is on its way
//
const HINT = 'Tick two or three models that predict the same thing to compare them.';

//
// how to finish a comparison, from the models ticked, `chosen`, those of them in
// it now, `compared`, and what they predict, `tasks`. One the comparison leaves
// out still counts toward the three (#361), so the words say how many more there
// is room for
//
function hintOf(chosen, compared, tasks) {
    if (!compared.length) {
        return chosen.length ? 'Tick two more models that predict the same thing to compare them.' : HINT;
    }

    const { name } = tasks[0];
    const first = compared[0].name;

    return COMPARE_MAX - chosen.length > 1
        ? `Tick one or two more ${name} models to compare them with ${first}.`
        : `Tick one more ${name} model to compare it with ${first}.`;
}

//
// what a list says in place of its rows where the filters leave it only models
// that don't have the score and hold it is on (#361). Its pickers stay over it,
// for the way back
//
const NONE_LISTED = 'No model here has this score on this hold.';

/**
 * the docs' page on the models (#296), as /stream links its api's docs: the page
 * icon in the docs links' gray, named in its tooltip and to a screen reader, and
 * opened in a new tab, so the lists stay as the reader arranged them. `size` is
 * mui's, 'medium' at the end of the title's row, as it sits beside a title of
 * the menu's size on every screen since the sort menu's row went (#300), and at
 * the end of the lists' first line -- see Lead.
 */
export function DocsLink({ size }) {
    return (
        <Tooltip title='How the models work'>
            <a
                className='api-link'
                href={GUIDES.models}
                target='_blank'
                rel='noopener noreferrer'
                aria-label='How the models work'
            >
                <DescriptionOutlinedIcon fontSize={size} />
            </a>
        </Tooltip>
    );
}

DocsLink.propTypes = {
    size: PropTypes.oneOf(['medium', 'large']).isRequired,
};

/**
 * the lists' first line (#306): how to start a comparison, and the docs' link at
 * its right end, which the stylesheet shows on a computer while the filters are
 * open, where the title's row stands over them and this line beside it.
 * Everywhere else the title's row shows its own, and a line with no hint, over a
 * drawn comparison, shows nothing -- see '.model-lead' in '_model.scss'.
 */
export function Lead({ hint = null }) {
    return (
        <div className='model-lead'>
            {hint ? <p className='model-hint'>{hint}</p> : null}
            <div className='api-links model-lead-docs'>
                <DocsLink size='medium' />
            </div>
        </div>
    );
}

Lead.propTypes = {
    hint: PropTypes.string,
};

/**
 * one task's list (#279), under the task's name and how many models it has (#300),
 * or how many of them have the score and hold it is on, '3 of 4 models' (#361):
 * the name folds the list away and opens it again, as a model's page's sections
 * fold, kept between visits -- see parts.jsx's useFolds. Folded, the name and the
 * count stay, and what the task predicts, its pickers and its rows go.
 */
export function TaskGroup({ task, index, count, listed = count, children }) {
    const [folds, toggle] = useFolds('model-list');
    const folded = Boolean(folds[task.id]);

    return (
        <section className='model-group' aria-labelledby={`model-group-${index}`}>
            <div className='model-group-head'>
                <FoldTitle as='h5' id={`model-group-${index}`} title={task.name} folded={folded} onFold={() => toggle(task.id)} />
                <span className='model-group-count'>{`${listed < count ? `${listed} of ` : ''}${count} ${count === 1 ? 'model' : 'models'}`}</span>
                {task.description && !folded ? <p className='model-group-detail'>{task.description}</p> : null}
            </div>
            {folded ? null : children}
        </section>
    );
}

TaskGroup.propTypes = {
    task: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        description: PropTypes.string,
    }).isRequired,
    index: PropTypes.number.isRequired,
    //
    // how many models the filters leave the task, and how many of those the list
    // shows (#361): all of them unless it says otherwise
    //
    count: PropTypes.number.isRequired,
    listed: PropTypes.number,
    children: PropTypes.node.isRequired,
};

class ModelLayout extends Component {
    static propTypes = {
        //
        // the score shown for each task, by its id, and the way to choose
        // another for a task (#279): the store's, shared with each model's own
        // page -- see redux/container/model.jsx. A task with none shows loss,
        // Option pairs Top 10 right (#365), and Chip equipment moves Gain per
        // buy call (#393)
        //
        scores: PropTypes.objectOf(PropTypes.string),
        onScore: PropTypes.func,
        //
        // the hold each task's list is on, by its id, and the way to choose
        // another (#300): the store's, kept apart from a model page's. A task
        // with none is on 1 day, Home values on 1 month, '1m' (#350), 5-minute
        // moves on 5 minutes, '5m' (#361), Option pairs on 20 days (#365), Chip
        // equipment moves on 3 (#393), and VIX moves on 5 (#398). Weather alerts has
        // one hold, '2w', the week that starts the Monday after it runs, and no
        // picker to choose another (#370), and so has Refiner moves, 20 days (#376)
        //
        holds: PropTypes.objectOf(PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)])),
        onHold: PropTypes.func,
    }

    static defaultProps = {
        scores: {},
        onScore: () => {},
        holds: {},
        onHold: () => {},
    }

    constructor(props) {
        super(props);

        const phone = isPhone();
        const kept = readLayout(LAYOUT, phone ? 'narrow' : 'wide');

        this.state = {
            // the listing: undefined while it is on its way, null where it
            // could not be had, and { tasks, models, average_days,
            // format_version, types } once it is in, `types` the types of
            // model it names from format 13 on, and none before then (#365),
            // and from format 14 its `categories` too (#370)
            listing: undefined,
            // each model's track record by name, once it is in: its rows, or
            // null where it could not be had. A name not here is on its way.
            // A weather model's is never asked for: see summaries (#370)
            records: {},
            // each weather model's summary by name, asked for in place of its
            // track record (#370), and each refiner model's (#376), chip equipment
            // model's (#393) and VIX model's (#398), asked for beside it: undefined
            // while it is on its way, null where it could not be had, and the
            // summary once it is in -- see source.js's loadSummary
            summaries: {},
            // the statuses, the categories (#370), the tasks and the types of
            // model (#365) unticked in the filters: at first Retired alone, so
            // the page opens on the models still trained (#386)
            hidden_statuses: ['retired'],
            hidden_categories: [],
            hidden_tasks: [],
            hidden_types: [],
            // the models ticked to compare, each with its color slot, in the
            // order of the slots
            picked: [],
            // the score models of more than one task are compared on, which
            // the comparison's own picker chooses (#279), and none while they
            // are of one task, whose list's score they are compared on -- see
            // comparing
            compare_score: null,
            // the names of the models whose alarms the reader holds, which ring
            // their bells: none until the subscriptions arrive, and none signed
            // out -- see loadSubscriptions
            subscribed: [],
            // whether the filters' column is open, and how wide it was dragged:
            // as this browser kept them, and otherwise open on a wide screen at
            // its own width, and folded on a phone until its band is tapped
            filters_open: phone ? kept.fold.filters === false : kept.fold.filters !== true,
            filters_width: kept.size.filters >= FILTERS_MIN && kept.size.filters <= FILTERS_MAX ? kept.size.filters : null,
        };

        this.pick = this.pick.bind(this);
        this.clear = this.clear.bind(this);
        this.toggleFilters = this.toggleFilters.bind(this);
        this.startDrag = this.startDrag.bind(this);
        this.onDrag = this.onDrag.bind(this);
        this.releaseDrag = this.releaseDrag.bind(this);
        this.toggleFilter = this.toggleFilter.bind(this);
        this.loadReports = this.loadReports.bind(this);
        this.loadRecord = this.loadRecord.bind(this);
        this.loadSummaryOf = this.loadSummaryOf.bind(this);
        this.loadSubscriptions = this.loadSubscriptions.bind(this);
    }

    componentDidMount() {
        this.alive = true;

        loadListing().then((listing) => {
            if (!this.alive) {
                return;
            }

            const picked = listing ? linkedCompare(window.location.search, listing.models, listing.tasks) : [];
            const tasks = listing
                ? tasksOf(picked.map((each) => listing.models.find((model) => model.name === each.name)), listing.tasks)
                : [];

            this.setState({ listing: listing, picked: picked, compare_score: tasks.length > 1 ? sharedScores(tasks)[0] : null }, () => {
                if (!listing) {
                    return;
                }

                writeCompare(picked.map((each) => each.name));
                listing.models.forEach((model) => this.loadReports(model));
            });
        });

        this.loadSubscriptions();
    }

    //
    // which models' alarms the reader holds, for the bells, asked once for every
    // row. Signed out, or asking a service that could not answer, every bell stays
    // plain: a bell that cannot say anything says nothing, as on /stream
    //
    loadSubscriptions() {
        listSubscriptions()
            .then((subscriptions) => {
                if (this.alive) {
                    this.setState({ subscribed: modelsHeld(subscriptions) });
                }
            })
            .catch((error) => {
                console.log(`Error (account api): the subscriptions could not be listed, ${error.message}`);
            });
    }

    componentWillUnmount() {
        this.alive = false;
        this.endDrag();
    }

    //
    // how the filters' column is arranged, kept for the next visit: folded or
    // open, and the width it was dragged to. The intro's fold is no longer kept
    // (#296): there is no intro to fold
    //
    saveLayout() {
        const { filters_open, filters_width } = this.state;

        writeLayout(LAYOUT, isPhone() ? 'narrow' : 'wide', {
            fold: { filters: !filters_open },
            size: filters_width ? { filters: filters_width } : {},
        });
    }

    toggleFilters() {
        this.setState((state) => ({ filters_open: !state.filters_open }), () => this.saveLayout());
    }

    //
    // the strip on the column's edge dragged: the column follows the pointer
    // between its narrowest and widest, and folds into its rail once dragged
    // well past the narrowest. Kept when the pointer comes up, rather than on
    // each of the hundred moves before it -- see graph.jsx's releaseDrag
    //
    startDrag(event) {
        if (event.button !== 0) {
            return;
        }

        this.drag = { from: event.clientX, start: event.currentTarget.parentNode.offsetWidth };
        window.addEventListener('pointermove', this.onDrag);
        window.addEventListener('pointerup', this.releaseDrag);
        event.preventDefault();
    }

    onDrag(event) {
        const wanted = this.drag.start + (event.clientX - this.drag.from);

        if (wanted < FILTERS_MIN - FILTERS_FOLD) {
            this.endDrag();
            this.setState({ filters_open: false, filters_width: null }, () => this.saveLayout());

            return;
        }

        this.setState({ filters_width: Math.min(Math.max(wanted, FILTERS_MIN), FILTERS_MAX) });
    }

    endDrag() {
        window.removeEventListener('pointermove', this.onDrag);
        window.removeEventListener('pointerup', this.releaseDrag);
        this.drag = null;
    }

    releaseDrag() {
        this.endDrag();
        this.saveLayout();
    }

    //
    // what a model's row asks for once the listing is in: its track record, or
    // a weather model's summary in its place (#370) -- or a refiner model's
    // summary beside it (#376), as its row's trend line and the picks the
    // comparison's note names are the summary's, and the comparison draws its
    // track record. A chip equipment model's is asked for beside it too (#393),
    // for its row's trend line and how many buy calls it has made, and a VIX model's
    // (#398), for those and the comparison's table of past years
    //
    loadReports(model) {
        if (inWeeks(model) || inRefiners(model) || inChips(model) || inVix(model)) {
            this.loadSummaryOf(model.name);
        }

        if (!inWeeks(model)) {
            this.loadRecord(model);
        }
    }

    //
    // a model's track record, averaged over its own scored days (#293): the
    // listing's, which the worker gives every model, but a home-values model's
    // 12 months (#350) -- see scores.js's averageDays. Asked for once the
    // listing is in, for every model but a weather model, whose summary is
    // asked for in its place (#370)
    //
    loadRecord(model) {
        const { name } = model;

        loadReport(name, 'track-record', averageDays(model)).then((rows) => {
            if (this.alive) {
                this.setState((state) => ({ records: { ...state.records, [name]: rows } }));
            }
        });
    }

    //
    // a weather model's summary (#370), asked for once the listing is in, in
    // place of its track record, which its row has no use for: its trend, each
    // scored week's average beside the baseline's, and how many weeks its
    // scores average, which its status counts up to -- see scores.js's
    // withSummary. A refiner model's too (#376): its trend, each scored night's
    // 20-night average beside always calling up's, and its picks. And a chip
    // equipment model's (#393): its trend, its averages as of each scored night
    // beside buying every night's, on each of its holds, and how many of a
    // hold's nights had a buy call. And a VIX model's (#398): the same of its calls,
    // beside the baseline's, and its test on past years. Null where it could not be
    // had
    //
    loadSummaryOf(name) {
        loadSummary(name).then((summary) => {
            if (this.alive) {
                this.setState((state) => ({ summaries: { ...state.summaries, [name]: summary } }));
            }
        });
    }

    //
    // a model's status, as its row's pill says it: a weather model's by how
    // many weeks its summary says its scores average, once that is in (#370)
    // -- see scores.js's withSummary -- and every other model's by the listing
    // alone, a refiner model's (#376), a chip equipment model's (#393) and a VIX
    // model's (#398) among them, whose summaries are in too. What the Status filter
    // counts and hides each model by
    //
    statusFor(model) {
        return statusOf(inWeeks(model) ? withSummary(model, this.state.summaries[model.name]) : model);
    }

    //
    // the models ticked, as the listing holds them
    //
    chosen(picked = this.state.picked) {
        return picked.map((each) => this.state.listing.models.find((model) => model.name === each.name));
    }

    //
    // the score a task's list shows (#279): the one the reader picked for its
    // task, and loss until they do, or Top 10 right for Option pairs (#365), or
    // for Refiner moves the first of its scores the listing gives, Up/down
    // accuracy before format 17 and Loss from it (#376), or for Chip equipment
    // moves, which has no loss, the first of its two, Gain per buy call (#393)
    // -- see scores.js's chosenScore -- and on Combined, loss in place of a top
    // 10's, which Combined has none of (#300)
    //
    scoreFor(task) {
        return scoreOnHold(chosenScore(this.props.scores, task), this.holdFor(task).hold);
    }

    //
    // the holds a task's list offers, from format 5 on (#300): those the
    // listing gives any of its models' scores on -- and before then, the task's
    // own (#311): an options task's three, whose scores each row reads from its
    // model's track record, as the model's own page does (#279), and a stock
    // task's three and Combined -- or Home values' 1, 3 and 12 months (#350), or
    // the 5, 15 and 30 minutes of 5-minute moves (#361), or the 20 and 30 days
    // of Option pairs (#365), or Weather alerts' one, '2w', which its list
    // names under its score picker and offers no picker for (#370), as Refiner
    // moves' one, 20 days, which the listing gives its models (#376), or the 3
    // and 5 days of Chip equipment moves (#393), and its 20, which the listing
    // gives from format 21 on (#395). And the one it is on: the one picked for
    // the task, where it is offered, and the first otherwise, 1 day, 1 month, 5
    // minutes, 20 days or 3. A hold none of its models has a result on yet,
    // `empty`, is offered grayed out until one comes in -- see scores.js's
    // emptyHolds
    //
    holdFor(task) {
        const models = this.state.listing.models.filter((model) => model.task === task.id);
        const listed = holdsAmong(models);
        const holds = listed.length ? listed : holdsFor(task);
        const empty = holds.slice(1).map((each) => each.days).filter((days) => (
            models.every((model) => emptyHolds(model, this.state.records[model.name], holds).includes(days))
        ));
        const picked = this.props.holds[task.id];
        const offered = holds.some((each) => each.days === picked) && !empty.includes(picked);

        return { holds: holds, hold: offered ? picked : holds[0].days, empty: empty };
    }

    //
    // what the models ticked, `chosen`, come to now: those in the comparison,
    // `compared`, what they predict, `tasks`, and the score they are compared on,
    // `score` -- their list's, while they are of one task, and the comparison's
    // own once they are of more (#279), or null while none is in it.
    //
    // One whose list is on a score or a hold it doesn't have is left out (#361),
    // and so, beside another task's, is one that doesn't have the score compared
    // on. The rest are compared as if it weren't ticked
    //
    comparing(chosen) {
        const { listing, compare_score } = this.state;

        let compared = chosen.filter((model) => {
            const [task] = tasksOf([model], listing.tasks);

            return hasScore(model, this.scoreFor(task), this.holdFor(task).hold);
        });

        if (tasksOf(compared, listing.tasks).length > 1) {
            compared = compared.filter((model) => hasScore(model, compare_score));
        }

        const tasks = tasksOf(compared, listing.tasks);
        let score = null;

        if (tasks.length) {
            score = tasks.length > 1 ? compare_score : this.scoreFor(tasks[0]);
        }

        return { compared: compared, tasks: tasks, score: score };
    }

    /**
     * a model ticked or unticked for the comparison.
     *
     * A model ticked takes the first color no other ticked model holds, and
     * keeps it while it stays ticked, so unticking one leaves the others as they
     * were drawn. One that cannot be ticked -- see compareBlocked -- is left as
     * it is: its box is disabled, and says why.
     *
     * A model of another task ticked on a score of what each one's picks would
     * have made is compared on that score, by the comparison's own picker, until
     * the models compared are of one task again (#279).
     */
    pick(model) {
        const { listing, picked } = this.state;
        const chosen = this.chosen();
        const { compared, score } = this.comparing(chosen);
        let next;

        if (picked.some((each) => each.name === model.name)) {
            next = picked.filter((each) => each.name !== model.name);
        } else {
            if (compareBlocked(model, chosen, score, listing.tasks, compared, listing.models)) {
                return;
            }

            const used = picked.map((each) => each.slot);
            let slot = 0;

            while (used.includes(slot)) {
                slot += 1;
            }

            next = picked.concat([{ name: model.name, slot: slot }]).sort((a, b) => a.slot - b.slot);
        }

        const across = this.comparing(this.chosen(next)).tasks.length > 1;

        this.setState(
            { picked: next, compare_score: across ? score : null },
            () => writeCompare(next.map((each) => each.name)),
        );
    }

    clear() {
        this.setState({ picked: [], compare_score: null }, () => writeCompare([]));
    }

    toggleFilter(list, value) {
        this.setState((state) => ({
            [list]: state[list].includes(value)
                ? state[list].filter((each) => each !== value)
                : state[list].concat([value]),
        }));
    }

    //
    // the filters: first a model's status (#386), from format 14 what it is
    // about (#370), what it predicts, and from format 13 what type of model it
    // is (#365), each a row that is pressed while its models are shown, with how
    // many models it holds. In a column that folds to a rail as /graph's do, by
    // its heading or the arrow on its edge, and a band over the lists on a phone.
    // While the listing is on its way, the same column, open or folded as this
    // browser kept it, with a bar where the band says how many models it shows
    // (#274) -- and no Category or Model type, as the format that decides
    // whether there are any isn't known until the listing is in.
    //
    // Note: the bar is sized by the stylesheet rather than by PendingBar's
    //       width, so it runs down a wide screen's folded rail as the count's
    //       words do -- see '.model-filters-summary' in '_model.scss'
    //
    filters() {
        const { listing, filters_open, filters_width } = this.state;
        const toggle = this.toggleFilters;
        let summary = <span className='graph-pending-bar' />;

        if (listing) {
            const shown = this.shown().length;
            const all = listing.models.length;

            summary = shown === all ? `${all} models` : `${shown} of ${all} models`;
        }

        return (
            <aside
                className={`model-filters ${filters_open ? 'model-filters-open' : 'model-filters-closed'}`}
                style={filters_open && filters_width ? { '--model-filters-width': `${filters_width}px` } : undefined}
                aria-label='Filters'
            >
                <h6 className='model-filters-heading'>
                    <button
                        type='button'
                        className='model-filters-toggle'
                        aria-expanded={filters_open}
                        aria-controls='model-filter-sets'
                        onClick={toggle}
                    >
                        <span className='model-filters-title'>Filters</span>
                        {filters_open ? null : <span className='model-filters-summary'>{summary}</span>}
                    </button>
                </h6>
                {listing ? this.filterSets() : this.pendingFilters()}
                {filters_open
                    ? (
                        <>
                            <div className='model-filters-grip' aria-hidden='true' onPointerDown={this.startDrag} />
                            <button type='button' className='model-filters-fold' aria-label='Collapse the filters' onClick={toggle}>
                                <ChevronLeftIcon fontSize='inherit' />
                            </button>
                        </>
                    ) : null}
            </aside>
        );
    }

    //
    // the sets of filters the column holds once the listing is in: the statuses
    // at the top (#386), as the one set that opens with a row unticked, Retired,
    // a weather model's by its summary once that is in (#370) -- see statusFor.
    // Then from format 14 the categories, in the listing's order (#370), the
    // tasks, in the order of their lists, Home values (#350) and Weather alerts
    // (#370) last, and from format 13 the types of model, in the listing's order
    // (#365). A category or a type counts the models of it, so one with no
    // category or type, or of one the listing doesn't name, is in no row's
    // count, and no row hides it
    //
    filterSets() {
        const { listing, hidden_categories, hidden_tasks, hidden_types, hidden_statuses } = this.state;
        const { models, tasks } = listing;
        const categories = categoriesOf(listing);
        const types = typesOf(listing);

        //
        // Behind baseline is offered once the listing carries the trainer's
        // checks, from format 2 on (#263). A listing before then can say of no
        // model that its live version was taken down, and its filters are as
        // they were
        //
        const checked = models.some((model) => model.down || (Array.isArray(model.behind) && model.behind.length));
        const statuses = STATUSES.filter((status) => status.key !== 'down' || checked);

        //
        // a row of a set: its box, its name and its count, and for a category
        // a dot in the color of its badge between the box and the name (#370)
        // -- `dot` the category's id, which names the color, see
        // '.model-filter-dot' in '_model.scss'
        //
        const row = (key, name, count, on, flip, dot = null) => (
            <li key={key}>
                <button type='button' className='model-filter' aria-pressed={on} onClick={flip}>
                    <span className='model-filter-box' aria-hidden='true' />
                    {dot ? <span className={`model-filter-dot model-filter-dot-${dot}`} aria-hidden='true' /> : null}
                    <span className='model-filter-name'>{name}</span>
                    <span className='model-filter-count'>{count}</span>
                </button>
            </li>
        );

        return (
            <div className='model-filter-sets' id='model-filter-sets'>
                <section className='model-filter-set' aria-label='Status'>
                    <h6>Status</h6>
                    <ul>
                        {statuses.map((status) => row(
                            status.key,
                            status.label,
                            models.filter((model) => this.statusFor(model) === status.key).length,
                            !hidden_statuses.includes(status.key),
                            () => this.toggleFilter('hidden_statuses', status.key),
                        ))}
                    </ul>
                </section>
                {categories.length
                    ? (
                        <section className='model-filter-set' aria-label='Category'>
                            <h6>Category</h6>
                            <ul>
                                {categories.map((category) => row(
                                    category.id,
                                    category.name,
                                    models.filter((model) => model.category === category.id).length,
                                    !hidden_categories.includes(category.id),
                                    () => this.toggleFilter('hidden_categories', category.id),
                                    category.id,
                                ))}
                            </ul>
                        </section>
                    ) : null}
                <section className='model-filter-set' aria-label='What it predicts'>
                    <h6>What it predicts</h6>
                    <ul>
                        {orderTasks(tasks).map((task) => row(
                            task.id,
                            task.name,
                            models.filter((model) => model.task === task.id).length,
                            !hidden_tasks.includes(task.id),
                            () => this.toggleFilter('hidden_tasks', task.id),
                        ))}
                    </ul>
                </section>
                {types.length
                    ? (
                        <section className='model-filter-set' aria-label='Model type'>
                            <h6>Model type</h6>
                            <ul>
                                {types.map((type) => row(
                                    type.id,
                                    typeName(type),
                                    models.filter((model) => model.type === type.id).length,
                                    !hidden_types.includes(type.id),
                                    () => this.toggleFilter('hidden_types', type.id),
                                ))}
                            </ul>
                        </section>
                    ) : null}
            </div>
        );
    }

    //
    // the two sets before the listing names its tasks (#274), Status first as it
    // stays (#386): each set's heading, a row for each status, whose names never
    // change, with a bar for its count, and a bar for the task. Laid out as the
    // rows are, though not yet controls, so hidden from a screen reader -- see
    // '.model-filter-pending'
    //
    pendingFilters() {
        const row = (key, name, at) => (
            <li key={key}>
                <span className='model-filter model-filter-pending'>
                    <span className='model-filter-box' />
                    <span className='model-filter-name'>{name}</span>
                    <span className='model-filter-count'><PendingBar width='0.6rem' delay={at * STAGGER} /></span>
                </span>
            </li>
        );

        return (
            <div className='model-filter-sets' id='model-filter-sets' aria-hidden='true'>
                <section className='model-filter-set'>
                    <h6>Status</h6>
                    <ul>{STATUSES.map((status, at) => row(status.key, status.label, at))}</ul>
                </section>
                <section className='model-filter-set'>
                    <h6>What it predicts</h6>
                    <ul>{row('task', <PendingBar width='6rem' />, STATUSES.length)}</ul>
                </section>
            </div>
        );
    }

    //
    // over the lists: the comparison, once two models ticked are in it, and
    // until then, how to start or finish one -- each on or under the lists'
    // first line (#306). The comparison is handed the summaries too, as one of
    // Refiner moves models says under its title whose score is over which
    // picks (#376) -- see model/compare-chart.jsx's picksNote -- and one of VIX moves
    // models has a table of past years (#398)
    //
    comparison() {
        const { picked, records, summaries } = this.state;
        const chosen = this.chosen();
        const { compared, tasks, score } = this.comparing(chosen);

        if (compared.length >= 2) {
            //
            // each model in the color it was given when it was ticked, on the hold
            // its list is on (#300) -- or on its task's first, where that hold has
            // none of the score compared on, as Combined has no top 10 (#363)
            //
            const slotOf = (model) => picked.find((each) => each.name === model.name).slot;
            const holdOf = (model) => {
                const task = tasks.find((each) => each.id === model.task);
                const { holds, hold } = this.holdFor(task);

                return heldOut(task, hold).includes(score) ? holds[0].days : hold;
            };

            return (
                <>
                    <Lead />
                    <CompareChart
                        picks={compared.map((model) => ({ model: model, slot: slotOf(model), hold: holdOf(model) }))}
                        records={records}
                        score={score}
                        task={tasks[0]}
                        tasks={tasks}
                        summaries={summaries}
                        onScore={tasks.length > 1 ? (key) => this.setState({ compare_score: key }) : null}
                        onClear={this.clear}
                    />
                </>
            );
        }

        return <Lead hint={hintOf(chosen, compared, tasks)} />;
    }

    //
    // one list per task the filters leave, each sorted, and none for a task
    // they leave no model of. Each under a score picker of its own, of the
    // scores its task has (#279), in the listing's order, Refiner moves after
    // the other daily tasks (#376), Chip equipment moves after it (#393) and VIX
    // moves after those (#398), then Home values (#350), and Weather alerts last
    // (#370). A list shows only the models that have the score and hold it is on
    // (#361)
    //
    groups(shown) {
        const { listing, records, summaries, picked, subscribed } = this.state;
        const { onScore, onHold } = this.props;
        const chosen = this.chosen();
        const comparing = this.comparing(chosen);

        //
        // the axis every row's trend line is drawn on: the last 60 days any of
        // the track records in so far holds -- and apart from it, the last 24
        // months any home-values model's holds, which its rows are drawn on
        // (#350), and the last 52 weeks the trend of any weather model's
        // summary in so far holds, which its rows are drawn on (#370): a weather
        // model's track record is never asked for. A month's row is keyed by
        // its first day, and a week's trend by its Monday, and would otherwise
        // have stood among the days, every daily row's line drawn up to it. Each
        // kept under its period -- see scores.js's periodOf. A refiner model's
        // row draws its summary's trend, a point a scored night, among the days
        // (#376), so the days are those of its trend rather than its record's,
        // the same nights whatever the score its list is on. So does a chip
        // equipment model's (#393), its trend read on the score and the hold its
        // list is on, and a VIX model's (#398)
        //
        const held = { day: {}, month: {}, week: {} };

        listing.models.forEach((model) => {
            const summary = summaries[model.name];
            let rows = records[model.name];

            if (inWeeks(model)) {
                rows = summary && summary.trend;
            } else if (inRefiners(model)) {
                rows = refinerTrend(summary);
            } else if (inChips(model) || inVix(model)) {
                const [task] = tasksOf([model], listing.tasks);

                rows = refinerTrend(summary, columnOf(this.scoreFor(task), this.holdFor(task).hold));
            }

            if (rows) {
                held[periodOf(model)][model.name] = rows;
            }
        });

        const axes = {
            day: recentDays(held.day),
            month: recentDays(held.month, TREND_MONTHS),
            week: recentDays(held.week, TREND_WEEKS),
        };

        return orderTasks(listing.tasks).map((task, index) => {
            const models = shown.filter((model) => model.task === task.id);

            if (!models.length) {
                return null;
            }

            const { holds, hold, empty } = this.holdFor(task);
            const score = this.scoreFor(task);
            const months = inMonths(task);
            const weeks = inWeeks(task);
            const refiners = inRefiners(task);
            const axis = axes[periodOf(task)];
            const listed = models.filter((model) => hasScore(model, score, hold));

            //
            // loss's parts on Loss (#283), and never for a home-values model,
            // whose loss has none (#350): its list lays out a score's row, with
            // the room #350 gives its score for the two simple guesses' lines --
            // see '.model-list-wide' in '_model.scss'. Nor for a weather model,
            // whose loss has none (#370): its list is laid out as Home values',
            // its row with NOAA's line, where its summary has one, over the
            // baseline's. Nor for a model of Option pairs, whose loss has none
            // either (#365): on Loss its list is laid out as on any other score
            // -- see scores.js's showsParts -- nor of Refiner moves, whose loss
            // has none either (#376)
            //
            const parts = showsParts(score, task) && !months && !weeks && !refiners;
            let list = 'model-list';

            if (parts) {
                list = 'model-list model-list-parts';
            } else if (months || weeks) {
                list = 'model-list model-list-wide';
            }

            //
            // a list as #300 lays it out: the task's name over what it predicts,
            // its pickers, a line saying what the hold picked is, and its rows in
            // a box of their own, with no headings over them -- each row's figures
            // say what they are. Weather alerts has one hold, '2w', and so no
            // hold picker: the line under its score picker says what its hold
            // is (#370). A weather model's row is handed its summary, which it
            // draws its trend line and its status from. So has Refiner moves one
            // hold, 20 days, and no hold picker, and no picker of its picks
            // either, which a model's page has (#376): the line under its score
            // picker says what its hold is and what its picks may be, and a
            // refiner model's row is handed its summary, which it draws its trend
            // line from. Chip equipment moves has a hold picker, of its 3 and 5
            // days, and 20 from format 21 on (#395), and the line under it (#393),
            // and its model's row is handed its summary too, which it draws its
            // trend line and counts its buy calls from. So has VIX moves, of 5 days
            // and 20 (#398)
            //
            return (
                <TaskGroup key={task.id} task={task} index={index} count={models.length} listed={listed.length}>
                    <div className='model-controls model-group-controls'>
                        <ScorePicker
                            score={score}
                            onScore={(key) => onScore(task.id, key)}
                            offered={scoresFor(task)}
                            disabled={heldOut(task, hold)}
                        />
                        {weeks || refiners
                            ? null
                            : <HoldPicker hold={hold} onHold={(key) => onHold(task.id, key)} holds={holds} disabled={empty} note={holdNote(task, empty.length > 0)} />}
                    </div>
                    <p className='model-hold-line'>{listLine(task, hold)}</p>
                    {listed.length
                        ? (
                            <div className={list}>
                                <div role='list' aria-label={`${task.name} models`}>
                                    {sortedOn(listed, task, score, hold, records).map((model) => {
                                        const tick = picked.find((each) => each.name === model.name);

                                        return (
                                            <ModelRow
                                                key={model.name}
                                                model={model}
                                                task={task}
                                                score={score}
                                                hold={hold}
                                                rows={records[model.name]}
                                                summary={summaries[model.name]}
                                                axis={axis}
                                                picked={tick ? tick.slot : null}
                                                blocked={compareBlocked(model, chosen, comparing.score, listing.tasks, comparing.compared, listing.models)}
                                                onPick={this.pick}
                                                held={subscribed.includes(model.name)}
                                                parts={parts}
                                                type={modelTypeName(model, listing)}
                                                category={categoryOf(model, listing)}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        ) : <p className='model-status'>{NONE_LISTED}</p>}
                </TaskGroup>
            );
        });
    }

    //
    // the page under its title: a line saying why there is nothing to show, or
    // the filters beside the comparison and the lists
    //
    body() {
        const { listing } = this.state;

        //
        // while the listing is on its way, the page's own shape (#274): the
        // filters, how to start a comparison, and the list with bars where its
        // figures will be -- see model/pending.jsx
        //
        if (listing === undefined) {
            return (
                <div className='model-columns'>
                    {this.filters()}
                    <div className='model-main'>
                        <p className='visually-hidden' role='status'>Loading the models&hellip;</p>
                        <Lead hint={HINT} />
                        <PendingGroup />
                    </div>
                </div>
            );
        }

        if (listing === null) {
            return <p className='model-status model-status-empty'>No models to show yet.</p>;
        }

        if (!listing.models.length) {
            return <p className='model-status model-status-empty'>No models have been published yet.</p>;
        }

        const shown = this.shown();

        return (
            <div className='model-columns'>
                {this.filters()}
                <div className='model-main'>
                    {this.comparison()}
                    {this.groups(shown)}
                    {shown.length ? null : <p className='model-status'>No model matches these filters.</p>}
                </div>
            </div>
        );
    }

    //
    // the models the filters leave: those that none of the four sets hides
    // (#365, #370). The categories and the types unticked are only ever those
    // their sets offer, so neither ever hides a model with no category or type,
    // or one of a category or a type the listing doesn't name -- and before
    // format 14 there is no Category set to untick one. A weather model's
    // status is by its summary, once that is in -- see statusFor
    //
    shown() {
        const { listing, hidden_categories, hidden_tasks, hidden_types, hidden_statuses } = this.state;

        return listing.models.filter((model) => (
            !hidden_categories.includes(model.category)
            && !hidden_tasks.includes(model.task)
            && !hidden_types.includes(model.type)
            && !hidden_statuses.includes(this.statusFor(model))
        ));
    }

    render() {
        const { listing } = this.state;
        let count = '';

        if (listing === null || (listing && !listing.models.length)) {
            count = '0';
        } else if (listing) {
            const shown = this.shown().length;

            count = shown === listing.models.length ? String(shown) : `${shown} of ${listing.models.length}`;
        }

        return (
            <ErrorBoundary FallbackComponent={ErrorFallback}>
                <div className='container model-layout'>
                    <div className='model-intro'>
                        <div className='model-heading'>
                            <h4>Models</h4>
                            <span className='model-count'>{listing === undefined ? <PendingBar width='1rem' /> : count}</span>
                            <div className='api-links model-heading-docs'>
                                <DocsLink size='medium' />
                            </div>
                        </div>
                    </div>
                    {this.body()}
                </div>
            </ErrorBoundary>
        );
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default ModelLayout;
