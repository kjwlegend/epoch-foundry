import type { ResourceWorldVisualKind } from "./resource-node-world-model";

export interface ResourceBedEdgeDebrisModel {
  readonly x: number;
  readonly y: number;
  readonly radiusX: number;
  readonly radiusY: number;
  readonly rotation: number;
  readonly materialTrace: boolean;
}

export interface ResourceBedContactModel {
  readonly skirtPolygon: readonly number[];
  readonly edgeDebris: readonly ResourceBedEdgeDebrisModel[];
}

/**
 * Expands a compact mineable object bed into an earth-toned contact skirt.
 * The projection is seeded presentation data only; it never creates resource
 * authority outside the original node cell.
 */
export function projectResourceBedContact(
  bedPolygon: readonly number[],
  x: number,
  y: number,
  visualKind: ResourceWorldVisualKind,
  seed: number
): ResourceBedContactModel {
  const points = pairedPoints(bedPolygon);
  const skirtPolygon = points.flatMap(([pointX, pointY], index) => {
    const value = mix32(
      seed ^
        Math.imul(index + 1, 0x27d4eb2d) ^
        visualKindSalt(visualKind)
    );
    const scale = 1.2 + (value % 9) / 100;
    return [
      x + (pointX - x) * scale,
      y + (pointY - y) * scale
    ];
  });
  const edgeDebris = points.flatMap(
    ([pointX, pointY], index): ResourceBedEdgeDebrisModel[] => {
      if (index % 2 !== 0) return [];
      const value = mix32(
        seed ^
          Math.imul(index + 5, 0x165667b1) ^
          visualKindSalt(visualKind)
      );
      const deltaX = pointX - x;
      const deltaY = pointY - y;
      const length = Math.hypot(deltaX, deltaY) || 1;
      const outward = 4 + (value % 5);
      const tangentJitter = ((value >>> 5) % 7) - 3;
      const normalX = deltaX / length;
      const normalY = deltaY / length;
      return [{
        x:
          pointX +
          normalX * outward -
          normalY * tangentJitter,
        y:
          pointY +
          normalY * outward +
          normalX * tangentJitter,
        radiusX: 1.5 + ((value >>> 9) % 4) * 0.45,
        radiusY: 1 + ((value >>> 12) % 3) * 0.35,
        rotation: ((value >>> 15) % 16) * Math.PI / 8,
        materialTrace: ((value >>> 20) & 1) === 1
      }];
    }
  );
  return { skirtPolygon, edgeDebris };
}

function pairedPoints(
  polygon: readonly number[]
): Array<readonly [number, number]> {
  const points: Array<readonly [number, number]> = [];
  for (let index = 0; index < polygon.length; index += 2) {
    points.push([polygon[index] ?? 0, polygon[index + 1] ?? 0]);
  }
  return points;
}

function visualKindSalt(kind: ResourceWorldVisualKind): number {
  let value = 0x811c9dc5;
  for (const character of kind) {
    value ^= character.charCodeAt(0);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

function mix32(input: number): number {
  let value = input | 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}
