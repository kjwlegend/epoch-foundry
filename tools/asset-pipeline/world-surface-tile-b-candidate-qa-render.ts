export function renderTileBRepeatedGrid(
  tile: Uint8Array,
  tileSize: number,
  columns: number,
  rows: number
): Uint8Array {
  if (tile.length !== tileSize * tileSize * 3) {
    throw new Error("Tile-B preview bytes do not match tileSize");
  }
  const width = tileSize * columns;
  const output = new Uint8Array(width * tileSize * rows * 3);
  for (let tileY = 0; tileY < rows; tileY += 1) {
    for (let tileX = 0; tileX < columns; tileX += 1) {
      for (let y = 0; y < tileSize; y += 1) {
        const sourceStart = y * tileSize * 3;
        const targetStart =
          ((tileY * tileSize + y) * width + tileX * tileSize) * 3;
        output.set(
          tile.subarray(sourceStart, sourceStart + tileSize * 3),
          targetStart
        );
      }
    }
  }
  return output;
}

export function renderTileBHorizontalStrip(
  tiles: readonly Uint8Array[],
  tileSize: number
): Uint8Array {
  const output = new Uint8Array(tileSize * tiles.length * tileSize * 3);
  const width = tileSize * tiles.length;
  for (let tileIndex = 0; tileIndex < tiles.length; tileIndex += 1) {
    const tile = tiles[tileIndex];
    if (!tile || tile.length !== tileSize * tileSize * 3) {
      throw new Error("Tile-B strip bytes do not match tileSize");
    }
    for (let y = 0; y < tileSize; y += 1) {
      const sourceStart = y * tileSize * 3;
      const targetStart = (y * width + tileIndex * tileSize) * 3;
      output.set(
        tile.subarray(sourceStart, sourceStart + tileSize * 3),
        targetStart
      );
    }
  }
  return output;
}
