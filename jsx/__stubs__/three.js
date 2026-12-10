/**
 *
 * three.js stand-in, for tests only.
 *
 * three ships ES modules only. Its CommonJS entry, build/three.cjs, is itself a
 * require() of the ES module build, which jest cannot load from node_modules:
 * a suite importing the 3D view fails with 'Cannot use import statement outside
 * a module'. jsdom has no WebGL for it to draw with either. This is mapped in
 * over it by 'moduleNameMapper' in jest.config.js.
 *
 * It is the handful of classes the 3D view (graph-3d.jsx) builds its scene from,
 * holding what they are made with as three's do -- a geometry its parameters, a
 * material its colors and opacity, an object its position, rotation and scale --
 * so a suite can read a sphere's radius or a material's color:
 *
 *   - a Color keeps whatever it was last set to, as `value`, rather than parsing
 *     it, so a suite compares it with the string the view was handed
 *   - every geometry's and material's dispose is a jest.fn, so a suite can ask
 *     whether the view let go of it
 *
 * Note: no renderer, scene or camera. The library makes those, and the library
 *       is stood in for whole -- see react-force-graph-3d.jsx.
 *
 */

import { jest } from '@jest/globals';

export class Color {
    constructor(value) {
        this.value = value;
    }

    set(value) {
        this.value = value;

        return this;
    }
}

export class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    setScalar(scalar) {
        this.x = scalar;
        this.y = scalar;
        this.z = scalar;

        return this;
    }

    // a column of a 4x4 matrix, which three keeps column by column
    setFromMatrixColumn(matrix, index) {
        const at = index * 4;

        this.x = matrix.elements[at];
        this.y = matrix.elements[at + 1];
        this.z = matrix.elements[at + 2];

        return this;
    }
}

export class Euler {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }
}

export class Object3D {
    constructor() {
        this.position = new Vector3();
        this.rotation = new Euler();
        this.scale = new Vector3(1, 1, 1);
    }
}

export class BufferAttribute {
    constructor(array, itemSize) {
        this.array = array;
        this.itemSize = itemSize;
        this.count = array.length / itemSize;
    }
}

export class BufferGeometry {
    constructor() {
        this.type = 'BufferGeometry';
        this.attributes = {};
        this.dispose = jest.fn();
    }

    setAttribute(name, attribute) {
        this.attributes[name] = attribute;

        return this;
    }

    getAttribute(name) {
        return this.attributes[name];
    }
}

export class SphereGeometry extends BufferGeometry {
    constructor(radius = 1, widthSegments = 32, heightSegments = 16) {
        super();

        this.type = 'SphereGeometry';
        this.parameters = {
            radius: radius,
            widthSegments: widthSegments,
            heightSegments: heightSegments,
        };
    }
}

export class Material {
    constructor() {
        this.type = 'Material';
        this.transparent = false;
        this.opacity = 1;
        this.dispose = jest.fn();
    }

    // as three's: a color is set onto the material's own Color, and anything
    // else is assigned
    setValues(values) {
        Object.keys(values).forEach((key) => {
            if (this[key] instanceof Color) {
                this[key].set(values[key]);
            } else {
                this[key] = values[key];
            }
        });
    }
}

export class MeshLambertMaterial extends Material {
    constructor(parameters = {}) {
        super();

        this.type = 'MeshLambertMaterial';
        this.color = new Color('#ffffff');
        this.emissive = new Color('#000000');
        this.emissiveIntensity = 1;
        this.setValues(parameters);
    }
}

export class PointsMaterial extends Material {
    constructor(parameters = {}) {
        super();

        this.type = 'PointsMaterial';
        this.color = new Color('#ffffff');
        this.size = 1;
        this.sizeAttenuation = true;
        this.setValues(parameters);
    }
}

export class Mesh extends Object3D {
    constructor(geometry = new BufferGeometry(), material = new MeshLambertMaterial()) {
        super();

        this.type = 'Mesh';
        this.geometry = geometry;
        this.material = material;
    }
}

export class Points extends Object3D {
    constructor(geometry = new BufferGeometry(), material = new PointsMaterial()) {
        super();

        this.type = 'Points';
        this.geometry = geometry;
        this.material = material;
    }
}
