/**
 * header-menu.jsx: anonymous users.
 *
 * Note: this script implements jsx (reactjs) syntax.
 */

import React, { Component } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import MenuIcon from '@mui/icons-material/Menu';
import { Link, useLocation } from 'react-router-dom'
import { HomeBrand } from './menu-items/home.jsx';
import { SiteLinks, SiteList } from './site-pages.jsx';
import ThemeToggle from './theme-toggle.jsx';
import LoginLinkState from '../redux/container/login-link.jsx';
import RegisterLinkState from '../redux/container/register-link.jsx';
import { Navbar, Nav } from 'react-bootstrap';
import { BreakpointRender } from 'rearm/lib/Breakpoint';
import { breakpoints } from '../general/breakpoints.js';
import PropTypes from 'prop-types';

//
// the account buttons, less the one for the page on screen (#179). The sign-in
// and sign-up pages wear the site's own header, and a button to the page the
// reader is on would lead nowhere -- as their own bare headers left it out.
//
function onSignIn(pathname) {
    return pathname === '/login';
}

function onSignUp(pathname) {
    return pathname === '/register';
}

/**
 * the wide header's 'Log in' and 'Sign up', less the one for the page on
 * screen. A function component beside the class, because it reads the address,
 * and react-router's hooks cannot be called from a class.
 */
function AccountLinks() {
    const pathname = useLocation().pathname;

    return (
        <>
            {onSignIn(pathname) ? null : <LoginLinkState />}
            {onSignUp(pathname) ? null : <RegisterLinkState />}
        </>
    );
}

/**
 * the phone's menu, opened from the bar (#173): a panel dropped over the page,
 * with the list of pages in it -- see SiteList in site-pages.jsx. The page on
 * screen is a green band across the panel, as the phone's way back to every
 * stream is green. 'Log in' and 'Sign up' are the wide header's two buttons, at
 * its foot (#380), and the round arrow /graph and /data fold with sits on its
 * bottom edge.
 *
 * Every way out of it -- a pick, either button, the arrow -- goes through
 * 'onClose', so the page the reader lands on is never covered by the menu. The
 * button for the page on screen is left out, and the one left spans the menu
 * (#179).
 *
 * Note: a function component beside the class, as AccountLinks is, because it
 *       reads the address.
 */
function PhoneMenu({ onClose }) {
    const pathname = useLocation().pathname;

    return (
        <nav className='phone-menu' aria-label='Site'>
            <SiteList onPick={onClose} />
            <div className='phone-menu-actions'>
                {onSignIn(pathname) ? null : <Link to='/login' className='btn' onClick={onClose}>Log in</Link>}
                {onSignUp(pathname) ? null : <Link to='/register' className='btn btn-primary' onClick={onClose}>Sign up</Link>}
            </div>
            <button type='button' className='phone-menu-fold' aria-label='Close the menu' onClick={onClose}>
                <ExpandLessIcon fontSize='inherit' />
            </button>
        </nav>
    );
}

PhoneMenu.propTypes = {
    onClose: PropTypes.func.isRequired,
};

class HeaderMenu extends Component {
    // prob validation: static method, similar to class A {}; A.b = {};
    constructor(props) {
        super(props);

        //
        // whether the phone's menu is open: held here rather than left to the
        // navbar, so a pick, the arrow on the menu's foot and a tap on the
        // dimmed page can all close it, and the bar's button can show which it
        // will do
        //
        this.state = { menu_open: false };
        this.toggleMenu = this.toggleMenu.bind(this);
        this.closeMenu = this.closeMenu.bind(this);
    }

    toggleMenu(open) {
        this.setState({ menu_open: open });
    }

    closeMenu() {
        this.setState({ menu_open: false });
    }

    showDesktopHeader() {
        return (
            <Navbar collapseOnSelect expand='lg' className='main-navigation menu-home-desktop'>
                <div className='row main-navigation-row'>
                    <div className='col-sm-2 home'>
                        <Navbar.Brand><HomeBrand /></Navbar.Brand>
                    </div>
                    <div className='col'>
                        <div className='row'>
                            <div className='col'>
                                <Nav>
                                    <SiteLinks />
                                </Nav>
                            </div>
                            {/*

                                from 992px up, only as wide as its buttons, so
                                the links beside it stay on one line (#378). On
                                a narrower window it keeps to 5/12 of the row:
                                under 768px its buttons wrap to fit that, and
                                the links need the room.

                            */}
                            <div className='col-sm-5 col-lg-auto'>
                                <ThemeToggle />
                                <AccountLinks />
                            </div>
                        </div>
                    </div>
                </div>
            </Navbar>
        )
    }

    //
    // the phone's header (#173): the page's own color, as the wide one is, with
    // the house, the theme's switch, and the button that opens the menu. The
    // menu drops over the page from under it -- see PhoneMenu -- with the page
    // dimmed behind it, and a tap on the dimmed page closes it.
    //
    showMobileHeader() {
        const open = this.state.menu_open;

        return (
            <Navbar
                expand='lg'
                expanded={open}
                onToggle={this.toggleMenu}
                className='main-navigation menu-home menu-home-mobile phone-header'
            >
                <Navbar.Brand><HomeBrand /></Navbar.Brand>
                {/*

                    on the bar itself, beside the button that opens the menu,
                    rather than in the menu. A reader changes it on the page
                    they are reading, and should not have to open a menu that
                    covers the page to do it.

                */}
                <ThemeToggle className='theme-toggle-phone' />
                {/*

                    its name says what a press will do. react-bootstrap takes
                    the name as 'label', and writes it over an 'aria-label'

                */}
                <Navbar.Toggle
                    aria-controls='phone-menu'
                    label={open ? 'Close the menu' : 'Open the menu'}
                    className='phone-menu-toggle'
                >
                    {open ? <CloseIcon fontSize='inherit' /> : <MenuIcon fontSize='inherit' />}
                </Navbar.Toggle>
                {/*

                    the page under the open menu, dimmed. Not a button of its
                    own: the menu's arrow and the bar's button are the ways out
                    a keyboard and a screen reader are given, and this is only
                    the tap a finger reaches for

                */}
                {open
                    ? <div className='phone-menu-scrim' aria-hidden='true' onClick={this.closeMenu} />
                    : null}
                <Navbar.Collapse id='phone-menu'>
                    <PhoneMenu onClose={this.closeMenu} />
                </Navbar.Collapse>
            </Navbar>
        )
    }
    renderContent() {
        const desktopMenu = this.showDesktopHeader();
        const mobileMenu = this.showMobileHeader();

        //
        // the same header on every page, the sign-in and sign-up pages among
        // them (#179). Those wore bare headers of their own -- a house and the
        // theme's switch, with no bar, no menu and no sections -- picked by the
        // 'layout' a page set as it mounted
        //
        return (
            <BreakpointRender
                breakpoints={breakpoints}
                type='viewport'
            >
                {bp => ( bp.isGt('small') ? desktopMenu : mobileMenu )}
            </BreakpointRender>
        );
    }
    // display result
    render() {
        const selectedContent = this.renderContent();
        return (selectedContent);
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default HeaderMenu;
