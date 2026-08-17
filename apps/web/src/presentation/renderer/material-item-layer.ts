import type { Direction, ItemId } from "@fluxloom/sim";
import { Container, Sprite } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import type {
  MaterialItemWorldAsset,
  MaterialItemWorldAssetSet
} from "./material-item-loader";

export interface MovingMaterialItemDrawCommand {
  readonly key: string | number;
  readonly itemInstanceId: number;
  readonly itemId: ItemId;
  readonly centerX: number;
  readonly centerY: number;
  readonly direction: Direction;
  readonly progress: number;
  /** Uses an exact projected world position for curved belt paths. */
  readonly position?: readonly [number, number];
  readonly alpha?: number;
  readonly scale?: number;
}

export interface MaterialItemLayerDrawResult {
  readonly drawn: number;
  readonly fallback: readonly MovingMaterialItemDrawCommand[];
}

interface SpriteRecord {
  itemId: ItemId;
  readonly sprite: Sprite;
}

/**
 * Standalone candidate layer API. The composition root may mount this later,
 * while today's shared WorldLayers and programmatic item-drawing path remain
 * untouched.
 */
export class MaterialItemMovingLayer {
  readonly container = new Container();
  private readonly records = new Map<string | number, SpriteRecord>();

  constructor(
    private readonly assetSet: MaterialItemWorldAssetSet
  ) {
    this.container.eventMode = "none";
    this.container.label = "material-items-completion-v1";
  }

  draw(
    commands: readonly MovingMaterialItemDrawCommand[]
  ): MaterialItemLayerDrawResult {
    const seen = new Set<string | number>();
    const fallback: MovingMaterialItemDrawCommand[] = [];
    let drawn = 0;
    for (const command of commands) {
      if (seen.has(command.key)) {
        throw new Error(`Duplicate moving material item key: ${String(command.key)}`);
      }
      seen.add(command.key);
      const asset = this.assetSet.assetsByItemId.get(command.itemId);
      if (!asset) {
        this.removeRecord(command.key);
        fallback.push(command);
        continue;
      }
      const record = this.recordFor(command.key, command.itemId, asset);
      updateSprite(record.sprite, asset, command);
      this.container.addChild(record.sprite);
      drawn += 1;
    }
    for (const key of this.records.keys()) {
      if (!seen.has(key)) this.removeRecord(key);
    }
    return { drawn, fallback };
  }

  hasAsset(itemId: ItemId): boolean {
    return this.assetSet.assetsByItemId.has(itemId);
  }

  clear(): void {
    for (const key of [...this.records.keys()]) this.removeRecord(key);
  }

  destroy(): void {
    this.clear();
    this.container.destroy();
  }

  private recordFor(
    key: string | number,
    itemId: ItemId,
    asset: MaterialItemWorldAsset
  ): SpriteRecord {
    const existing = this.records.get(key);
    if (existing) {
      existing.itemId = itemId;
      existing.sprite.texture = asset.texture;
      return existing;
    }
    const record = { itemId, sprite: new Sprite(asset.texture) };
    this.records.set(key, record);
    return record;
  }

  private removeRecord(key: string | number): void {
    const record = this.records.get(key);
    if (!record) return;
    this.records.delete(key);
    this.container.removeChild(record.sprite);
    record.sprite.destroy();
  }
}

export function movingMaterialItemPosition(
  centerX: number,
  centerY: number,
  direction: Direction,
  progress: number
): readonly [number, number] {
  const vectors = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0]
  ] as const;
  const [dx, dy] = vectors[direction];
  const normalizedProgress = Math.max(0, Math.min(1, progress));
  const travel = (normalizedProgress - 0.5) * (CELL_SIZE - 16);
  return [centerX + dx * travel, centerY + dy * travel];
}

function updateSprite(
  sprite: Sprite,
  asset: MaterialItemWorldAsset,
  command: MovingMaterialItemDrawCommand
): void {
  const [x, y] = command.position ?? movingMaterialItemPosition(
    command.centerX,
    command.centerY,
    command.direction,
    command.progress
  );
  sprite.anchor.set(...asset.anchor);
  sprite.position.set(x, y);
  const scale = Math.max(0, Math.min(1, command.scale ?? 1));
  sprite.width = asset.logicalSize[0] * scale;
  sprite.height = asset.logicalSize[1] * scale;
  // Published world-item frames already carry their canonical material art;
  // do not recolor them with the retired procedural palette.
  sprite.tint = 0xffffff;
  sprite.alpha = Math.max(0, Math.min(1, command.alpha ?? 1));
}
