/**
 * stream-feed-list.jsx: a stream's feeds, under its bars when it is shown on
 * its own (#344) -- see stream-focus.jsx.
 *
 * A stream whose request answers one series per feed ('Group=feed') lists each
 * feed as a compact row: its name, how often its source posts, when the feed
 * runs, a thin strip of its own bars, and its own Health. The bars are the
 * stream's bars read one series at a time, so a feed's strip lines up with the
 * graph over it, bar for bar.
 *
 * The rows are grouped:
 *
 *   - a stream whose feeds come from more than one source groups them under a
 *     heading per source, named by its role ('Central bank'), never by the
 *     api's code for it -- see SOURCE_LABELS in general/stream-feeds.js;
 *   - a stream with one source groups them by cadence instead: 'Monthly' for
 *     every feed its source posts monthly, or less often, and 'Weekly' for the
 *     rest. Housing's 12 read 9 and 3.
 *
 * A heading is a label, not a row: it has no bars of its own.
 *
 * Note: a table, since every feed has the same five things to say and a
 *       screen reader can then name each cell by its column. Each group is a
 *       '<tbody>' opened by its heading, a 'colgroup' header, and each feed's
 *       name is its row's header.
 *
 * Note: a feed's cadence is how often its source posts new figures, which is
 *       not how often the feed runs: every housing feed runs once a day, to
 *       catch a month's figures the day they are posted. The note over the
 *       table says so, since the two columns otherwise read as a contradiction.
 *
 * Note: what a bar holds, when a finger taps one, is said in a line of the
 *       list's own under the table, as under the graph: the graph's line is a
 *       screen or more above the last feed on a phone.
 */

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { SOURCE_LABELS } from '../../general/stream-feeds.js';
import { StreamBars, StreamReadout } from './stream-rows.jsx';

//
// the columns, in order: the feed's name heads its row, and the rest describe
// it
//
const HEADINGS = ['Feed', 'Cadence', 'Schedule', 'Runs', 'Health'];

//
// a feed's cadence group, for a stream with one source: 'weekly' on its own,
// and every slower cadence -- 'monthly', 'monthly, a month behind' -- as
// 'Monthly', in that order
//
const CADENCES = [
    { key: 'monthly', label: 'Monthly', holds: (cadence) => cadence !== 'weekly' },
    { key: 'weekly', label: 'Weekly', holds: (cadence) => cadence === 'weekly' },
];

//
// a source's heading: the label the page was handed, else the role
// stream-feeds.js names it by, else 'Other' -- never the api's code
//
function sourceLabel(feed) {
    return feed.sourceLabel || SOURCE_LABELS[feed.source] || 'Other';
}

//
// the feeds in their groups, each group's feeds in the order given:
// [{ key, label, feeds }]. Groups with no feeds are left out
//
export function feedGroups(feeds) {
    const sources = new Set(feeds.map((feed) => feed.source));

    if (sources.size > 1) {
        const groups = [];

        for (const feed of feeds) {
            let group = groups.find((g) => g.key === feed.source);

            if (!group) {
                group = { key: feed.source, label: sourceLabel(feed), feeds: [] };
                groups.push(group);
            }

            group.feeds.push(feed);
        }

        return groups;
    }

    return CADENCES
        .map((cadence) => ({
            key: cadence.key,
            label: cadence.label,
            feeds: feeds.filter((feed) => cadence.holds(feed.cadence)),
        }))
        .filter((group) => group.feeds.length > 0);
}

function StreamFeedList({ id, feeds = [], rate, onOpen = null, tone = () => null }) {
    const [pointed, setPointed] = useState(null);

    if (!feeds || feeds.length === 0) {
        return null;
    }

    const title = `${id}-feeds-title`;

    return (
        <section className='stream-feeds' aria-labelledby={title}>
            <h2 className='stream-feeds-title' id={title}>
                Feeds <span className='stream-feeds-count'>{feeds.length}</span>
            </h2>
            <p className='stream-feeds-note'>
                The cadence is how often the source posts new figures; each feed&apos;s bars are its runs.
            </p>
            <table className='stream-feeds-table' aria-labelledby={title}>
                <thead>
                    <tr>
                        {HEADINGS.map((heading) => (
                            <th key={heading} scope='col' className={`stream-feeds-col-${heading.toLowerCase()}`}>
                                {heading}
                            </th>
                        ))}
                    </tr>
                </thead>
                {feedGroups(feeds).map((group) => (
                    <tbody key={group.key} className='stream-feeds-group'>
                        <tr className='stream-feeds-group-row'>
                            <th scope='colgroup' colSpan={HEADINGS.length} className='stream-feeds-group-title'>
                                {group.label}
                                {' '}
                                <span className='stream-feeds-group-count'>{group.feeds.length}</span>
                            </th>
                        </tr>
                        {group.feeds.map((feed) => {
                            const health = feed.figures ? feed.figures.health : null;
                            const look = tone(health);

                            return (
                                <tr key={feed.series} className='stream-feed'>
                                    <th scope='row' className='stream-feed-label'>{feed.label}</th>
                                    <td className='stream-feed-cadence'>{feed.cadence}</td>
                                    <td className='stream-feed-schedule'>{feed.schedule}</td>
                                    <td className='stream-feed-runs'>
                                        <StreamBars
                                            row={{ stream: feed.series, name: feed.label, bars: feed.bars || [] }}
                                            rate={rate}
                                            onPoint={setPointed}
                                            pointed={pointed ? pointed.key : null}
                                            onOpen={onOpen}
                                            className='stream-feed-bars'
                                        />
                                    </td>
                                    <td className={`stream-feed-health${look ? ` stream-focus-figure-${look}` : ''}`}>
                                        {health == null || health === '' ? 'n/a' : health}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                ))}
            </table>
            <StreamReadout pointed={pointed} />
        </section>
    );
}

StreamFeedList.propTypes = {
    //
    // the stream's id, which names the list's heading for the table
    //
    id: PropTypes.string.isRequired,
    //
    // the stream's feeds, as stream.jsx reads each out of its response
    //
    feeds: PropTypes.arrayOf(PropTypes.shape({
        series: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        cadence: PropTypes.string,
        source: PropTypes.string,
        sourceLabel: PropTypes.string,
        schedule: PropTypes.string,
        bars: PropTypes.array,
        figures: PropTypes.shape({
            health: PropTypes.node,
        }),
    })),
    rate: PropTypes.string.isRequired,
    //
    // what a bar opens, as for the graph over the list
    //
    onOpen: PropTypes.func,
    //
    // the color a Health is drawn in, as the last word of its class -- see
    // figureTone in stream-focus.jsx, which this is handed rather than
    // imports, since stream-focus.jsx imports this
    //
    tone: PropTypes.func,
};

export default StreamFeedList;
