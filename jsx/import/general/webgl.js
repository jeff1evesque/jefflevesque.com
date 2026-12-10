/**
 * webgl.js: whether this browser can draw WebGL 2.
 *
 * The graph pages draw their 3D view only where it can be drawn, and stay 2D,
 * with no switch to a view that would show nothing, where it cannot. Asking
 * lives in a module of its own so a suite that does not care can stand it in
 * with jest.mock.
 *
 * Note: WebGL 2 only. three.js, which the 3D view draws with, asks for webgl2
 *       and nothing else. A browser that offers only webgl (or the
 *       experimental-webgl older ones named it) would be shown a switch to a
 *       view that fails -- after fetching three.js to find out.
 *
 * Note: no WebGL2RenderingContext on window answers false before any canvas is
 *       made. That is jsdom, and a browser with WebGL 1 at most. It keeps every
 *       suite that does not stand this module in away from jsdom's getContext,
 *       which logs "Not implemented" and fails the test.
 *
 * Note: the context made to ask is let go at once. A browser caps how many live
 *       WebGL contexts a page may hold, and the 3D view needs one of its own.
 *
 * Note: no caching. The page asks once per mount.
 */

/**
 * whether a WebGL 2 context can be made here.
 */
export function hasWebGL() {
    if (typeof window.WebGL2RenderingContext === 'undefined') {
        return false;
    }

    try {
        const context = document.createElement('canvas').getContext('webgl2');

        if (!context) {
            return false;
        }

        const lose = context.getExtension && context.getExtension('WEBGL_lose_context');

        if (lose) {
            lose.loseContext();
        }

        return true;
    } catch (e) {
        return false;
    }
}
