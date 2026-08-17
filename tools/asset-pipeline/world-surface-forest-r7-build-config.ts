import path from "node:path";
import type { R7Window } from "./world-surface-r7-mosaic";

export interface ForestR7Window extends R7Window {
  readonly id: string;
}

export const FOREST_R7_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r7-candidates/forest-rootmat"
);

export const FOREST_R7_WINDOWS: readonly ForestR7Window[] = [
  { id: "seed-4f524553--origin-x0-y0", seed: 0x4f524553, originCellX: 0, originCellY: 0, widthCells: 64, heightCells: 64 },
  { id: "seed-4f524553--negative-x-173-y-257", seed: 0x4f524553, originCellX: -173, originCellY: -257, widthCells: 64, heightCells: 64 },
  { id: "seed-4f524553--far-x100000-y-100000", seed: 0x4f524553, originCellX: 100_000, originCellY: -100_000, widthCells: 64, heightCells: 64 },
  { id: "seed-524f4f54--origin-x0-y0", seed: 0x524f4f54, originCellX: 0, originCellY: 0, widthCells: 64, heightCells: 64 },
  { id: "seed-524f4f54--negative-x-173-y-257", seed: 0x524f4f54, originCellX: -173, originCellY: -257, widthCells: 64, heightCells: 64 },
  { id: "seed-524f4f54--far-x100000-y-100000", seed: 0x524f4f54, originCellX: 100_000, originCellY: -100_000, widthCells: 64, heightCells: 64 }
];
