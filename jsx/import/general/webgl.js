/**
 * webgl.js: whether this browser can draw WebGL.
 *
 * The graph pages draw their 3D view only where it can be drawn, and stay 2D,
 * with no switch to a view that would show nothing, where it cannot. Asking
 * lives in a module of its own so a suite that does not care can stand it in
 * with jest.mock.
 *
 * Note: no WebGLRenderingContext on window answers false before any canvas is
 *       made. That is jsdom, and it keeps every suite that does not stand this
 *       module in away from jsdom's getContext, which logs "Not implemented"
 *       and fails the test.
 *
 * Note: the context made to ask is let go at once. A browser caps how many live
 *       WebGL contexts a page may hold, and the 3D view needs one of its own.
 *
 * Note: no caching. The page asks once per mount.
 */

//
// newest first: a browser that offers webgl2 draws better than one that offers
// only webgl, and experimental-webgl is the name older browsers gave webgl.
//
const KINDS = ['webgl2', 'webgl', 'experimental-webgl'];

/**
 * whether a WebGL context can be made here.
 */
export function hasWebGL() {
    if (typeof window.WebGLRenderingContext === 'undefined') {
        return false;
    }

    try {
        const canvas = document.createElement('canvas');

        for (const kind of KINDS) {
            const context = canvas.getContext(kind);

            if (context) {
                const lose = context.getExtension && context.getExtension('WEBGL_lose_context');

                if (lose) {
                    lose.loseContext();
                }

                return true;
            }
        }

        return false;
    } catch (e) {
        return false;
    }
}
