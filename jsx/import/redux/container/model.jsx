/**
 * model.jsx: redux store for the model pages (#243): /model, each model's own
 * page at /model/:model, an options model's picks at /model/:model/picks
 * (#290), and a home-values model's predictions for every ZIP code at
 * /model/:model/zips (#350). An option pairs model's pairs at
 * /model/:model/pairs (#365) keep nothing here: the page has no hold picker, as
 * its pairs are the same on both holds -- see route/main-route.jsx.
 *
 * The first two share the score their charts and figures show for each task
 * (#279), so a score picked for a task on one is the score the other opens on
 * for it. tables-gnn-prices' page alone has a pick of its own, kept by the
 * model's name (#361) -- see scores.js's scoreKeeper.
 *
 * A model's own page keeps the hold it shows an options model's track
 * record by, too, and its picks page shares it: a hold picked on either is the
 * one the other opens on. From format 5 a stock model's page keeps it as well,
 * Combined among them (#300), which an options model's page and its picks
 * page, having no Combined, show as 1 day while it is kept. tables-housing's
 * page keeps its month hold there too (#350), and its ZIP page shares it, as
 * the picks page shares an options model's: the ZIP page shows 1 month while
 * the store keeps a hold of days, and the picks page 1 day while it keeps a
 * month's. While it keeps a minute hold, picked on tables-minutes' page (#361),
 * they show 1 month and 1 day too. An option pairs model's page keeps its 20
 * or 30 days there as well (#365), and shows 20 while the store keeps a hold it
 * has none of, as every other model's page shows its first while the store
 * keeps 30: the picks page 1 day, the ZIP page 1 month. The Chip equipment moves
 * model's page keeps its 3 or 5 days there too (#393), and 20 from format 21 on
 * (#395), and shows 3 while the store keeps a hold it has none of. Each of
 * /model's lists keeps a hold of its own, by task, as it keeps its score. That is
 * all the store holds for them: everything else the pages show comes from the
 * model api.
 *
 * Note: this script implements jsx (reactjs) syntax.
 *
 * Note: importing 'named export' (multiple export statements in a module),
 *       requires the object being imported, to be surrounded by { brackets }.
 *
 */

import { connect } from 'react-redux';
import ModelLayout from '../../layout/model.jsx';
import ModelPageRoute from '../../layout/model/model-page.jsx';
import PicksPageRoute from '../../layout/model/picks-page.jsx';
import ZipsPageRoute from '../../layout/model/zips-page.jsx';
import { setModelHold, setModelListHold, setModelScore } from '../action/model.jsx';
import { DEFAULT_HOLD, HOLDS, MONTH_HOLDS, isMonthHold } from '../../layout/model/scores.js';

//
// the scores picked, by task, and by the model's name for tables-gnn-prices'
// page (#361): none until one is, which every other page reads as loss, and that
// one as the size of the move -- see scores.js's chosenScore
//
const scoresOf = (state) => (state && state.model && state.model.scores ? state.model.scores : {});

//
// the hold picked, which a model's page and an options model's picks page
// share. The picks page has no Combined (#300), and shows 1 day while it is
// kept, as it does while a home-values model's month hold is (#350), or
// tables-minutes' minute hold (#361) -- every hold kept by a name -- or an
// option pairs model's 30 days (#365) or the Chip equipment moves model's 3
// (#393): any hold but an options model's three
//
const holdOf = (state) => (state && state.model && state.model.hold ? state.model.hold : DEFAULT_HOLD);
const picksHoldOf = (state) => (HOLDS.some((each) => each.days === holdOf(state)) ? holdOf(state) : DEFAULT_HOLD);

//
// the hold a home-values model's ZIP page shows (#350): the store's while it is
// a month hold, picked on tables-housing's own page or here, and 1 month while
// it is a hold of days, an option pairs model's 30 among them (#365), Combined
// or a hold of minutes, which the ZIP page has none of
//
const zipsHoldOf = (state) => (isMonthHold(holdOf(state)) ? holdOf(state) : MONTH_HOLDS[0].days);

//
// the hold each of /model's lists is on, by task (#300): none until one is
// picked, which a list reads as its first: 1 day, 1 month (#350), 5 minutes
// (#361) or 3 days (#393)
//
const holdsOf = (state) => (state && state.model && state.model.holds ? state.model.holds : {});

// transforms redux state tree to react properties
const mapStateToProps = (state) => ({
    scores: scoresOf(state),
    holds: holdsOf(state),
});

const mapPageStateToProps = (state) => ({
    scores: scoresOf(state),
    hold: holdOf(state),
});

const mapPicksStateToProps = (state) => ({
    hold: picksHoldOf(state),
});

const mapZipsStateToProps = (state) => ({
    hold: zipsHoldOf(state),
});

//
// the picks page's way to pick a hold, and the ZIP page's: the hold is the one
// a model's page keeps
//
const mapPicksDispatchToProps = (dispatch) => ({
    onHold: (hold) => dispatch(setModelHold(hold)),
});

const mapDispatchToProps = (dispatch) => ({
    onScore: (task, score) => dispatch(setModelScore(task, score)),
    onHold: (task, hold) => dispatch(setModelListHold(task, hold)),
});

const mapPageDispatchToProps = (dispatch) => ({
    onScore: (task, score) => dispatch(setModelScore(task, score)),
    onHold: (hold) => dispatch(setModelHold(hold)),
});

// pass selected properties from redux state tree to component
const ModelLayoutState = connect(
    mapStateToProps,
    mapDispatchToProps
)(ModelLayout)

const ModelPageState = connect(
    mapPageStateToProps,
    mapPageDispatchToProps
)(ModelPageRoute)

const ModelPicksState = connect(
    mapPicksStateToProps,
    mapPicksDispatchToProps
)(PicksPageRoute)

const ModelZipsState = connect(
    mapZipsStateToProps,
    mapPicksDispatchToProps
)(ZipsPageRoute)

// indicate which class can be exported, and instantiated via 'require'
export default ModelLayoutState

export {
    ModelPageState,
    ModelPicksState,
    ModelZipsState
}
