import { CURRENT_ERA_IDS } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import type { RuntimeEraId } from "../src/application/civilization/era-id";
import { resolveHeadquartersEraVisual } from "../src/presentation/renderer/headquarters-era-visual";
import type { CurrentBuildingIdentityVisual } from "../src/presentation/renderer/v5-current-player-visuals";

function fireseedVisual(
  assetId = "asset.building.facility.research-core"
): CurrentBuildingIdentityVisual {
  const frame = {
    logicalSize: [168, 168] as const,
    anchor: [0.5, 0.5] as const
  };
  return {
    buildingId: "building.hub",
    assetId,
    footprint: [3, 3],
    body: frame,
    contactShadow: frame,
    emissive: frame
  } as unknown as CurrentBuildingIdentityVisual;
}

describe("headquarters era visual resolution", () => {
  it("resolves the exact published Fireseed contract", () => {
    const fireseed = fireseedVisual();
    const visuals = new Map<RuntimeEraId, CurrentBuildingIdentityVisual>([
      ["era.fireseed", fireseed]
    ]);

    expect(resolveHeadquartersEraVisual("era.fireseed", visuals)).toEqual({
      requestedEraId: "era.fireseed",
      resolvedEraId: "era.fireseed",
      visual: fireseed,
      exactMatch: true,
      diagnostic: null
    });
  });

  it("fails closed for every later era even if a Web-local map invents a visual", () => {
    const invented = fireseedVisual("asset.invented.later-era-headquarters");
    const visuals = new Map<RuntimeEraId, CurrentBuildingIdentityVisual>(
      CURRENT_ERA_IDS.slice(1).map((eraId) => [eraId, invented] as const)
    );

    for (const eraId of CURRENT_ERA_IDS.slice(1)) {
      expect(resolveHeadquartersEraVisual(eraId, visuals)).toEqual({
        requestedEraId: eraId,
        resolvedEraId: null,
        visual: null,
        exactMatch: false,
        diagnostic: "headquarters-frame-not-published-for-era"
      });
    }
  });

  it("does not default a missing active era to Fireseed", () => {
    const fireseed = fireseedVisual();
    const visuals = new Map<RuntimeEraId, CurrentBuildingIdentityVisual>([
      ["era.fireseed", fireseed]
    ]);

    expect(resolveHeadquartersEraVisual(null, visuals)).toEqual({
      requestedEraId: null,
      resolvedEraId: null,
      visual: null,
      exactMatch: false,
      diagnostic: "active-era-unavailable"
    });
    expect(resolveHeadquartersEraVisual(
      "era.unknown" as RuntimeEraId,
      visuals
    )).toEqual({
      requestedEraId: "era.unknown",
      resolvedEraId: null,
      visual: null,
      exactMatch: false,
      diagnostic: "unknown-era"
    });
  });

  it("rejects an asset or geometry drift under a published era key", () => {
    const drifted = fireseedVisual("asset.building.hub");
    expect(resolveHeadquartersEraVisual(
      "era.fireseed",
      new Map([["era.fireseed", drifted]])
    )).toEqual({
      requestedEraId: "era.fireseed",
      resolvedEraId: null,
      visual: null,
      exactMatch: false,
      diagnostic: "published-visual-drift"
    });
  });
});
