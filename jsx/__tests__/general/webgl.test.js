import { hasWebGL } from '../../import/general/webgl';

describe('hasWebGL', () => {
    let getContext;

    beforeEach(() => {
        window.WebGL2RenderingContext = function WebGL2RenderingContext() {};
        getContext = jest.spyOn(window.HTMLCanvasElement.prototype, 'getContext');
    });

    afterEach(() => {
        getContext.mockRestore();
        delete window.WebGL2RenderingContext;
        delete window.WebGLRenderingContext;
    });

    // answers a context only for the kinds named
    const offering = (kinds, context = {}) => {
        getContext.mockImplementation((kind) => (kinds.includes(kind) ? context : null));
    };

    it('is false, without making a canvas context, where there is no WebGL2RenderingContext', () => {
        delete window.WebGL2RenderingContext;

        expect(hasWebGL()).toBe(false);
        expect(getContext).not.toHaveBeenCalled();
    });

    it('is false, without making a canvas context, where only WebGL 1 is known', () => {
        delete window.WebGL2RenderingContext;
        window.WebGLRenderingContext = function WebGLRenderingContext() {};

        expect(hasWebGL()).toBe(false);
        expect(getContext).not.toHaveBeenCalled();
    });

    it('is true when webgl2 is offered', () => {
        offering(['webgl2']);

        expect(hasWebGL()).toBe(true);
        expect(getContext).toHaveBeenCalledTimes(1);
        expect(getContext).toHaveBeenCalledWith('webgl2');
    });

    it('is false when only webgl or experimental-webgl is offered, asking for neither', () => {
        offering(['webgl', 'experimental-webgl']);

        expect(hasWebGL()).toBe(false);
        expect(getContext.mock.calls.map((c) => c[0])).toEqual(['webgl2']);
    });

    it('is false when no context is offered', () => {
        offering([]);

        expect(hasWebGL()).toBe(false);
    });

    it('is false when asking throws', () => {
        getContext.mockImplementation(() => {
            throw new Error('blocked');
        });

        expect(hasWebGL()).toBe(false);
    });

    it('lets the context go when it can', () => {
        const loseContext = jest.fn();
        const getExtension = jest.fn(() => ({ loseContext }));
        offering(['webgl2'], { getExtension });

        expect(hasWebGL()).toBe(true);
        expect(getExtension).toHaveBeenCalledWith('WEBGL_lose_context');
        expect(loseContext).toHaveBeenCalledTimes(1);
    });

    it('is still true when the context has no lose-context extension', () => {
        offering(['webgl2'], { getExtension: () => null });

        expect(hasWebGL()).toBe(true);
    });

    it('is still true when the context cannot be asked for extensions', () => {
        offering(['webgl2'], {});

        expect(hasWebGL()).toBe(true);
    });
});
