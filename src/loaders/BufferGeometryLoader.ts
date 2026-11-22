import type { LoadingManager } from "./LoadingManager";
import { InstancedInterleavedBuffer } from "../core/InstancedInterleavedBuffer";
import { Sphere } from "../math/Sphere";
import { BufferAttribute } from "../core/BufferAttribute";
import { BufferGeometry } from "../core/BufferGeometry";
import type { GeometryJSON } from "../core/BufferGeometry";
import { FileLoader } from "./FileLoader";
import { Loader } from "./Loader";
import { InstancedBufferGeometry } from "../core/InstancedBufferGeometry";
import { InstancedBufferAttribute } from "../core/InstancedBufferAttribute";
import { InterleavedBufferAttribute } from "../core/InterleavedBufferAttribute";
import { InterleavedBuffer } from "../core/InterleavedBuffer";
import type { InterleavedBufferSerializationData } from "../core/InterleavedBuffer";
import { getTypedArray, error } from "../utils";
/**
 * Class for loading geometries. The files are internally
 * loaded via {@link FileLoader}.
 *
 * ```typescript
 * import { BufferGeometryLoader } from 'ek3d/loaders/BufferGeometryLoader';
 * import { MeshBasicMaterial } from 'ek3d/materials/MeshBasicMaterial';
 * import { Mesh } from 'ek3d/objects/Mesh';
 * import { Scene } from 'ek3d/scenes/Scene';
 *
 * const scene = new Scene();
 * const loader = new BufferGeometryLoader();
 * const geometry = await loader.loadAsync( 'models/json/pressure.json' );
 *
 * const material = new MeshBasicMaterial( { color: 0xF5F5F5 } );
 * const object = new Mesh( geometry, material );
 * scene.add( object );
 * ```
 *
 */
export class BufferGeometryLoader extends Loader<BufferGeometry> {
  /**
   * Constructs a new geometry loader.
   *
   * @param [manager] - The loading manager.
   */
  constructor(manager?: LoadingManager) {
    super(manager);
  }
  /**
   * Starts loading from the given URL and pass the loaded geometry to the `onLoad()` callback.
   *
   * @param url - The path/URL of the file to be loaded. This can also be a data URI.
   * @param onLoad - Executed when the loading process has been finished.
   * @param onProgress - Executed while the loading is in progress.
   * @param onError - Executed when errors occur.
   */
  load(
    url: string,
    onLoad: (value: BufferGeometry) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ) {
    const loader = new FileLoader(this.manager);
    loader.setPriority(this.priority);
    loader.setCache(this.cache);
    loader.setPath(this.path);
    loader.setRequestHeader(this.requestHeader);
    loader.setWithCredentials(this.withCredentials);
    loader.load(
      url,
      (text) => {
        try {
          onLoad(this.parse(JSON.parse(text as string)));
        } catch (e) {
          if (onError) {
            onError(e);
          } else {
            error(e);
          }
          this.manager.itemError(url);
        }
      },
      onProgress,
      onError,
    );
  }
  /**
   * Parses the given JSON object and returns a geometry.
   *
   * Instance counts apply only to instanced geometries; interleaved usage belongs to the shared buffer.
   *
   * @param json - The serialized geometry.
   * @return The parsed geometry.
   */
  parse(json: GeometryJSON): BufferGeometry {
    if (json.type !== undefined && json.type !== "BufferGeometry" && json.type !== "InstancedBufferGeometry")
      throw new Error('BufferGeometryLoader: Unknown geometry type "' + json.type + '".');
    const data = json.data!;
    const interleavedBufferMap: Record<string, InterleavedBuffer> = {};
    const arrayBufferMap: Record<string, ArrayBuffer> = {};
    function getInterleavedBuffer(json: InterleavedBufferSerializationData, uuid: string): InterleavedBuffer {
      if (interleavedBufferMap[uuid] !== undefined) return interleavedBufferMap[uuid];
      const interleavedBuffers = json.interleavedBuffers!;
      const interleavedBuffer = interleavedBuffers[uuid];
      const buffer = getArrayBuffer(json, interleavedBuffer.buffer);
      const array = getTypedArray(interleavedBuffer.type, buffer);
      const ib = interleavedBuffer.isInstancedInterleavedBuffer
        ? new InstancedInterleavedBuffer(array, interleavedBuffer.stride, interleavedBuffer.meshPerAttribute)
        : new InterleavedBuffer(array, interleavedBuffer.stride);
      ib.uuid = interleavedBuffer.uuid;
      if (interleavedBuffer.usage !== undefined) ib.setUsage(interleavedBuffer.usage);
      interleavedBufferMap[uuid] = ib;
      return ib;
    }
    function getArrayBuffer(json: InterleavedBufferSerializationData, uuid: string): ArrayBuffer {
      if (arrayBufferMap[uuid] !== undefined) return arrayBufferMap[uuid];
      const arrayBuffers = json.arrayBuffers!;
      const arrayBuffer = arrayBuffers[uuid];
      const ab = new Uint32Array(arrayBuffer).buffer;
      arrayBufferMap[uuid] = ab;
      return ab;
    }
    const geometry = json.isInstancedBufferGeometry ? new InstancedBufferGeometry() : new BufferGeometry();
    if (geometry instanceof InstancedBufferGeometry && json.instanceCount !== undefined)
      geometry.instanceCount = json.instanceCount;
    const index = data.index;
    if (index !== undefined) {
      const typedArray = getTypedArray(index.type, index.array);
      geometry.setIndex(new BufferAttribute(typedArray, 1));
    }
    const attributes = data.attributes;
    for (const key in attributes) {
      const attribute = attributes[key];
      let bufferAttribute: BufferAttribute | InterleavedBufferAttribute;
      if (attribute.isInterleavedBufferAttribute) {
        const interleavedBuffer = getInterleavedBuffer(data, attribute.data);
        bufferAttribute = new InterleavedBufferAttribute(
          interleavedBuffer,
          attribute.itemSize,
          attribute.offset,
          attribute.normalized,
        );
      } else {
        const typedArray = getTypedArray(attribute.type, attribute.array);
        bufferAttribute = attribute.isInstancedBufferAttribute
          ? new InstancedBufferAttribute(
              typedArray,
              attribute.itemSize,
              attribute.normalized,
              attribute.meshPerAttribute,
            )
          : new BufferAttribute(typedArray, attribute.itemSize, attribute.normalized);
        if (attribute.usage !== undefined) bufferAttribute.setUsage(attribute.usage);
        if (attribute.gpuType !== undefined) bufferAttribute.gpuType = attribute.gpuType;
      }
      if (attribute.name !== undefined) bufferAttribute.name = attribute.name;
      geometry.setAttribute(key, bufferAttribute);
    }
    const morphAttributes = data.morphAttributes;
    if (morphAttributes) {
      for (const key in morphAttributes) {
        const attributeArray = morphAttributes[key];
        const array: (BufferAttribute | InterleavedBufferAttribute)[] = [];
        for (let i = 0, il = attributeArray.length; i < il; i++) {
          const attribute = attributeArray[i];
          let bufferAttribute: BufferAttribute | InterleavedBufferAttribute;
          if (attribute.isInterleavedBufferAttribute) {
            const interleavedBuffer = getInterleavedBuffer(data, attribute.data);
            bufferAttribute = new InterleavedBufferAttribute(
              interleavedBuffer,
              attribute.itemSize,
              attribute.offset,
              attribute.normalized,
            );
          } else {
            const typedArray = getTypedArray(attribute.type, attribute.array);
            bufferAttribute = new BufferAttribute(typedArray, attribute.itemSize, attribute.normalized);
            if (attribute.usage !== undefined) bufferAttribute.setUsage(attribute.usage);
            if (attribute.gpuType !== undefined) bufferAttribute.gpuType = attribute.gpuType;
          }
          if (attribute.name !== undefined) bufferAttribute.name = attribute.name;
          array.push(bufferAttribute);
        }
        geometry.morphAttributes[key] = array;
      }
    }
    const morphTargetsRelative = data.morphTargetsRelative;
    if (morphTargetsRelative) {
      geometry.morphTargetsRelative = true;
    }
    const groups = data.groups || data.drawcalls || data.offsets;
    if (groups !== undefined) {
      for (let i = 0, n = groups.length; i !== n; ++i) {
        const group = groups[i];
        geometry.addGroup(group.start, group.count, group.materialIndex);
      }
    }
    const boundingSphere = data.boundingSphere;
    if (boundingSphere !== undefined) {
      geometry.boundingSphere = new Sphere().fromJSON(boundingSphere);
    }
    if (json.uuid !== undefined) geometry.uuid = json.uuid;
    if (json.name) geometry.name = json.name;
    if (json.userData) geometry.userData = json.userData;
    return geometry;
  }
}
