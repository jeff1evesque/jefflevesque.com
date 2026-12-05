/**
 * housing-sample.js: the housing market dataset's month, as the datalake api
 * answers it, for the bls loader to serve off the network (#344).
 *
 * Note: the housing market dataset answers in the bls dataset's shape -- a row
 *       per category and series -- so it is read by the bls loader and worker
 *       rather than by a copy of either. Only this sample is its own.
 *
 * Note: 'category' is always 'housing', and 'series' is the feed. A row counts
 *       what was stored that month, by the day it was stored, so a feed's first
 *       month holds its whole history and this one only a month's worth. The
 *       numbers are a month's, as the api answered one.
 *
 * Note: 'count' is the feeds with rows that month: all twelve here.
 *
 */

const distribution = `category,series,total_records
    housing,home_value,29820
    housing,home_value_forecast,70176
    housing,for_sale,21564
    housing,asking_price,13604
    housing,price_cuts,13606
    housing,new_listings,13322
    housing,rent,8355
    housing,sale_price,4673
    housing,days_to_pending,3579
    housing,for_sale_weekly,80160
    housing,asking_price_weekly,47632
    housing,price_cuts_weekly,47632
,,`;

const count = `count\n12,,`;

export default { distribution, count };
