/**
 * ran-key.js: suffix for whether an interval held a run of a series, carried
 *             alongside each chart series.
 *
 * Note: a scaled row carries every series of its stream, so a series the report
 *       had no row of reads 0 there, and so does one whose run worked and found
 *       nothing new. The first is a run that never came, and the second is one
 *       that did, so 'toggleChartScale' in stream.jsx says which beside the
 *       series: 'sec__ran' is true where the report held a row of 'sec' itself
 *       (#382)
 *
 */

const RAN_KEY = '__ran';

export default RAN_KEY;
