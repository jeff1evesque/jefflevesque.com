/**
 * bls.js: web-worker for data-distribution
 *
 */

export default () => {
    self.onmessage = (event) => {
        const {
            item,
            stringifiedTrim,
            stringifiedCheckValidInt,
            stringifiedCheckValidObject,
            stringifiedCheckValidArray,
            stringifiedCheckValidString
        } = event.data;

        {/*

            web-worker cannot accept functions as postMessage arguments:

              - https://stackoverflow.com/a/47804656

        */}

        const trim = new Function(`return ${stringifiedTrim}`)();
        const checkValidInt = new Function(`return ${stringifiedCheckValidInt}`)();
        const checkValidObject = new Function(`return ${stringifiedCheckValidObject}`)();
        const checkValidArray = new Function(`return ${stringifiedCheckValidArray}`)();
        const checkValidString = new Function(`return ${stringifiedCheckValidString}`)();

        if (
            checkValidObject('data-distribution', item)
            && Array.isArray(item['data-distribution'])
        ) {
            var total_records = 0;
            var data_reformat = {};
            const selected_stream = 'stream' in item && item.stream ? item.stream : null;
            const selected_source = 'source' in item && item.source ? item.source : null;

            {/*

                the datasets that answer in this shape, a row per 'category' and
                'series' with its 'total_records': bls, and the housing market,
                consumer rates (#344) and daily closes (#397), which answer as bls
                does. Named here rather than imported, since a worker is handed its
                source as text and cannot reach the page's modules

            */}
            const shaped = ['bls', 'housing', 'rates', 'daily-close'];

            {/*

                aggregate on 'series' (x-axis) and stack/color by 'category'; a single
                month often returns just one category, so keying the x-axis on category
                collapsed the whole chart into one fat rainbow-striped bar. placing the
                varying 'series' on the x-axis yields one readable bar per series instead.

                rates is the other way round: a bar per source, its 'category', stacked
                by feed, its 'series' -- five bars rather than seven, each a source's
                feeds together (#344). Housing keeps bls's: its category is always
                'housing', so every bar is one feed in one color. So do the daily
                closes, a bar per price, their category always 'close' (#397)

            */}
            const aggregate_key = selected_stream === 'rates' ? 'category' : 'series';
            const stack_key = aggregate_key === 'series' ? 'category' : 'series';

            if (shaped.includes(selected_stream)) {
                // Result intentionally discarded: the callback below populates
                // data_reformat by side effect, so the call must still run.
                item['data-distribution'].map(v => {
                    if (
                        'total_records' in v
                        && checkValidInt(v.total_records)
                    ) {
                        total_records += parseInt(v.total_records);
                    }

                    if (
                        aggregate_key in v
                        && trim(v[aggregate_key]) in data_reformat
                        && checkValidString(v[aggregate_key])
                        && stack_key in v
                        && checkValidString(v[stack_key])
                        && 'total_records' in v
                        && checkValidInt(v.total_records)
                    ) {
                        {/*

                            merge objects from array of objects having common aggregate field

                              - https://stackoverflow.com/a/33850667
                              - https://stackoverflow.com/a/73835290

                        */}

                        //
                        // the key is set on its own line, here and below, rather than
                        // as {[aggregate_key]: ...}: babel builds that with a helper at
                        // the top of the file, which a worker, run from its function's
                        // text alone, does not have -- see web-worker.js (#346)
                        //
                        let record = {};
                        record[aggregate_key] = trim(v[aggregate_key]);
                        record[trim(v[stack_key])] = parseInt(v.total_records);
                        data_reformat[trim(v[aggregate_key])] = Object.assign(
                            data_reformat[trim(v[aggregate_key])],
                            record
                        );
                    } else if (
                        aggregate_key in v
                        && checkValidString(v[aggregate_key])
                        && stack_key in v
                        && checkValidString(v[stack_key])
                        && 'total_records' in v
                        && checkValidInt(v.total_records)
                    ) {
                        let record = {};
                        record[aggregate_key] = trim(v[aggregate_key]);
                        record[trim(v[stack_key])] = parseInt(v.total_records);
                        data_reformat[trim(v[aggregate_key])] = record;
                    } else {
                        console.log(`Error: ${selected_stream}-distribution ${JSON.stringify(v)} not correct format`);
                    }
                });

                const data_distribution = Object.assign(
                    [],
                    Object.keys(data_reformat).map(function(k) { return data_reformat[k]})
                );

                var detail = {
                    'aggregate_key': aggregate_key,
                    'records': total_records,
                    'data_distribution': data_distribution,
                    'selected_source': selected_source,
                    'selected_stream': selected_stream
                };
            } else {
                console.log(`Error (postMessage): selected_stream=${selected_stream} NOT valid`);
                var detail = null;
            }

            self.postMessage(detail);
        }

        if (
            checkValidObject('partition', item)
            && checkValidArray(item.partition)
            && item.partition.length > 0
        ) {
            const count = item.partition.reduce(function(previous, current) {
                return previous + (Number(current.count) || 0);
            }, 0);

            const selected_stream = 'stream' in item && item.stream ? item.stream : null;
            self.postMessage({'count': count, 'selected_stream': selected_stream});
        }
    };
}
