import { Vector2 } from "../../../../math/Vector2";
import { Vector3 } from "../../../../math/Vector3";
import { Triangle } from "../../../../math/Triangle";
import type { BufferGeometry } from "../../../../core/BufferGeometry";
import type { BufferAttribute } from "../../../../core/BufferAttribute";
import type { InterleavedBufferAttribute } from "../../../../core/InterleavedBufferAttribute";

type Attribute = BufferAttribute | InterleavedBufferAttribute;

export interface HitTriangleFace {
  a: number;
  b: number;
  c: number;
  materialIndex: number;
  normal: Vector3;
}

export interface HitTriangleInfo {
  face: HitTriangleFace;
  uv: Vector2 | null;
  barycoord: Vector3;
}

// sets the vertices of triangle `tri` with the 3 vertices after i
export function setTriangle(tri: Triangle, i: number, index: BufferAttribute | null, pos: Attribute) {
  const ta = tri.a;
  const tb = tri.b;
  const tc = tri.c;

  let i0 = i;
  let i1 = i + 1;
  let i2 = i + 2;
  if (index) {
    i0 = index.getX(i0);
    i1 = index.getX(i1);
    i2 = index.getX(i2);
  }

  ta.x = pos.getX(i0);
  ta.y = pos.getY(i0);
  ta.z = pos.getZ(i0);

  tb.x = pos.getX(i1);
  tb.y = pos.getY(i1);
  tb.z = pos.getZ(i1);

  tc.x = pos.getX(i2);
  tc.y = pos.getY(i2);
  tc.z = pos.getZ(i2);
}

const tempV1 = /* @__PURE__ */ new Vector3();
const tempV2 = /* @__PURE__ */ new Vector3();
const tempV3 = /* @__PURE__ */ new Vector3();
const tempUV1 = /* @__PURE__ */ new Vector2();
const tempUV2 = /* @__PURE__ */ new Vector2();
const tempUV3 = /* @__PURE__ */ new Vector2();

/**
 * Computes hit-point information for a point on a triangle within a `BufferGeometry`. Returns
 * the face vertex indices, face normal, material index, UV coordinates, and barycentric coordinates.
 * Useful for retrieving detailed hit data after a call to `MeshBVH.closestPointToPoint` or
 * `MeshBVH.closestPointToGeometry`.
 *
 */
export function getTriangleHitPointInfo(
  point: Vector3,
  geometry: BufferGeometry,
  triangleIndex: number,
  target?: { face?: Partial<HitTriangleFace>; uv?: Vector2 | null; barycoord?: Vector3 },
): HitTriangleInfo {
  const indices = geometry.getIndex()!.array;
  const positions = geometry.getAttribute("position") as Attribute;
  const uvs = geometry.getAttribute("uv") as Attribute | undefined;

  const a = indices[triangleIndex * 3];
  const b = indices[triangleIndex * 3 + 1];
  const c = indices[triangleIndex * 3 + 2];

  tempV1.fromBufferAttribute(positions, a);
  tempV2.fromBufferAttribute(positions, b);
  tempV3.fromBufferAttribute(positions, c);

  // find the associated material index
  let materialIndex = 0;
  const groups = geometry.groups;
  const firstVertexIndex = triangleIndex * 3;
  for (let i = 0, l = groups.length; i < l; i++) {
    const group = groups[i];
    const { start, count } = group;
    if (firstVertexIndex >= start && firstVertexIndex < start + count) {
      materialIndex = group.materialIndex;
      break;
    }
  }

  // extract barycoord
  const barycoord = target && target.barycoord ? target.barycoord : new Vector3();
  Triangle.getBarycoord(point, tempV1, tempV2, tempV3, barycoord);

  // extract uvs
  let uv = null;
  if (uvs) {
    tempUV1.fromBufferAttribute(uvs, a);
    tempUV2.fromBufferAttribute(uvs, b);
    tempUV3.fromBufferAttribute(uvs, c);

    if (target && target.uv) uv = target.uv;
    else uv = new Vector2();

    Triangle.getInterpolation(point, tempV1, tempV2, tempV3, tempUV1, tempUV2, tempUV3, uv);
  }

  // adjust the provided target or create a new one
  if (target) {
    if (!target.face) target.face = {};
    target.face.a = a;
    target.face.b = b;
    target.face.c = c;
    target.face.materialIndex = materialIndex;
    if (!target.face.normal) target.face.normal = new Vector3();
    Triangle.getNormal(tempV1, tempV2, tempV3, target.face.normal);

    if (uv) target.uv = uv;
    target.barycoord = barycoord;

    return target as HitTriangleInfo;
  } else {
    return {
      face: {
        a: a,
        b: b,
        c: c,
        materialIndex: materialIndex,
        normal: Triangle.getNormal(tempV1, tempV2, tempV3, new Vector3()),
      },
      uv: uv,
      barycoord: barycoord,
    };
  }
}
