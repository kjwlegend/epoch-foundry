import type {
  TileBEdgeMetric,
  TileBImageData
} from "./world-surface-tile-b-types";

export type TileBPrototypeEdge =
  | "north"
  | "east"
  | "south"
  | "west";

export function downsampleTileBMasterFourToRgb(
  image: TileBImageData
): Uint8Array {
  if (image.width !== 896 || image.height !== 896) {
    throw new Error("Iron-shale prototype expects an 896x896 master");
  }
  const output = new Uint8Array(224 * 224 * 3);
  for (let y = 0; y < 224; y += 1) {
    for (let x = 0; x < 224; x += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        let total = 0;
        for (let sampleY = 0; sampleY < 4; sampleY += 1) {
          for (let sampleX = 0; sampleX < 4; sampleX += 1) {
            const sourceX = x * 4 + sampleX;
            const sourceY = y * 4 + sampleY;
            total +=
              image.rgba[(sourceY * image.width + sourceX) * 4 + channel] ?? 0;
          }
        }
        output[(y * 224 + x) * 3 + channel] = Math.round(total / 16);
      }
    }
  }
  return output;
}

export function renderTileBABInterleave(
  tileA: Uint8Array,
  tileB: Uint8Array,
  tileSize: number
): Uint8Array {
  const output = new Uint8Array(tileSize * 4 * tileSize * 4 * 3);
  const outputWidth = tileSize * 4;
  for (let tileY = 0; tileY < 4; tileY += 1) {
    for (let tileX = 0; tileX < 4; tileX += 1) {
      const source = (tileX + tileY) % 2 === 0 ? tileA : tileB;
      for (let y = 0; y < tileSize; y += 1) {
        const sourceStart = y * tileSize * 3;
        const targetStart =
          ((tileY * tileSize + y) * outputWidth + tileX * tileSize) * 3;
        output.set(
          source.subarray(sourceStart, sourceStart + tileSize * 3),
          targetStart
        );
      }
    }
  }
  return output;
}

export function compareTileBOppositeEdges(
  image: TileBImageData
): object {
  return {
    westToEast: compareTileBPrototypeEdges(
      image,
      "west",
      image,
      "east"
    ),
    northToSouth: compareTileBPrototypeEdges(
      image,
      "north",
      image,
      "south"
    )
  };
}

export function compareTileBPrototypeEdges(
  first: TileBImageData,
  firstEdge: TileBPrototypeEdge,
  second: TileBImageData,
  secondEdge: TileBPrototypeEdge
): TileBEdgeMetric & { readonly meanAbsoluteDelta: number } {
  const firstBytes = edgeBytes(first, firstEdge);
  const secondBytes = edgeBytes(second, secondEdge);
  let mismatchChannels = 0;
  let maximumAbsoluteDelta = 0;
  let total = 0;
  for (let index = 0; index < firstBytes.length; index += 1) {
    const delta = Math.abs(
      (firstBytes[index] ?? 0) - (secondBytes[index] ?? 0)
    );
    if (delta !== 0) mismatchChannels += 1;
    maximumAbsoluteDelta = Math.max(maximumAbsoluteDelta, delta);
    total += delta;
  }
  return {
    mismatchChannels,
    maximumAbsoluteDelta,
    meanAbsoluteDelta: Number((total / firstBytes.length).toFixed(6))
  };
}

function edgeBytes(
  image: TileBImageData,
  edge: TileBPrototypeEdge
): Uint8Array {
  const length = edge === "north" || edge === "south" ? image.width : image.height;
  const output = new Uint8Array(length * 3);
  for (let index = 0; index < length; index += 1) {
    const x = edge === "west" ? 0 : edge === "east" ? image.width - 1 : index;
    const y = edge === "north" ? 0 : edge === "south" ? image.height - 1 : index;
    const offset = (y * image.width + x) * 4;
    output.set(image.rgba.subarray(offset, offset + 3), index * 3);
  }
  return output;
}
