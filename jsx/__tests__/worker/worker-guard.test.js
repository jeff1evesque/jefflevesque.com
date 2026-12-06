/**
 * worker-guard.test.js: no worker reaches outside its own function (#346).
 *
 * A worker runs from its exported function's text alone -- see web-worker.js --
 * so the function may use nothing declared beside it. The build makes that easy
 * to break: babel builds a computed key, a spread, a for...of, an array
 * destructured, `typeof x === 'object'` and an import as calls to names it
 * declares at the top of the file. The bls worker's computed key was built as
 * `_defineProperty(...)`, the worker threw before it posted anything, and /data
 * drew no chart for bls, the housing market or the consumer rates.
 *
 * So every worker under import/worker/, found by walking it, is built here as
 * the bundle builds it, and its exported function is read for any name it uses
 * that the built file declares at its top. The five functions the pages send
 * every worker as text are read the same way, as a worker rebuilds each from
 * its text with new Function. WorkerBuilder, web-worker.js, is left out: it
 * runs in the page, not from a Blob.
 *
 * Only the function's own name is allowed. A worker written as
 *
 *     export default function again(n) {...}
 *
 * is built as
 *
 *     exports["default"] = again;
 *     function again(n) {...}
 *
 * which declares `again` at the top of the file. But the Blob runs the
 * function's text as an expression, where `again` names the function itself,
 * so it may call itself by that name.
 *
 * Note: the built text is read, not run, so this holds for every path through
 *       a worker, not only those a test drives. worker-built-text.test.js runs
 *       each data-distribution worker's text on a month like the api's.
 */

import path from 'path';
import { parseSync, traverse, types as t } from '@babel/core';
import { WORKERS, buildWorker, workerFiles } from '../../test-support/built-worker.js';

//
// whether `node` is the default export, `exports["default"]` as babel writes it
//
function isDefaultExport(node) {
    return t.isMemberExpression(node)
        && t.isIdentifier(node.object, { name: 'exports' })
        && (node.computed
            ? t.isStringLiteral(node.property, { value: 'default' })
            : t.isIdentifier(node.property, { name: 'default' }));
}

//
// the function a default export is: written in place, or declared under a name
//
function functionOf(value) {
    if (value.isFunction()) {
        return value;
    }

    const binding = value.isIdentifier() ? value.scope.getBinding(value.node.name) : null;

    if (binding && binding.path.isFunction()) {
        return binding.path;
    }

    if (binding && binding.path.isVariableDeclarator() && binding.path.get('init').isFunction()) {
        return binding.path.get('init');
    }

    return null;
}

/**
 * the names a file's exported function uses that its built file declares at
 * the top, but the function's own: each one a ReferenceError when the function
 * runs from its text. Built from `source` in place of the file where given.
 */
function reachedFor(file, source) {
    const ast = parseSync(buildWorker(file, source), {
        babelrc: false,
        configFile: false,
        sourceType: 'script',
    });
    const exported = [];

    traverse(ast, {
        AssignmentExpression(assignment) {
            const factory = isDefaultExport(assignment.node.left) ? functionOf(assignment.get('right')) : null;

            if (factory) {
                exported.push(factory);
            }
        },
    });

    if (exported.length !== 1) {
        throw new Error(`${file}: built with ${exported.length} exported functions, not one`);
    }

    const [factory] = exported;
    const own = factory.node.id ? factory.node.id.name : null;
    const names = new Set();

    factory.traverse({
        ReferencedIdentifier(reference) {
            const name = reference.node.name;
            const binding = reference.scope.getBinding(name);

            if (binding && binding.scope.path.isProgram() && name !== own) {
                names.add(name);
            }
        },
    });

    return [...names].sort();
}

const FILES = workerFiles();

//
// the five functions data.jsx and stream.jsx send every worker as text, as
// `checkValidInt.toString()` and the like. A worker rebuilds each from its text
// alone, with new Function, so a helper the build writes beside one goes
// missing the same way (#346)
//
const IMPORT = path.join(WORKERS, '..');
const SENT_AS_TEXT = [
    'general/trim-object.js',
    'validator/valid-int.js',
    'validator/valid-object.js',
    'validator/valid-array.js',
    'validator/valid-string.js',
].map((file) => path.join(IMPORT, file));

describe('every worker, built as the bundle builds it', () => {
    it('is found by walking import/worker/, WorkerBuilder left out', () => {
        const names = FILES.map((file) => path.relative(WORKERS, file));

        expect(names).toEqual(expect.arrayContaining([
            'data/distribution/bls.js',
            'data/distribution/sec.js',
            'data/distribution/stock-market.js',
            'data/distribution/us-weather-alert.js',
            'model/report.js',
            'stream/performance.js',
        ]));
        expect(names).not.toContain('web-worker.js');
    });

    it.each(FILES.map((file) => [path.relative(WORKERS, file), file]))(
        '%s uses nothing declared beside its function',
        (name, file) => {
            expect(reachedFor(file)).toEqual([]);
        }
    );
});

describe('every function a worker is sent as text, built as the bundle builds it', () => {
    it.each(SENT_AS_TEXT.map((file) => [path.relative(IMPORT, file), file]))(
        '%s uses nothing declared beside its function',
        (name, file) => {
            expect(reachedFor(file)).toEqual([]);
        }
    );
});

describe('the guard', () => {
    //
    // a worker written each way babel builds into a call outside the function:
    // to a helper babel declares at the top of the file, or to the name an
    // import is bound to. Those names are babel's own and may change with its
    // version, so a case asks only that some are found and that each starts
    // with '_', as every name babel writes does (#346)
    //
    const WRITTEN = path.join(WORKERS, 'written.js');

    function expectBabelNames(names) {
        expect(names.length).toBeGreaterThan(0);
        expect(names.filter((name) => !name.startsWith('_'))).toEqual([]);
    }

    it.each([
        [
            'a computed key',
            'export default () => { self.onmessage = (event) => self.postMessage({[event.data]: 1}); }',
        ],
        [
            'an object spread',
            'export default () => { self.onmessage = (event) => self.postMessage({...event.data}); }',
        ],
        [
            'an array spread',
            'export default () => { self.onmessage = (event) => self.postMessage([...event.data]); }',
        ],
        [
            'an array destructured',
            'export default () => { self.onmessage = (event) => { const [first] = event.data; self.postMessage(first); }; }',
        ],
        [
            'a typeof compared with \'object\'',
            'export default () => { self.onmessage = (event) => self.postMessage(typeof event.data === \'object\'); }',
        ],
        [
            'a for...of',
            'export default () => { self.onmessage = (event) => { for (const row of event.data) { self.postMessage(row); } }; }',
        ],
        [
            'an import',
            'import trim from \'../general/trim-object.js\'; export default () => { self.onmessage = (event) => self.postMessage(trim(event.data)); }',
        ],
    ])('catches %s', (what, source) => {
        expectBabelNames(reachedFor(WRITTEN, source));
    });

    it('catches a constant beside the function, by its own name', () => {
        expect(reachedFor(
            WRITTEN,
            'const LIMIT = 5; export default () => { self.onmessage = () => self.postMessage(LIMIT); }'
        )).toEqual(['LIMIT']);
    });

    it('catches a validator that compares typeof with \'object\'', () => {
        //
        // valid-object.js as it might be written, built from this text and not
        // from the file. babel builds the typeof as a call to a helper at the
        // top of the file, so the copy a worker rebuilds from its text would
        // throw the first time it ran (#346)
        //
        expectBabelNames(reachedFor(
            path.join(IMPORT, 'validator', 'written.js'),
            'export default function checkValidObject(k, v) { return typeof v === \'object\' && v !== null && k in v; }'
        ));
    });

    it('allows the function its own name, and a key set on its own line', () => {
        expect(reachedFor(WRITTEN, 'export default function again(n) { return n > 0 ? again(n - 1) : n; }')).toEqual([]);
        expect(reachedFor(
            WRITTEN,
            'export default () => { self.onmessage = (event) => { const record = {}; record[event.data] = 1; self.postMessage(record); }; }'
        )).toEqual([]);
    });
});
