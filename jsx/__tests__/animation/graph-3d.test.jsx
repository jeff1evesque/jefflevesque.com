/**
 * graph-3d.test.jsx: the knowledge graph in three dimensions.
 *
 * The library and three.js are stood in for -- see __stubs__/ -- since jest can
 * load neither and jsdom has no WebGL. The stand-in keeps what the view hands
 * it and calls what the library would, so what is held here is the view's side
 * of that conversation.
 *
 * Frames are driven by hand: requestAnimationFrame is replaced by a queue the
 * suite runs at a time it chooses.
 */

import React from 'react';
import { render, act } from '@testing-library/react';

import Graph3D, { sphereRadius } from '../../import/animation/graph-3d.jsx';
// the stand-in, as jest.config.js maps it in
import { latestGraph } from 'react-force-graph-3d';

const uri = (path) => `https://example.com/ontology/${path}`;

const schema = {
    version: '1',
    node_types: {
        bls_A: { count: 100, source_type_uri: uri('bls/A') },
        bls_B: { count: 1000, source_type_uri: uri('bls/B') },
        sec_C: { count: 1, source_type_uri: uri('sec/C') },
    },
    edge_types: {
        ab: { src_type: 'bls_A', dst_type: 'bls_B', relation: 'r1', origin: 'raw', count: 10 },
        ba: { src_type: 'bls_B', dst_type: 'bls_A', relation: 'r2', origin: 'raw', count: 5 },
        bc: { src_type: 'bls_B', dst_type: 'sec_C', relation: 'r3', origin: 'enrichment', count: 2 },
    },
};

let queued;
let asked;

beforeEach(() => {
    queued = new Map();
    asked = 0;
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
        asked += 1;
        queued.set(asked, fn);
        return asked;
    });
    jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        queued.delete(id);
    });
});

afterEach(() => {
    jest.restoreAllMocks();
});

// run every frame asked for, at `ms` on the page's clock
function frames(ms) {
    const due = [...queued.values()];

    queued.clear();
    act(() => {
        due.forEach((fn) => fn(ms));
    });
}

describe('the 3D view', () => {
    it('draws through the library in a frame of its own', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();
        const frame = document.querySelector('.graph-3d-frame');

        expect(frame).not.toBeNull();
        expect(frame.querySelector('canvas')).not.toBeNull();
        expect(graph.props.controlType).toBe('orbit');
        expect(graph.props.showNavInfo).toBe(false);
        expect(graph.props.graphData.nodes.map((n) => n.id)).toEqual(['bls_A', 'bls_B', 'sec_C']);
    });

    it('hands the library one link per pair of types and origin', () => {
        render(<Graph3D data={schema} />);

        expect(latestGraph().props.graphData.links).toEqual([
            { source: 'bls_A', target: 'bls_B', origin: 'raw', count: 15, relations: ['r1', 'r2'] },
            { source: 'bls_B', target: 'sec_C', origin: 'enrichment', count: 2, relations: ['r3'] },
        ]);
    });

    it('makes a sphere for every node, sized by its count, and beats', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        expect(graph.objects.size).toBe(3);
        graph.props.graphData.nodes.forEach((node) => {
            expect(graph.objects.get(node).geometry.parameters.radius).toBe(sphereRadius(node.count));
        });

        frames(1000);

        expect(queued.size).toBe(1);
    });

    it("keeps its renderer through StrictMode's rehearsal", () => {
        //
        // StrictMode unmounts every effect and mounts it again in development.
        // The renderer is let go of only when the view has really gone.
        //
        const { unmount } = render(
            <React.StrictMode>
                <Graph3D data={schema} />
            </React.StrictMode>
        );
        const graph = latestGraph();

        expect(graph.renderer.dispose).not.toHaveBeenCalled();
        expect(graph.methods.pauseAnimation).not.toHaveBeenCalled();
        // the library's own layout, and one dust: the rehearsal's was taken out
        expect(graph.scene.children).toHaveLength(2);
        expect(graph.scene.children).toContain(graph.layout);
        expect(queued.size).toBe(1);

        unmount();

        expect(graph.renderer.dispose).toHaveBeenCalledTimes(1);
        // the dust gone, and the layout left for the library to let go of
        expect(graph.scene.children).toHaveLength(1);
        expect(graph.scene.children[0]).toBe(graph.layout);
    });

    it('lets go of its frames, spheres and renderer when it goes', () => {
        const { unmount } = render(<Graph3D data={schema} />);
        const graph = latestGraph();
        const spheres = [...graph.objects.values()];

        unmount();

        expect(queued.size).toBe(0);
        spheres.forEach((sphere) => {
            expect(sphere.geometry.dispose).toHaveBeenCalled();
            expect(sphere.material.dispose).toHaveBeenCalled();
        });
        expect(graph.renderer.dispose).toHaveBeenCalled();
        expect(graph.renderer.forceContextLoss).toHaveBeenCalled();
    });
});
