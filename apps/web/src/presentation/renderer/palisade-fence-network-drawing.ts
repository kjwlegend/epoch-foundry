import type { BuildingSnapshot } from "@fluxloom/sim";
import { Container, Sprite } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import { SpritePool } from "./sprite-pool";
import {
  projectPalisadeFenceTopology
} from "./palisade-fence-topology";
import type {
  V5PalisadeFenceRuntimeAssetSet
} from "./v5-palisade-fence-runtime-manifest";

/**
 * One SVG identity is selected from the exact four-neighbour mask for every
 * visible fence anchor. Arms overlap the logical cell boundary while the
 * authored center post hides corner and junction seams.
 */
export class PalisadeFenceNetworkLayer {
  readonly container = new Container();
  private readonly sprites = new SpritePool();

  constructor(
    private readonly assets: V5PalisadeFenceRuntimeAssetSet
  ) {
    this.container.label = "palisade-fence-network";
  }

  draw(buildings: readonly BuildingSnapshot[]): void {
    this.clear();
    for (const segment of projectPalisadeFenceTopology(buildings).values()) {
      const asset = this.assets.resolve(segment.connectionMask);
      if (!asset) {
        throw new Error(
          `published palisade fence SVG lacks connection mask ${segment.connectionMask}`
        );
      }
      const sprite = this.sprites.acquire(asset.texture);
      sprite.texture.source.scaleMode = "linear";
      sprite.anchor.set(asset.anchor[0], asset.anchor[1]);
      sprite.position.set(
        segment.position.x * CELL_SIZE,
        segment.position.y * CELL_SIZE
      );
      // Render four pixels beyond the 56 px logical cell. Adjacent vector
      // arms therefore overlap by two pixels per side, eliminating the
      // antialiasing hairline that otherwise appears at corners and joins.
      sprite.width = asset.renderSize[0];
      sprite.height = asset.renderSize[1];
      sprite.label = `palisade-fence-svg-${asset.edgeMask}`;
      this.container.addChild(sprite);
    }
  }

  destroy(): void {
    this.clear();
    this.sprites.destroy();
    this.container.destroy();
  }

  private clear(): void {
    for (const child of this.container.removeChildren()) {
      if (child instanceof Sprite) this.sprites.release(child);
      else child.destroy();
    }
  }
}
