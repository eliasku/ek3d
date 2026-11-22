import { Texture } from "./Texture";
import { TextureSource } from "./TextureSource";
import { TextureFilter } from "../constants";

export interface FramebufferTextureImage {
  width: number;
  height: number;
}

/**
 * This class can only be used in combination with `copyFramebufferToTexture()` methods
 * of renderers. It extracts the contents of the current bound framebuffer and provides it
 * as a texture for further usage.
 *
 * ```typescript
 * import type { Camera } from 'ek3d/cameras/Camera';
 * import { Vector2 } from 'ek3d/math/Vector2';
 * import type { WebGLRenderer } from 'ek3d/renderers/WebGLRenderer';
 * import type { Scene } from 'ek3d/scenes/Scene';
 * import { FramebufferTexture } from 'ek3d/textures/FramebufferTexture';
 *
 * function copyFrame( renderer: WebGLRenderer, scene: Scene, camera: Camera ) {
 * 	const pixelRatio = renderer.getPixelRatio();
 * 	const textureSize = 128 * pixelRatio;
 * 	const frameTexture = new FramebufferTexture( textureSize, textureSize );
 *
 * 	// Calculate the start position for copying part of the frame data.
 * 	const size = renderer.getDrawingBufferSize( new Vector2() );
 * 	const vector = size.subScalar( textureSize ).multiplyScalar( 0.5 );
 *
 * 	renderer.render( scene, camera );
 *
 * 	// Copy part of the rendered frame into the framebuffer texture.
 * 	renderer.copyFramebufferToTexture( frameTexture, vector );
 * 	return frameTexture;
 * }
 * ```
 *
 */
export class FramebufferTexture extends Texture {
  /**
   * This flag can be used for type testing.
   *
   * @readonly
   * @default true
   */
  isFramebufferTexture: boolean = true;

  /**
   * Constructs a new framebuffer texture.
   *
   * @param [width] - The width of the texture.
   * @param [height] - The height of the texture.
   */
  constructor(width?: number, height?: number) {
    super({ width, height });
    /**
     * How the texture is sampled when a texel covers more than one pixel.
     *
     * Overwritten and set to `TextureFilter.Nearest` by default to disable filtering.
     *
     * @default TextureFilter.Nearest
     */
    this.magFilter = TextureFilter.Nearest;
    /**
     * How the texture is sampled when a texel covers less than one pixel.
     *
     * Overwritten and set to `TextureFilter.Nearest` by default to disable filtering.
     *
     * @default TextureFilter.Nearest
     */
    this.minFilter = TextureFilter.Nearest;
    /**
     * Whether to generate mipmaps (if possible) for a texture.
     *
     * Overwritten and set to `false` by default.
     *
     * @default false
     */
    this.generateMipmaps = false;
    this.needsUpdate = true;
  }
  clone(): FramebufferTexture {
    return new FramebufferTexture().copy(this);
  }
  copy(source: FramebufferTexture & Pick<this, "image" | "mipmaps">): this {
    super.copy(source);
    this.source = new TextureSource(Object.assign({}, source.image));
    return this;
  }

  get image(): FramebufferTextureImage {
    return this.source.data;
  }

  set image(value: FramebufferTextureImage) {
    this.source.data = value;
  }
}
