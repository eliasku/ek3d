import { PolyhedronGeometry } from "./PolyhedronGeometry";

export interface IcosahedronGeometryParameters {
  radius: number;
  detail: number;
}

/**
 * A geometry class for representing an icosahedron.
 *
 * ```typescript
 * import { Scene } from 'ek3d/scenes/Scene';
 * import { IcosahedronGeometry } from 'ek3d/geometries/IcosahedronGeometry';
 * import { MeshBasicMaterial } from 'ek3d/materials/MeshBasicMaterial';
 * import { Mesh } from 'ek3d/objects/Mesh';
 *
 * const scene = new Scene();
 *
 * const geometry = new IcosahedronGeometry();
 * const material = new MeshBasicMaterial( { color: 0xffff00 } );
 * const icosahedron = new Mesh( geometry, material );
 * scene.add( icosahedron );
 * ```
 *
 * @demo scenes/geometry-browser.html#IcosahedronGeometry
 */
export class IcosahedronGeometry extends PolyhedronGeometry {
  parameters: IcosahedronGeometryParameters;

  /**
   * Constructs a new icosahedron geometry.
   *
   * @param [radius=1] - Radius of the icosahedron.
   * @param [detail=0] - Setting this to a value greater than `0` adds vertices making it no longer a icosahedron.
   */
  constructor(radius: number = 1, detail: number = 0) {
    const t = (1 + Math.sqrt(5)) / 2;
    const vertices = [
      -1,
      t,
      0,
      1,
      t,
      0,
      -1,
      -t,
      0,
      1,
      -t,
      0,
      0,
      -1,
      t,
      0,
      1,
      t,
      0,
      -1,
      -t,
      0,
      1,
      -t,
      t,
      0,
      -1,
      t,
      0,
      1,
      -t,
      0,
      -1,
      -t,
      0,
      1,
    ];
    const indices = [
      0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4,
      2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
    ];
    super(vertices, indices, radius, detail);
    this.type = "IcosahedronGeometry";
    /**
     * Holds the constructor parameters that have been
     * used to generate the geometry. Any modification
     * after instantiation does not change the geometry.
     *
     */
    this.parameters = {
      radius: radius,
      detail: detail,
    };
  }
  override clone(): IcosahedronGeometry {
    return new IcosahedronGeometry().copy(this);
  }
  /**
   * Factory method for creating an instance of this class from the given
   * JSON object.
   *
   * @param data - A JSON object representing the serialized geometry.
   * @return A new instance.
   */
  static fromJSON(data: Partial<IcosahedronGeometryParameters>): IcosahedronGeometry {
    return new IcosahedronGeometry(data.radius, data.detail);
  }
}
