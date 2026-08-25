import { Sprite, Texture } from "pixi.js";

const DEFAULT_MAX_RETAINED_SPRITES = 12_000;

/**
 * Renderer-local pool for short-lived world sprites. It deliberately retains
 * textures while the renderer is alive, but never survives renderer.destroy().
 */
export class SpritePool {
  private readonly available: Sprite[] = [];
  private createdCount = 0;

  constructor(
    private readonly maxRetained = DEFAULT_MAX_RETAINED_SPRITES
  ) {}

  acquire(texture: Texture): Sprite {
    const sprite = this.available.pop() ?? this.create(texture);
    sprite.texture = texture;
    sprite.visible = true;
    sprite.renderable = true;
    sprite.alpha = 1;
    sprite.tint = 0xffffff;
    sprite.angle = 0;
    sprite.rotation = 0;
    sprite.scale.set(1);
    sprite.skew.set(0);
    sprite.pivot.set(0);
    sprite.position.set(0);
    sprite.anchor.set(0);
    sprite.label = "";
    sprite.eventMode = "none";
    return sprite;
  }

  release(sprite: Sprite): void {
    sprite.removeFromParent();
    sprite.visible = false;
    sprite.renderable = false;
    sprite.label = "";
    sprite.eventMode = "none";
    if (this.available.length >= this.maxRetained) {
      sprite.destroy();
      return;
    }
    this.available.push(sprite);
  }

  destroy(): void {
    for (const sprite of this.available.splice(0)) sprite.destroy();
  }

  diagnostics(): { readonly created: number; readonly available: number } {
    return {
      created: this.createdCount,
      available: this.available.length
    };
  }

  private create(texture: Texture): Sprite {
    this.createdCount += 1;
    return new Sprite(texture);
  }
}
