/**
 *
 * react-force-graph-3d stand-in, for tests only.
 *
 * The real package cannot be loaded by jest. It ships ES modules only, as does
 * three.js under it, and jest loads what is under node_modules as CommonJS --
 * a suite importing the 3D view fails with 'Cannot use import statement outside
 * a module'. Nor could it draw here if it loaded: jsdom has no WebGL. This is
 * mapped in over it by 'moduleNameMapper' in jest.config.js.
 *
 * It does by hand the parts of the real component a suite needs to hold the 3D
 * view (graph-3d.jsx) to:
 *
 *   - keeps the props it was last handed, so a suite can call what the library
 *     would -- onNodeClick, onNodeHover, onBackgroundClick, onEngineStop -- and
 *     read the accessors it would read: linkColor, linkWidth,
 *     linkDirectionalParticles and the rest
 *   - calls nodeThreeObject for each node it holds no object for, a moment
 *     after it is handed a graph, as the library does -- and for every node
 *     again when it is handed a different function, since the library clears
 *     every node object then -- so the spheres a view makes are there to read
 *   - binds every method the real component binds to its ref, each a jest.fn.
 *     The scene, camera, controls and renderer they hand out are plain objects
 *     a suite can read, and d3Force keeps the forces it is given
 *   - hands a force the nodes it lays out, as d3 does: through the force's
 *     `initialize`, if it has one, as the force is given and again whenever
 *     the graph changes
 *   - holds the library's own layout in the scene, as the library does -- a
 *     three.js object among the others there -- with the two methods of it a
 *     view reaches for: d3AlphaTarget, which keeps the target it is set to, and
 *     resetCountdown, each a jest.fn
 *
 * What it does NOT do is lay anything out, draw, or dispose of anything. The
 * real library lets go of its own objects as it drops them, and a suite here
 * reads what the VIEW let go of. A node's position is the suite's to set.
 *
 * latestGraph() is the instance mounted last: what it was handed (`props`),
 * what it holds (`objects`, node -> the object made for it, and `forces`), and
 * what it hands out (`scene`, `camera`, `controls`, `renderer`, and `methods`,
 * which is what the ref holds). `layout` is the layout in its scene, and
 * `layout.alphaTarget` the target it was last set to.
 *
 * Note: the library makes its objects outside React, a moment after it is
 *       handed a graph, so a view's frames can come before them. holdObjects
 *       keeps a suite's stand-in from making any until it calls digest().
 *
 */

import React, { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { jest } from '@jest/globals';

//
// the methods the real component binds to its ref, in its own order -- see
// methodNames in react-force-graph-3d's dist. Every one is here, so a view that
// calls one this does not know of fails the way it would against the library.
//
const METHODS = [
    'emitParticle',
    'd3Force',
    'd3ReheatSimulation',
    'stopAnimation',
    'pauseAnimation',
    'resumeAnimation',
    'cameraPosition',
    'zoomToFit',
    'getGraphBbox',
    'screen2GraphCoords',
    'graph2ScreenCoords',
    'postProcessingComposer',
    'lights',
    'scene',
    'camera',
    'renderer',
    'controls',
    'refresh',
];

let latest = null;
let held = false;

/**
 * the stand-in mounted last, or null before any has been.
 */
export function latestGraph() {
    return latest;
}

/**
 * whether stand-ins make no objects until a suite calls their digest(). Off
 * unless a suite turns it on, and back off for the next suite's sake.
 */
export function holdObjects(hold) {
    held = hold;
}

// the nodes the stand-in was last handed, for a force to be given
function nodesOf(graph) {
    return graph.props.graphData ? graph.props.graphData.nodes : [];
}

function standIn() {
    const graph = {
        props: {},
        objects: new Map(),
        forces: new Map(),
        made: null,
    };

    //
    // the library's layout, in its scene: three-forcegraph's object, whose
    // setters hand back the object itself, so calls chain as they do there
    //
    const layout = {
        type: 'Group',
        alphaTarget: 0,
    };

    layout.d3AlphaTarget = jest.fn((target) => {
        if (target === undefined) {
            return layout.alphaTarget;
        }

        layout.alphaTarget = target;

        return layout;
    });
    layout.resetCountdown = jest.fn(() => layout);
    graph.layout = layout;

    const children = [layout];

    graph.scene = {
        children: children,
        add: jest.fn((object) => {
            children.push(object);
        }),
        remove: jest.fn((object) => {
            const at = children.indexOf(object);

            if (at !== -1) {
                children.splice(at, 1);
            }
        }),
        updateMatrixWorld: jest.fn(),
    };

    //
    // looking down its own z, as the library's starts: its right is x, its up y,
    // and its back -- from what it looks at, toward it -- z. At three's own
    // field of view, which the library keeps, 50 degrees from the frame's top to
    // its bottom. updateMatrixWorld, which three's camera works its matrix out
    // with, leaves the matrix as a suite set it.
    //
    graph.camera = {
        fov: 50,
        matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
        updateMatrixWorld: jest.fn(),
    };

    // OrbitControls' own defaults
    graph.controls = { autoRotate: false, autoRotateSpeed: 2 };

    graph.renderer = {
        domElement: null,
        dispose: jest.fn(),
        forceContextLoss: jest.fn(),
    };

    // each returns the instance, as the library's setters do
    const methods = {};

    METHODS.forEach((name) => {
        methods[name] = jest.fn(() => methods);
    });

    methods.scene.mockImplementation(() => graph.scene);
    methods.camera.mockImplementation(() => graph.camera);
    methods.controls.mockImplementation(() => graph.controls);
    methods.renderer.mockImplementation(() => graph.renderer);

    methods.d3Force.mockImplementation((name, force) => {
        if (force === undefined) {
            return graph.forces.get(name);
        }
        if (force === null) {
            graph.forces.delete(name);
        } else {
            graph.forces.set(name, force);

            if (force.initialize) {
                force.initialize(nodesOf(graph));
            }
        }

        return methods;
    });

    //
    // a projection a suite can work out by hand: the scene's middle at the
    // canvas's, a unit a pixel, and up the screen as y grows
    //
    methods.graph2ScreenCoords.mockImplementation((x, y) => ({
        x: (graph.props.width / 2) + x,
        y: (graph.props.height / 2) - y,
    }));

    //
    // the library's digest of its nodes: an object for each node without one,
    // from nodeThreeObject; none for a node it no longer holds; and every one
    // made again for a different nodeThreeObject
    //
    graph.digest = () => {
        const { graphData, nodeThreeObject } = graph.props;
        const nodes = graphData ? graphData.nodes : [];

        if (nodeThreeObject !== graph.made) {
            graph.objects.clear();
            graph.made = nodeThreeObject;
        }

        graph.objects.forEach((object, node) => {
            if (!nodes.includes(node)) {
                graph.objects.delete(node);
            }
        });

        nodes.forEach((node) => {
            if (nodeThreeObject && !graph.objects.has(node)) {
                graph.objects.set(node, nodeThreeObject(node));
            }
        });
    };

    graph.methods = methods;

    return graph;
}

const ForceGraph3D = forwardRef(function ForceGraph3D(props, ref) {
    const instance = useRef(null);
    const canvas = useRef(null);

    if (instance.current === null) {
        instance.current = standIn();
    }

    const graph = instance.current;

    useLayoutEffect(() => {
        graph.props = props;
        graph.renderer.domElement = canvas.current;
        latest = graph;
    });

    useEffect(() => {
        if (!held) {
            graph.digest();
        }
    }, [props.graphData, props.nodeThreeObject]);

    // a new graph's nodes, handed to every force that takes them, as d3 does
    useEffect(() => {
        graph.forces.forEach((force) => {
            if (force.initialize) {
                force.initialize(nodesOf(graph));
            }
        });
    }, [props.graphData]);

    useImperativeHandle(ref, () => graph.methods, [graph]);

    return (
        <div className='force-graph-3d-stand-in'>
            <canvas ref={canvas} />
        </div>
    );
});

ForceGraph3D.displayName = 'ForceGraph3D';

export default ForceGraph3D;
