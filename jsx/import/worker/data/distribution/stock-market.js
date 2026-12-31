/**
 * stock-market.js: web-worker for data-distribution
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

                the streams this worker reads, by their ids. Written out rather
                than imported from stream-id.js: this function reaches the worker as
                source text (see web-worker.js), where nothing it imports exists.

                the S&P 500 Tickers answer in the Options' columns, a row per
                sector and industry, and are read as they are (#400)

            */}
            const by_sector = ['stock-market', 'stock-tickers'].includes(selected_stream);

            if (by_sector || selected_stream === 'stock-split') {
                // Result intentionally discarded: the callback below populates
                // data_reformat by side effect, so the call must still run.
                item['data-distribution'].map(v => {

                    {/*

                        the bars and the 'Records' figure in the listing come from
                        this one response for one month, so they have to be the same
                        measure: stacking 'total_tickers' put a handful of tickers per
                        industry under a header reporting tens of millions of rows.
                        both sides count total_records now, so the stack sums to the
                        listing. 'total_tickers' stays summed only for stock-split,
                        where a split IS a ticker and the two columns coincide

                    */}
                    if (
                        by_sector
                        && 'total_records' in v
                        && checkValidInt(v.total_records)
                    ) {
                        total_records += parseInt(v.total_records);
                    } else if (
                        selected_stream === 'stock-split'
                        && 'total_tickers' in v
                        && checkValidInt(v.total_tickers)
                    ) {
                        total_records += parseInt(v.total_tickers)
                    }

                    {/*

                        stock-split is keyed by day: the day is the x-axis value,
                        and the tickers that split on it ride along on the record
                        for the tooltip and the list to read. Where the datalake
                        api names each split's company, the day also keeps its
                        sectors apart -- see below (#190)

                    */}
                    if (
                        selected_stream === 'stock-split'
                        && 'split_date' in v
                        && checkValidString(v.split_date)
                        && 'total_tickers' in v
                        && checkValidInt(v.total_tickers)
                    ) {
                        const split_key = `Day ${trim(v.split_date)}`;

                        {/*

                            a day can come in several rows -- a row per sector
                            and industry, once the datalake api names each
                            split's company -- so a day's rows add up: their
                            splits summed and their tickers joined. One row a
                            day, as the api answers today, reads the same (#190)

                        */}
                        let record = data_reformat[split_key] || {'sector': split_key, 'splits': 0};
                        record['splits'] += parseInt(v.total_tickers);

                        if ('tickers' in v && checkValidString(v.tickers)) {
                            record['tickers'] = record['tickers']
                                ? `${record['tickers']}, ${trim(v.tickers)}`
                                : trim(v.tickers);
                        }

                        {/*

                            and an answer with a sector column keeps each of a
                            day's sectors apart, for its bar's bands: their
                            splits and their tickers, the industries of one
                            sector added into it. A split with no company on
                            file is the api's 'other'. An answer without the
                            column carries no sectors, and draws as it did (#190)

                        */}
                        if ('sector' in v) {
                            const named = checkValidString(v.sector) ? trim(v.sector) : '';
                            const sector = named || 'other';
                            const sectors = record['sectors'] || {};
                            const held = sectors[sector] || {'splits': 0};

                            held['splits'] += parseInt(v.total_tickers);

                            if ('tickers' in v && checkValidString(v.tickers)) {
                                held['tickers'] = held['tickers']
                                    ? `${held['tickers']}, ${trim(v.tickers)}`
                                    : trim(v.tickers);
                            }

                            sectors[sector] = held;
                            record['sectors'] = sectors;
                        }

                        data_reformat[split_key] = record;
                    } else if (
                        by_sector
                        && 'sector' in v
                        && trim(v.sector) in data_reformat
                        && checkValidString(v.sector)
                        && 'industry' in v
                        && checkValidString(v.industry)
                        && 'total_records' in v
                        && checkValidInt(v.total_records)
                    ) {
                        {/*

                            merge objects from array of objects having common 'sector' field

                              - https://stackoverflow.com/a/33850667
                              - https://stackoverflow.com/a/73835290

                        */}

                        let record = {'sector': trim(v.sector)};
                        record[trim(v.industry)] = parseInt(v.total_records);
                        data_reformat[trim(v.sector)] = Object.assign(
                            data_reformat[trim(v.sector)],
                            record
                        );
                    } else if (
                        by_sector
                        && 'sector' in v
                        && checkValidString(v.sector)
                        && 'industry' in v
                        && checkValidString(v.industry)
                        && 'total_records' in v
                        && checkValidInt(v.total_records)
                    ) {
                        let record = {'sector': trim(v.sector)};
                        record[trim(v.industry)] = parseInt(v.total_records);
                        data_reformat[trim(v.sector)] = record;
                    } else {
                        console.log(`Error: stock-market-distribution ${JSON.stringify(v)} not correct format`);
                    }
                });

                {/*

                    order is not established here: data.jsx sorts the bars by label
                    with numeric collation before rendering, so any ordering applied
                    to these keys is discarded

                */}
                const data_distribution = Object.assign(
                    [],
                    Object.keys(data_reformat).map(function(k) { return data_reformat[k]})
                );

                var detail = {
                    'aggregate_key': 'sector',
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
