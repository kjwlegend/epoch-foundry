export type EraId = `era.${string}`;
export type ItemId = `item.${string}`;

export interface GridPosition {
  readonly x: number;
  readonly y: number;
}

export interface GridBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}
