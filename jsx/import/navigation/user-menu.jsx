/**
 * user-menu.jsx: menu for logged-in, and anonymous users.
 *
 * The header links to the site's pages as the signed-out one does (#380) -- see
 * site-pages.jsx. On a wide screen they are a row on the bar, after the house. On
 * a phone or a tablet they are a list, over the reader's own menu, behind the
 * bar's button.
 *
 * The menu under a signed-in reader's name links to each options model's picks,
 * under an "Option picks" heading (#290): one item for every options model the
 * model api's listing has that is still trained, by its name, so one added or
 * retired comes or goes on its own. The picks are for signed-in readers, and this
 * menu is drawn only for them. From format 13 each option-pairs model's pairs
 * follow them under the same heading (#365), by the same rule.
 *
 * Note: this script implements jsx (reactjs) syntax.
 */

import Auth from '@aws-amplify/auth';
import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { Navbar, Nav, NavDropdown } from 'react-bootstrap';
import { BreakpointRender } from 'rearm/lib/Breakpoint';
import SvgUser from '../svg/svg-user.jsx';
import { HomeBrand } from './menu-items/home.jsx';
import { SiteLinks, SiteList } from './site-pages.jsx';
import ThemeToggle from './theme-toggle.jsx';
import setLogoutState from '../redux/action/logout.jsx';
import { breakpoints } from '../general/breakpoints.js';
import { loadListing } from '../layout/model/source.js';
import { inPairs, statusOf, tradesOptions } from '../layout/model/scores.js';

/**
 * the options models whose picks the menu links to (#290): every one the listing
 * has that is still trained and not taken down, by name. A model taken down
 * makes no picks, and its last ones are not this night's (#295). None where the
 * listing could not be had.
 */
export function pickModels(listing) {
    if (!listing) {
        return [];
    }

    return listing.models
        .filter((model) => statusOf(model) !== 'retired' && statusOf(model) !== 'down'
            && tradesOptions(listing.tasks.find((task) => task.id === model.task) || { id: model.task }))
        .map((model) => model.name)
        .sort();
}

/**
 * the option-pairs models whose pairs the menu links to (#365), after the options
 * models' picks: every one the listing has that is still trained and not taken
 * down, by name, as pickModels names those -- the formula, tables-pairs, among
 * them, as it picks its pairs as the other two do. An option-pairs model is no
 * options model to tradesOptions, so pickModels never names one. None where the
 * listing could not be had.
 */
export function pairModels(listing) {
    if (!listing) {
        return [];
    }

    return listing.models
        .filter((model) => statusOf(model) !== 'retired' && statusOf(model) !== 'down' && inPairs(model))
        .map((model) => model.name)
        .sort();
}

class UserMenu extends Component {
    // prob validation: static method, similar to class A {}; A.b = {};
    static propTypes = {
        dispatchLogout: PropTypes.func,
        history: PropTypes.shape({
            push: PropTypes.func.isRequired,
        }),
        location: PropTypes.shape({
            pathname: PropTypes.string.isRequired,
        }),
        user: PropTypes.shape({
            name: PropTypes.string.isRequired,
        }),
    }

    constructor(props) {
      //
      // @super is required when constructor defined
      // @props argument is fed into super, only if 'this.props' used in constructor
      // @this.props, works throughout class, regardless of above 'props' argument
      //     - requires callback to be binded to 'this'
      //
        super(props);
        this.state = {
            ajax_done_error: null,
            ajax_fail_error: null,
            // the options models whose picks the menu links to (#290): none
            // until the listing names them
            pick_models: [],
            // the option-pairs models whose pairs it links to after them
            // (#365), the same
            pair_models: [],
            // whether the menu behind the bar's button is open: held here
            // rather than left to the navbar, so a pick from the list of pages
            // can close it (#380)
            menu_open: false,
        };

      // bind allows 'this' object reference
        this.handleClick = this.handleClick.bind(this);
        this.toggleMenu = this.toggleMenu.bind(this);
        this.closeMenu = this.closeMenu.bind(this);
        this.render = this.render.bind(this);
    }

    componentDidMount() {
        this.alive = true;

        //
        // the options models, for the links to their picks (#290), and the
        // option-pairs models, for the links to their pairs (#365): asked once,
        // when the menu is first drawn
        //
        loadListing().then((listing) => {
            if (this.alive) {
                this.setState({ pick_models: pickModels(listing), pair_models: pairModels(listing) });
            }
        });
    }

    componentWillUnmount() {
        this.alive = false;
    }

    toggleMenu(open) {
        this.setState({ menu_open: open });
    }

    closeMenu() {
        this.setState({ menu_open: false });
    }

    //
    // the links to each options model's picks (#290), then to each option-pairs
    // model's pairs (#365), under their heading and after a rule, and on a
    // phone's menu, which has no rule before signing out, `closed` with one after
    // them too. Nothing until the listing names one
    //
    optionPicks(closed = false) {
        const names = this.state.pick_models;
        const pairs = this.state.pair_models;

        if (!names.length && !pairs.length) {
            return null;
        }

        return [
            <NavDropdown.Divider key='picks-rule' />,
            <NavDropdown.Header key='picks-heading'>Option picks</NavDropdown.Header>,
        ].concat(
            names.map((name) => (
                <NavDropdown.Item key={`picks-${name}`} href={`/model/${encodeURIComponent(name)}/picks`}>{name}</NavDropdown.Item>
            )),
            pairs.map((name) => (
                <NavDropdown.Item key={`pairs-${name}`} href={`/model/${encodeURIComponent(name)}/pairs`}>{name}</NavDropdown.Item>
            )),
            closed ? [<NavDropdown.Divider key='picks-end' />] : [],
        );
    }

    async handleClick(event) {
        {/*

            Note: allow override '/logout' with '/login' via window.location.href

        */}

        event.preventDefault();

        const action = setLogoutState();
        this.props.dispatchLogout(action);
        sessionStorage.removeItem('username');

        try {
            await Auth.signOut();
            window.location.href = '/login';
        } catch (error) {
            console.log('error signing out: ', error);
        }
    }

    getCurrentUser() {
        if (
            this.props &&
            this.props.user &&
            !!this.props.user.name &&
            this.props.user.name != 'anonymous'
        ) {
            var user = this.props.user.name;
        }
        else {
            var user = 'anonymous';
        }

        return user;
    }

    showDesktopUserDropdown() {
        const user = this.getCurrentUser();

        return (
            <Navbar.Collapse className='justify-content-end'>
                <Nav className='site-links'>
                    <SiteLinks />
                </Nav>
                <ThemeToggle className='theme-toggle-bar' />
                <Nav>
                    <NavDropdown
                        className='svg-dropdown-user'
                        id='basic-nav-dropdown'
                        title={<SvgUser />}
                    >
                        <Nav.Link eventKey='disabled' disabled>{`Welcome ${user}!`}</Nav.Link>
                        <NavDropdown.Divider />
                        <NavDropdown.Item href={`/${user}`}>My Profile</NavDropdown.Item>
                        <NavDropdown.Item href={`/${user}/settings`}>Account Settings</NavDropdown.Item>
                        {this.optionPicks()}
                        <NavDropdown.Divider />
                        <NavDropdown.Item
                            onClick={this.handleClick}
                            href='/logout'
                        >
                            Sign out
                        </NavDropdown.Item>
                    </NavDropdown>
                </Nav>
            </Navbar.Collapse>
        )
    }

    showMobileUserDropdown() {
        const user = this.getCurrentUser();
        const title = (
            <span>
                <span><SvgUser /></span>
                <span className='menu-label'>{user}</span>
            </span>
        );

        return (
            <Navbar.Collapse className='justify-content-end responsive-navbar-nav'>
                <nav className='site-list' aria-label='Site'>
                    <SiteList onPick={this.closeMenu} />
                </nav>
                <Nav>
                    <NavDropdown id='basic-nav-dropdown' title={title}>
                        <NavDropdown.Item href={`/${user}`}>My Profile</NavDropdown.Item>
                        <NavDropdown.Item href={`/${user}/settings`}>Account Settings</NavDropdown.Item>
                        {this.optionPicks(true)}
                        <NavDropdown.Item
                            onClick={this.handleClick}
                            href='/logout'
                        >
                            Sign out
                        </NavDropdown.Item>
                    </NavDropdown>
                </Nav>
            </Navbar.Collapse>
        )
    }

    render() {
        //
        // one width decides both what is on the bar and whether it folds: the
        // one the page's own 'large-viewport' starts at. Bootstrap's 'lg' starts
        // a pixel sooner, so at 992px the bar opened out with a phone's menu on
        // it, and its icons ran off the screen (#380)
        //
        return(
            <BreakpointRender breakpoints={breakpoints} type='viewport'>
                {bp => {
                    const wide = bp.isGt('medium');

                    return (
                        <Navbar
                            collapseOnSelect
                            expand={wide}
                            expanded={this.state.menu_open}
                            onToggle={this.toggleMenu}
                            variant='light'
                        >
                            <Navbar.Brand><HomeBrand /></Navbar.Brand>
                            {/*

                                the theme switch sits on the bar beside the
                                button that opens the menu, where a narrow
                                screen has one. A wide one has no such button,
                                and draws it beside the user's menu instead --
                                see showDesktopUserDropdown.

                            */}
                            {wide ? null : <ThemeToggle className='theme-toggle-bar' />}
                            {wide ? null : <Navbar.Toggle aria-controls='basic-navbar-nav' />}
                            {wide ? this.showDesktopUserDropdown() : this.showMobileUserDropdown()}
                        </Navbar>
                    );
                }}
            </BreakpointRender>
        );
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default UserMenu;
