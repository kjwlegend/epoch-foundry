import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  resolveConveyorStableAssetId,
  V5_CONVEYOR_RUNTIME_MANIFEST_SHA256,
  verifyV5ConveyorSvgHash
} from "../src/presentation/renderer/v5-conveyor-runtime-manifest";
import {
  projectBeltTopology,
  type BeltTopologySegment
} from "../src/presentation/renderer/belt-topology";
import type { BuildingSnapshot, Direction, GridPosition } from "@fluxloom/sim";

interface TestConveyorIdentity {
  readonly stableAssetId: string;
  readonly topology: BeltTopologySegment["pathKind"];
  readonly outputDirections: readonly string[];
}

const CONVEYOR_MANIFEST_PATH =
  "assets/manifests/v5-fireseed-conveyor-svg-v1.json";
const conveyorManifest = JSON.parse(
  readFileSync(CONVEYOR_MANIFEST_PATH, "utf8")
) as {
  readonly stableAssets: readonly (TestConveyorIdentity & {
    readonly edgeMask: string;
    readonly file: string;
    readonly sha256: string;
  })[];
};
const identityByEdgeMask = new Map<string, TestConveyorIdentity>(
  conveyorManifest.stableAssets.map(({ edgeMask, ...identity }) => [
    edgeMask,
    identity
  ])
);

function segment(
  pathKind: BeltTopologySegment["pathKind"],
  incomingSides: readonly number[],
  outputDirection: number,
): Pick<BeltTopologySegment, "pathKind" | "incomingSides" | "outputDirection"> {
  return { pathKind, incomingSides, outputDirection } as Pick<
    BeltTopologySegment,
    "pathKind" | "incomingSides" | "outputDirection"
  >;
}

describe("v5 conveyor runtime manifest topology selection", () => {
  it("normalizes the north-west corner to the published wn identity", () => {
    expect(resolveConveyorStableAssetId(
      segment("corner", [0], 3),
      identityByEdgeMask
    )).toBe(
      "asset.building.transport-belt.v5.fireseed.svg.wn",
    );
  });

  it("resolves every published edge geometry for every valid output arm", () => {
    for (const [edgeMask, identity] of identityByEdgeMask) {
      for (const outputLetter of edgeMask) {
        const outputDirection = directionForLetter(outputLetter);
        const incomingSides = [...edgeMask]
          .filter((edge) => edge !== outputLetter)
          .map(directionForLetter);
        const input = segment(
          pathKindForGeometry(incomingSides, outputDirection),
          incomingSides,
          outputDirection
        );
        expect(
          resolveConveyorStableAssetId(input, identityByEdgeMask),
          `${edgeMask} with output ${outputLetter}`
        ).toBe(identity.stableAssetId);
      }
    }
  });

  it("uses the published single-edge bodies for starts and opposed inputs", () => {
    for (const outputDirection of [0, 1, 2, 3] as const) {
      const edge = directionLetter(outputDirection);
      const expected = identityByEdgeMask.get(edge)?.stableAssetId;
      expect(expected).toBeTruthy();
      expect(resolveConveyorStableAssetId(
        segment("straight", [], outputDirection),
        identityByEdgeMask
      )).toBe(expected);
      expect(resolveConveyorStableAssetId(
        segment("opposed", [outputDirection], outputDirection),
        identityByEdgeMask
      )).toBe(expected);
    }
  });

  it("fails closed instead of inventing an identity for an unpublished mask", () => {
    expect(resolveConveyorStableAssetId(
      segment("merge", [1, 2, 3], 0),
      new Map()
    )).toBeNull();
  });

  it("selects all four corner frames from the real directed topology of a closed loop", () => {
    const topology = projectBeltTopology(closedLoop());
    const cases = [
      [{ x: -2, y: -2 }, [2], 1, "es"],
      [{ x: 1, y: -2 }, [3], 2, "sw"],
      [{ x: 1, y: 1 }, [0], 3, "wn"],
      [{ x: -2, y: 1 }, [1], 0, "ne"]
    ] as const;
    for (const [position, incomingSides, outputDirection, suffix] of cases) {
      const projected = topology.get(`${position.x},${position.y}`);
      expect(projected).toMatchObject({
        pathKind: "corner",
        incomingSides,
        outputDirection
      });
      expect(resolveConveyorStableAssetId(
        projected!,
        identityByEdgeMask
      )).toBe(
        `asset.building.transport-belt.v5.fireseed.svg.${suffix}`
      );
    }
  });

  it("keeps both mirrored S routes and adjacent double corners visible", () => {
    const routes = [
      [
        belt({ x: 0, y: 0 }, 1),
        belt({ x: 1, y: 0 }, 2),
        belt({ x: 1, y: 1 }, 1),
        belt({ x: 2, y: 1 }, 1)
      ],
      [
        belt({ x: 0, y: 4 }, 1),
        belt({ x: 1, y: 4 }, 0),
        belt({ x: 1, y: 3 }, 1),
        belt({ x: 2, y: 3 }, 1)
      ],
      [
        belt({ x: 5, y: 0 }, 1),
        belt({ x: 6, y: 0 }, 2),
        belt({ x: 6, y: 1 }, 2),
        belt({ x: 6, y: 2 }, 1),
        belt({ x: 7, y: 2 }, 1)
      ],
      [
        belt({ x: 5, y: 6 }, 1),
        belt({ x: 6, y: 6 }, 0),
        belt({ x: 6, y: 5 }, 0),
        belt({ x: 6, y: 4 }, 1),
        belt({ x: 7, y: 4 }, 1)
      ]
    ];

    for (const route of routes) {
      const topology = projectBeltTopology(route);
      expect(topology.size).toBe(route.length);
      for (const segment of topology.values()) {
        expect(resolveConveyorStableAssetId(
          segment,
          identityByEdgeMask
        )).not.toBeNull();
      }
    }
  });

  it("fails closed when a published SVG hash is wrong", async () => {
    await expect(
      verifyV5ConveyorSvgHash(
        new TextEncoder().encode("wrong SVG bytes"),
        "00".repeat(32),
        "conveyor-n.svg"
      )
    ).rejects.toThrow("conveyor SVG hash mismatch: conveyor-n.svg");
  });

  it("publishes 15 original vector-only cells with exact boundary geometry", () => {
    const manifestBytes = readFileSync(
      CONVEYOR_MANIFEST_PATH
    );
    expect(createHash("sha256").update(manifestBytes).digest("hex")).toBe(
      V5_CONVEYOR_RUNTIME_MANIFEST_SHA256
    );
    const manifest = JSON.parse(manifestBytes.toString("utf8")) as {
      status: string;
      visualSource: string;
      runtimeApproved: boolean;
      rasterAtlasFallback: boolean;
      stableAssets: readonly {
        edgeMask: string;
        file: string;
        sha256: string;
      }[];
    };
    expect(manifest).toMatchObject({
      status: "runtime-approved",
      visualSource: "original-clean-room-svg",
      runtimeApproved: true,
      rasterAtlasFallback: false
    });
    expect(manifest.stableAssets).toHaveLength(15);
    for (const asset of manifest.stableAssets) {
      const svg = readFileSync(asset.file, "utf8");
      expect(createHash("sha256").update(svg).digest("hex")).toBe(asset.sha256);
      expect(svg).toContain('viewBox="0 0 56 56"');
      expect(svg).not.toMatch(/<image\b|<script\b|data:image\//i);
      expect(svg).not.toMatch(/<circle\b|stroke-linecap="round"/i);
      expect(svg).toContain('data-layer="wood-border"');
      expect(svg).toContain('stroke-width="36" opacity="0.50"');
      expect(
        [...svg.matchAll(/stroke-width="([\d.]+)"/g)]
          .every((match) => Number(match[1]) <= 40)
      ).toBe(true);
      for (const edge of asset.edgeMask) {
        expect(svg).toContain({
          n: "M 28 -4 L 28 28",
          e: "M 60 28 L 28 28",
          s: "M 28 60 L 28 28",
          w: "M -4 28 L 28 28"
        }[edge as "n" | "e" | "s" | "w"]);
      }
    }
  });
});

function closedLoop(): BuildingSnapshot[] {
  return [
    belt({ x: -2, y: -2 }, 1),
    belt({ x: -1, y: -2 }, 1),
    belt({ x: 0, y: -2 }, 1),
    belt({ x: 1, y: -2 }, 2),
    belt({ x: 1, y: -1 }, 2),
    belt({ x: 1, y: 0 }, 2),
    belt({ x: 1, y: 1 }, 3),
    belt({ x: 0, y: 1 }, 3),
    belt({ x: -1, y: 1 }, 3),
    belt({ x: -2, y: 1 }, 0),
    belt({ x: -2, y: 0 }, 0),
    belt({ x: -2, y: -1 }, 0)
  ];
}

function belt(position: GridPosition, direction: Direction): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position,
    direction,
    item: null,
    diagnostic: {
      state: "ready",
      reason: null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 0,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}

function directionForLetter(value: string): Direction {
  const direction = ({ n: 0, e: 1, s: 2, w: 3 } as const)[
    value as "n" | "e" | "s" | "w"
  ];
  if (direction === undefined) throw new Error(`invalid direction: ${value}`);
  return direction;
}

function directionLetter(direction: Direction): "n" | "e" | "s" | "w" {
  return (["n", "e", "s", "w"] as const)[direction];
}

function pathKindForGeometry(
  incomingSides: readonly Direction[],
  outputDirection: Direction
): BeltTopologySegment["pathKind"] {
  if (incomingSides.length > 1) return "merge";
  const input = incomingSides[0];
  if (input === undefined) return "straight";
  if (input === outputDirection) return "opposed";
  return input === ((outputDirection + 2) % 4)
    ? "straight"
    : "corner";
}
