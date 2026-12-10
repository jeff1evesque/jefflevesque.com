import { hasWebGL } from '../../import/general/webgl';

describe('hasWebGL', () => {
    let getContext;

    beforeEach(() => {
        window.WebGLRenderingContext = function WebGLRenderingContext() {};
        getContext = jest.spyOn(window.HTMLCanvasElement.prototype, 'getContext');
    });

    afterEach(() => {
        getContext.mockRestore();
        delete window.WebGLRenderingContext;
    });

    // answers a context only for the kinds named
    const offering = (kinds, context = {}) => {
        getContext.mockImplementation((kind) => (kinds.includes(kind) ? context : null));
    };

    it('is false, without making a canvas context, where there is no WebGLRenderingContext', () => {
        delete window.WebGLRenderingContext;

        expect(hasWebGL()).toBe(false);
        expect(getContext).not.toHaveBeenCalled();
    });

    it('is true when webgl2 is offered', () => {
        offering(['webgl2']);

        expect(hasWebGL()).toBe(true);
        expect(getContext).toHaveBeenCalledTimes(1);
        expect(getContext).toHaveBeenCalledWith('webgl2');
    });

    it('is true when only webgl is offered', () => {
        offering(['webgl']);

        expect(hasWebGL()).toBe(true);
        expect(getContext.mock.calls.map((c) => c[0])).toEqual(['webgl2', 'webgl']);
    });

    it('is true when only experimental-webgl is offered', () => {
        offering(['experimental-webgl']);

        expect(hasWebGL()).toBe(true);
        expect(getContext.mock.calls.map((c) => c[0])).toEqual(['webgl2', 'webgl', 'experimental-webgl']);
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
