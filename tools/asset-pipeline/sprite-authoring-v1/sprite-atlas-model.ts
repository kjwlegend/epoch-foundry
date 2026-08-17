import type { SpriteDensity, SpriteEdgeMode } from "./sprite-authoring-model";

export interface SpriteRaster {
  readonly frameId: string;
  readonly atlasGroup: string;
  readonly density: SpriteDensity;
  readonly width: number;
  readonly height: number;
  readonly edgeMode: SpriteEdgeMode;
  readonly rgba: Uint8Array;
}

export interface PackedSpriteFrame {
  readonly frameId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly outerX: number;
  readonly outerY: number;
  readonly outerWidth: number;
  readonly outerHeight: number;
}

export interface PackedSpriteAtlas {
  readonly atlasGroup: string;
  readonly density: SpriteDensity;
  readonly width: number;
  readonly height: number;
  readonly padding: number;
  readonly extrusion: number;
  readonly rgba: Uint8Array;
  readonly frames: readonly PackedSpriteFrame[];
}

