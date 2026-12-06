/**
 * built-worker.js: a web-worker as the bundle builds it, run from its text
 * alone (#346).
 *
 * WorkerBuilder -- see web-worker.js -- takes a worker's exported function and
 * runs its TEXT from a Blob, as `(${text})()`. Anything the function reaches for
 * outside itself is not there when it runs, a helper the build writes at the top
 * of the file included. A test that imports a worker and calls the function
 * cannot see that, as the helper is still beside it.
 *
 * So this builds a worker file with the project's own babel config, and runs
 * the exported function's text in a context of its own, holding nothing but
 * the language's built-ins, `self` and `console`. The page's names, such as
 * window, document or localStorage, are not there, as they are not in a
 * worker, and nor are jest's: a worker that reaches for one fails here as it
 * would in the browser.
 *
 * Note: the file is built as CommonJS, so that it can be run here to take the
 *       function's text. babel-loader keeps the bundle's ES modules instead,
 *       but writes the same helpers at the top of the file, so a worker
 *       reaches for the same names either way.
 *
 * Note: runBuilt expects a worker that sets `self.onmessage` and posts
 *       synchronously: a handler set any other way, or an answer posted later,
 *       is not seen.
 *
 * Note: the file is built here rather than imported, so under coverage it
 *       carries none of istanbul's counters, and a test of its text runs with
 *       coverage on as with it off.
 *
 * Note: outside __tests__, so jest does not collect it as a suite, and outside
 *       import/, so it is never instrumented -- as validator-source.js is.
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { transformSync } from '@babel/core';

//
// the project, whose .babelrc babel finds from each file it builds, and its
// workers
//
const ROOT = path.join(__dirname, '..');

export const WORKERS = path.join(ROOT, 'import', 'worker');

//
// WorkerBuilder itself, which runs in the page rather than from a Blob
//
const BUILDER = path.join(WORKERS, 'web-worker.js');

/**
 * every worker in `dir` or below it, by its full path, in order: each .js or
 * .jsx file but WorkerBuilder.
 */
export function workerFiles(dir = WORKERS) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            return workerFiles(file);
        }

        return /\.jsx?$/.test(entry.name) && file !== BUILDER ? [file] : [];
    }).sort();
}

/**
 * a worker file built with the project's babel config, as CommonJS -- see the
 * note above -- from the file, or from `source` given in its place.
 */
export function buildWorker(file, source = fs.readFileSync(file, 'utf8')) {
    return transformSync(source, { filename: file, cwd: ROOT }).code;
}

/**
 * the text of a worker's exported function as built, which is what
 * WorkerBuilder hands the Blob.
 */
export function builtText(file) {
    const built = { exports: {} };

    new Function('module', 'exports', 'require', buildWorker(file))(built, built.exports, () => {
        throw new Error(`${file}: a worker runs from its text alone, and can require nothing`);
    });

    return built.exports.default.toString();
}

/**
 * every answer a worker posts for one message, run as the Blob runs it: from
 * its built text alone, in a context holding nothing but the language's
 * built-ins, `self` and `console`.
 */
export function runBuilt(file, data) {
    const posted = [];
    const self = { postMessage: (answer) => posted.push(answer) };

    vm.runInNewContext(`(${builtText(file)})()`, { self: self, console: console });
    self.onmessage({ data: data });

    return posted;
}
