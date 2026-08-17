import type {
  GridBounds,
  GridPosition
} from "../domain/simulation-model";
import { positionKey } from "../world/world-query";

interface OccupancyEntry {
  readonly anchorKey: string;
  readonly cells: readonly GridPosition[];
}

/**
 * Derived spatial authority for occupied cell -> building anchor resolution.
 * Building instances remain stored exactly once in the anchor-keyed world map.
 */
export class BuildingOccupancyIndex {
  private rows = new Map<number, Map<number, string>>();
  private cellsByAnchor = new Map<
    string,
    readonly GridPosition[]
  >();
  private sortedRowsCache: readonly number[] | null = null;

  anchorKeyAt(position: GridPosition): string | null {
    return this.rows.get(position.y)?.get(position.x) ?? null;
  }

  cellsFor(anchorKey: string): readonly GridPosition[] {
    return this.cellsByAnchor.get(anchorKey) ?? [];
  }

  firstConflict(
    cells: readonly GridPosition[],
    ignoredAnchorKey: string | null = null
  ): GridPosition | null {
    for (const cell of cells) {
      const owner = this.anchorKeyAt(cell);
      if (owner !== null && owner !== ignoredAnchorKey) {
        return { ...cell };
      }
    }
    return null;
  }

  register(
    anchorKey: string,
    cells: readonly GridPosition[]
  ): void {
    this.validateRegistration(anchorKey, cells, false);
    this.commitRegistration(anchorKey, cells);
  }

  replace(
    anchorKey: string,
    cells: readonly GridPosition[]
  ): void {
    if (!this.cellsByAnchor.has(anchorKey)) {
      throw new Error(
        `Cannot replace missing occupancy for ${anchorKey}`
      );
    }
    this.validateRegistration(anchorKey, cells, true);
    this.unregister(anchorKey);
    this.commitRegistration(anchorKey, cells);
  }

  unregister(anchorKey: string): void {
    const cells = this.cellsByAnchor.get(anchorKey);
    if (!cells) return;
    this.cellsByAnchor.delete(anchorKey);
    for (const cell of cells) {
      const row = this.rows.get(cell.y);
      if (!row || row.get(cell.x) !== anchorKey) {
        throw new Error(
          `Stale occupancy at ${positionKey(cell)} for ${anchorKey}`
        );
      }
      row.delete(cell.x);
      if (row.size === 0) {
        this.rows.delete(cell.y);
        this.sortedRowsCache = null;
      }
    }
  }

  rebuild(entries: readonly OccupancyEntry[]): void {
    const replacement = new BuildingOccupancyIndex();
    for (const entry of entries) {
      replacement.register(entry.anchorKey, entry.cells);
    }
    this.rows = replacement.rows;
    this.cellsByAnchor = replacement.cellsByAnchor;
    this.sortedRowsCache = replacement.sortedRowsCache;
  }

  anchorKeysInBounds(bounds: GridBounds): ReadonlySet<string> {
    const anchors = new Set<string>();
    const rows = this.sortedRows();
    let index = lowerBound(rows, bounds.minY);
    while (index < rows.length) {
      const y = rows[index];
      if (y === undefined || y > bounds.maxY) break;
      const row = this.rows.get(y);
      if (!row) {
        throw new Error(`Missing occupancy row ${y}`);
      }
      for (const [x, anchorKey] of row) {
        if (x >= bounds.minX && x <= bounds.maxX) {
          anchors.add(anchorKey);
        }
      }
      index += 1;
    }
    return anchors;
  }

  private validateRegistration(
    anchorKey: string,
    cells: readonly GridPosition[],
    allowExistingAnchor: boolean
  ): void {
    if (
      cells.length === 0 ||
      (!allowExistingAnchor && this.cellsByAnchor.has(anchorKey))
    ) {
      throw new Error(`Invalid occupancy registration ${anchorKey}`);
    }
    const unique = new Set<string>();
    for (const cell of cells) {
      if (
        !Number.isSafeInteger(cell.x) ||
        !Number.isSafeInteger(cell.y)
      ) {
        throw new Error(
          `Unsafe occupancy cell ${positionKey(cell)}`
        );
      }
      const key = positionKey(cell);
      if (unique.has(key)) {
        throw new Error(
          `Duplicate occupancy cell ${key} for ${anchorKey}`
        );
      }
      unique.add(key);
      const owner = this.anchorKeyAt(cell);
      if (owner !== null && owner !== anchorKey) {
        throw new Error(
          `Occupancy conflict at ${key}: ${owner} / ${anchorKey}`
        );
      }
    }
  }

  private commitRegistration(
    anchorKey: string,
    cells: readonly GridPosition[]
  ): void {
    const clonedCells = cells.map((cell) => ({ ...cell }));
    this.cellsByAnchor.set(anchorKey, clonedCells);
    for (const cell of clonedCells) {
      let row = this.rows.get(cell.y);
      if (!row) {
        row = new Map<number, string>();
        this.rows.set(cell.y, row);
        this.sortedRowsCache = null;
      }
      row.set(cell.x, anchorKey);
    }
  }

  private sortedRows(): readonly number[] {
    if (!this.sortedRowsCache) {
      this.sortedRowsCache = [...this.rows.keys()].sort(
        (left, right) => left - right
      );
    }
    return this.sortedRowsCache;
  }
}

function lowerBound(
  values: readonly number[],
  target: number
): number {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    const value = values[middle];
    if (value !== undefined && value < target) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}
