/**
 * site-pages.jsx: the site's pages, as both headers link to them (#380).
 *
 * The signed-out header, header-menu.jsx, and the signed-in one, user-menu.jsx,
 * have the same pages in the same order: a row of links on a wide screen, and a
 * list in the menu a narrow one folds them into. Each header lays them out in
 * its own colors -- see '_navigation_anonymous.scss' and
 * '_navigation_authenticated.scss'.
 *
 * Note: this script implements jsx (reactjs) syntax.
 */

import React from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NavDropdown } from 'react-bootstrap';
import PropTypes from 'prop-types';

//
// the Graph section, which is two pages: the published PyG build a graph neural
// network trains on, and a day of the query tables an LLM's retrieval step reads.
// Named for what each graph is FOR, in the builder's own split, so neither name
// asks a reader to know what PyG is.
//
// Note: '/graph' keeps its address, so every link to a build keeps working. See
//       main-route.jsx for why '/graph/retrieval' is never read as one.
//
const GRAPH_PAGES = [
    { to: '/graph', label: 'Training Graph' },
    { to: '/graph/retrieval', label: 'Retrieval Graph' },
];

//
// which of the two an address is on, or null for neither. '/graph/<id>' is the
// Training graph opened on one build, so it counts as '/graph'.
//
function graphPage(pathname) {
    if (/^\/graph\/retrieval(\/|$)/.test(pathname)) {
        return '/graph/retrieval';
    }

    return /^\/graph(\/|$)/.test(pathname) ? '/graph' : null;
}

//
// every page in one list, in the order the wide row gives them (#173). The Graph
// section's two pages are entries of their own, with no heading over them, since
// each name already says it is a graph.
//
const PAGES = [
    { to: '/stream', label: 'Stream' },
    { to: '/data', label: 'Data' },
    ...GRAPH_PAGES,
    { to: '/model', label: 'Model' },
    { to: '/services', label: 'Services' },
];

//
// which of them an address is on, or null for none: the Graph section's own
// rule for its two pages, and otherwise the page the address starts with -- so
// a stream's alarm page, '/stream/<stream>/alarm', is on Stream.
//
function sitePage(pathname) {
    const graph = graphPage(pathname);

    if (graph) {
        return graph;
    }

    const page = PAGES.find(
        (entry) => pathname === entry.to || pathname.startsWith(`${entry.to}/`)
    );

    return page ? page.to : null;
}

/**
 * the Graph section on a wide screen: a pill like the ones beside it, opening
 * onto the two pages.
 *
 * Its entries go through the router, as the pills beside it do. The toggle is
 * marked active on either page, and each entry on its own, for the reason a
 * NavLink marks itself -- the header says where the reader is.
 *
 * Note: a function component, because it reads the address, and react-router's
 *       hooks cannot be called from a class, as each header is. A NavLink cannot
 *       say it either: '/graph' is a prefix of '/graph/retrieval', so the
 *       Training graph's entry would light on both pages.
 */
function GraphMenu() {
    const current = graphPage(useLocation().pathname);

    return (
        <NavDropdown
            id='graph-nav-dropdown'
            className='main-navigation-dropdown'
            title='Graph'
            active={Boolean(current)}
        >
            {GRAPH_PAGES.map((page) => (
                <NavDropdown.Item key={page.to} as={Link} to={page.to} active={current === page.to}>
                    {page.label}
                </NavDropdown.Item>
            ))}
        </NavDropdown>
    );
}

/**
 * the wide row: the five sections, a rule between each and the next.
 */
export function SiteLinks() {
    return (
        <div>
            {/*

                ordered the way the data moves: ingested, then stored, then built
                into a graph, then modeled. Services comes last, since it isn't
                part of that (#378).

            */}
            <span className='border-oval-radius'>
                <NavLink className='main-navigation-large' to='/stream'>Stream</NavLink>
            </span>
            <span className='horizontal-spacer'>|</span>
            <span className='border-oval-radius'>
                <NavLink className='main-navigation-large' to='/data'>Data</NavLink>
            </span>
            <span className='horizontal-spacer'>|</span>
            <span className='border-oval-radius'>
                <GraphMenu />
            </span>
            <span className='horizontal-spacer'>|</span>
            <span className='border-oval-radius'>
                <NavLink className='main-navigation-large' to='/model'>Model</NavLink>
            </span>
            <span className='horizontal-spacer'>|</span>
            <span className='border-oval-radius'>
                <NavLink className='main-navigation-large' to='/services'>Services</NavLink>
            </span>
        </div>
    );
}

/**
 * the folded menu's list: one row per page, each ending in the arrow a row that
 * goes somewhere ends in on /stream's list, with the page on screen marked.
 *
 * Note: 'onPick' is each header's way to close its menu. A row calls it whichever
 *       page it goes to, the one on screen among them, so the page the reader
 *       lands on is never under the menu.
 */
export function SiteList({ onPick }) {
    const current = sitePage(useLocation().pathname);

    return PAGES.map((page) => (
        <Link
            key={page.to}
            to={page.to}
            className={current === page.to ? 'phone-menu-link active' : 'phone-menu-link'}
            aria-current={current === page.to ? 'page' : undefined}
            onClick={onPick}
        >
            <span>{page.label}</span>
            <ChevronRightIcon className='phone-menu-arrow' fontSize='inherit' aria-hidden='true' />
        </Link>
    ));
}

SiteList.propTypes = {
    onPick: PropTypes.func.isRequired,
};

export default SiteLinks;
