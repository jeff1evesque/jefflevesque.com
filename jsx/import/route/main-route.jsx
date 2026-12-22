/**
 * main-route.jsx: upper level routes.
 *
 * Note: this script implements jsx (reactjs) syntax.
 *
 * Note: importing 'named export' (multiple export statements in a module),
 *       requires the object being imported, to be surrounded by { brackets }.
 *
 */

import React, { Component } from 'react';
import { Routes, Route } from 'react-router-dom';
import LoginLayout from '../layout/login.jsx';
import RegisterLayout from '../layout/register/register.jsx';
import AccountLayout from '../layout/user/account.jsx';
import AccountSettingsLayout from '../layout/user/settings.jsx';
import DataLayoutState from '../redux/container/data/data.jsx';
import StreamLayoutState from '../redux/container/stream/stream.jsx';
import StreamTriggerLayoutState from '../redux/container/stream/trigger/trigger.jsx';
import StreamAlarm from '../layout/stream/alarm.jsx';
import ModelLayoutState, { ModelPageState, ModelPicksState, ModelZipsState } from '../redux/container/model.jsx';
import ModelAlarm from '../layout/model/model-alarm.jsx';
import ModelPairs from '../layout/model/pairs-page.jsx';
import ServicesLayout from '../layout/services.jsx';
import GraphLayout, { RetrievalGraph } from '../layout/graph/graph.jsx';
import HomePageState from '../redux/container/home-page.jsx';
import ForgotPasswordState from '../redux/container/forgot-password.jsx';
import ErrorPage from '../content/error-page.jsx';
import CanonicalStream from './canonical-stream.jsx';
import StreamItem from './stream-item.jsx';

//
// Note: every route that names a stream -- by its path, or by the '?item=' a
//       listing links to -- is wrapped in CanonicalStream, which replaces a url
//       naming the stream by a name it used to go by with the url naming it by
//       its id. A bookmark keeps working, and the page is only handed the id.
//
// Note: '/stream/:stream' is the address the alarm emails link a stream by, and
//       it is sent to the '?item=' that opens the stream on its own -- see
//       stream-item.jsx (#214). The trigger and alarm pages are deeper, and
//       never match it.
//
// Note: '/graph/retrieval' is a static segment, so react-router ranks it above
//       '/graph/:graph' whatever order they are written in, and it is never read
//       as a build id. A build published as 'retrieval' would be shadowed by it,
//       which no build can be: an id is '<dataset>.<YYYY-MM>.<run>.<variant>'.
//
// Note: '/model/:model' is one model's page (#243). '/:user' matches a single
//       segment, so it never takes '/model/<name>', and '/model' itself is a
//       static segment, which react-router ranks above '/:user'. So is
//       '/services' (#378).
//
// Note: '/model/:model/alarm' is a model's alarm page (#255), which its bells
//       and its emails link to. Three segments, so '/:user/settings' never
//       takes it either. Nor '/model/:model/picks', an options model's picks,
//       for signed-in readers (#290), which /model's rows and the menu under a
//       reader's name link to, nor '/model/:model/zips', a home-values model's
//       predictions for every ZIP code, for signed-in readers too (#350), which
//       tables-housing's page links to, nor '/model/:model/pairs', an option
//       pairs model's pairs, for signed-in readers as well (#365), which its row,
//       its page and the menu under a reader's name link to. The pairs page has
//       no hold picker, as its pairs are the same on both holds, so it keeps
//       nothing in the store and is the page itself, as the alarm page is.
//
class MainRoute extends Component {
    render() {
        return (
            <Routes>
                <Route exact path='/' element={<HomePageState />} />
                <Route path='/login' element={<LoginLayout />} />
                <Route path='/logout' element={<LoginLayout />} />
                <Route path='/register' element={<RegisterLayout />} />
                <Route path='/login/reset' element={<ForgotPasswordState />} />
                <Route path='/data' element={<CanonicalStream><DataLayoutState /></CanonicalStream>} />
                <Route path='/:user' element={<AccountLayout />} />
                <Route path='/:user/settings' element={<AccountSettingsLayout />} />
                <Route path='/stream' element={<CanonicalStream><StreamLayoutState /></CanonicalStream>} />
                <Route path='/stream/:stream' element={<StreamItem />} />
                <Route
                    path='/stream/:stream/trigger'
                    element={<CanonicalStream><StreamTriggerLayoutState /></CanonicalStream>}
                />
                <Route
                    path='/stream/:stream/alarm'
                    element={<CanonicalStream><StreamAlarm /></CanonicalStream>}
                />
                <Route path='/model' element={<ModelLayoutState />}/>
                <Route path='/model/:model' element={<ModelPageState />}/>
                <Route path='/model/:model/alarm' element={<ModelAlarm />}/>
                <Route path='/model/:model/picks' element={<ModelPicksState />}/>
                <Route path='/model/:model/zips' element={<ModelZipsState />}/>
                <Route path='/model/:model/pairs' element={<ModelPairs />}/>
                <Route path='/services' element={<ServicesLayout />}/>
                <Route path='/graph' element={<GraphLayout />}/>
                <Route path='/graph/retrieval' element={<RetrievalGraph />}/>
                <Route path='/graph/retrieval/:day' element={<RetrievalGraph />}/>
                <Route path='/graph/:graph' element={<GraphLayout />}/>
                <Route path='/*' element={<ErrorPage />} />
            </Routes>
        );
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default MainRoute;
