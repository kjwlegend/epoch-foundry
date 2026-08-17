import { describe, expect, it } from "vitest";
import {
  projectResourceBedContact
} from "../src/presentation/renderer/resource-bed-contact-model";

const BED = [
  -24, 2,
  -15, -15,
  2, -18,
  23, -8,
  25, 4,
  12, 17,
  -4, 19,
  -22, 12
] as const;

describe("resource bed ground contact", () => {
  it("projects a deterministic earth skirt and sparse edge debris", () => {
    const first = projectResourceBedContact(
      BED,
      0,
      0,
      "timber-stand",
      0x5eed
    );
    const repeated = projectResourceBedContact(
      BED,
      0,
      0,
      "timber-stand",
      0x5eed
    );

    expect(repeated).toEqual(first);
    expect(first.skirtPolygon).toHaveLength(BED.length);
    expect(first.edgeDebris).toHaveLength(BED.length / 4);
    for (let index = 0; index < BED.length; index += 2) {
      const bedRadius = Math.hypot(BED[index]!, BED[index + 1]!);
      const skirtRadius = Math.hypot(
        first.skirtPolygon[index]!,
        first.skirtPolygon[index + 1]!
      );
      expect(skirtRadius).toBeGreaterThan(bedRadius * 1.19);
      expect(skirtRadius).toBeLessThan(bedRadius * 1.3);
    }
  });

  it("changes debris and skirt variation by seed without moving the node anchor", () => {
    const first = projectResourceBedContact(
      BED,
      0,
      0,
      "copper-fork",
      31
    );
    const second = projectResourceBedContact(
      BED,
      0,
      0,
      "copper-fork",
      32
    );

    expect(second).not.toEqual(first);
    for (const projection of [first, second]) {
      for (const value of [
        ...projection.skirtPolygon,
        ...projection.edgeDebris.flatMap((debris) => [
          debris.x,
          debris.y,
          debris.radiusX,
          debris.radiusY,
          debris.rotation
        ])
      ]) {
        expect(Number.isFinite(value)).toBe(true);
      }
    }
  });
});
