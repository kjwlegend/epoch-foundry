import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  MVP_EVENT_SEQUENCE,
  MVP_EXCLUDED_FEATURES,
  MVP_GATE_ID,
  MVP_REQUIRED_CHECKPOINTS,
  MVP_SCENARIO_ID,
  MVP_WEB_VARIANTS
} from "../mvp-era-transition-contract";

describe("MVP era-transition fixture contract", () => {
  it("is non-empty, exact, and explicitly planned until authoritative evidence freezes", async () => {
    const manifest = JSON.parse(
      await readFile(
        fileURLToPath(
          new URL(
            "../fixtures/mvp-era-transition.v1/manifest.json",
            import.meta.url
          )
        ),
        "utf8"
      )
    ) as Record<string, unknown>;

    expect(manifest.gateId).toBe(MVP_GATE_ID);
    expect(manifest.scenarioId).toBe(MVP_SCENARIO_ID);
    expect(manifest.status).toBe("planned");
    expect(manifest.commands).toEqual([
      "complete-basic-construction",
      "supply-planks",
      "build-hub-4-planks",
      "build-outpost-6-planks",
      "interrupt-supply",
      "restore-supply",
      "qualify-18-per-minute-400-200-80",
      "era.transition-authorize"
    ]);
    expect(manifest.canonicalSequence).toEqual([
      "technology.fireseed.basic-construction",
      "before-construction",
      "building.hub:4-planks:60-ticks",
      "settlement.mvp.outpost-01:6-planks:60-ticks",
      "supply-interrupted",
      "supply-recovered-qualified:18-per-minute:400-200-80",
      "era.transition-authorize",
      "frontier-active-same-tick"
    ]);
    expect(manifest.requiredCheckpoints).toEqual(
      MVP_REQUIRED_CHECKPOINTS
    );
    expect(manifest.eventSequence).toEqual(MVP_EVENT_SEQUENCE);
    expect(manifest.webVariants).toEqual(MVP_WEB_VARIANTS);
    expect(manifest.excludedFeatures).toEqual(MVP_EXCLUDED_FEATURES);
    expect(manifest.seed).toBeNull();
    expect(manifest.expectedStateHash).toBeNull();
    expect(manifest.expectedBuildingCounts).toBeNull();
    expect(manifest.expectedItemCounts).toBeNull();
    expect(String(manifest.plannedReason)).toMatch(
      /not frozen|cannot qualify/i
    );
  });

  it("contains the approved Fireseed-to-Frontier constants without inventing splitter requirements", async () => {
    const manifest = JSON.parse(
      await readFile(
        fileURLToPath(
          new URL(
            "../fixtures/mvp-era-transition.v1/manifest.json",
            import.meta.url
          )
        ),
        "utf8"
      )
    ) as {
      bounds: { cellCount: number };
      anchors: {
        hub: { buildingId: string; planks: number; completionTicks: number };
        outpost: {
          settlementId: string;
          x: number;
          y: number;
          planks: number;
          completionTicks: number;
        };
      };
      supply: {
        ratePerMinute: number;
        windowTicks: number;
        qualificationTicks: number;
        graceTicks: number;
      };
      transition: {
        manualConfirmation: string;
        activeEra: string;
        capability: string;
        objective: string;
        sameTick: boolean;
      };
    };

    expect(manifest.bounds.cellCount).toBe(10_000);
    expect(manifest.anchors.hub).toMatchObject({
      buildingId: "building.hub",
      planks: 4,
      completionTicks: 60
    });
    expect(manifest.anchors.outpost).toMatchObject({
      settlementId: "settlement.mvp.outpost-01",
      x: 12,
      y: 8,
      planks: 6,
      completionTicks: 60
    });
    expect(manifest.supply).toEqual({
      ratePerMinute: 18,
      windowTicks: 400,
      qualificationTicks: 200,
      graceTicks: 80,
      interruptionRecovery: "deterministic"
    });
    expect(manifest.transition).toEqual({
      manualConfirmation: "era.transition-authorize",
      activeEra: "era.frontier",
      capability: "capability.frontier.outpost-operations",
      objective: "objective.frontier.maintain-outpost",
      sameTick: true
    });
  });
});
