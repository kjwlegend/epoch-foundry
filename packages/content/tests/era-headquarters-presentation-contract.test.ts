import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  CURRENT_ERA_IDS,
  CURRENT_ERA_PRESENTATION_REGISTRY_V1 as PUBLIC_REGISTRY
} from "../src/public-api";
import {
  CURRENT_ERA_PRESENTATION_REGISTRY_V1
} from "../src/presentation/era-presentation-registry";
import {
  validateEraPresentationRegistryV1
} from "../src/presentation/validate-era-presentation-registry";
import type {
  EraPresentationRegistryV1
} from "../src/presentation/era-presentation-contract";
import { describe, expect, it } from "vitest";

describe("era headquarters presentation contract v1", () => {
  it("covers the ordered seven-era registry and fails closed outside it", () => {
    expect(PUBLIC_REGISTRY).toBe(CURRENT_ERA_PRESENTATION_REGISTRY_V1);
    expect(CURRENT_ERA_PRESENTATION_REGISTRY_V1.entries.map(({ eraId }) => eraId))
      .toEqual(CURRENT_ERA_IDS);
    expect(validateEraPresentationRegistryV1(
      CURRENT_ERA_PRESENTATION_REGISTRY_V1
    )).toEqual([]);
    expect(CURRENT_ERA_PRESENTATION_REGISTRY_V1.get("era.unknown")).toBeNull();
    expect(Object.isFrozen(CURRENT_ERA_PRESENTATION_REGISTRY_V1)).toBe(true);
    expect(Object.isFrozen(CURRENT_ERA_PRESENTATION_REGISTRY_V1.entries)).toBe(true);
  });

  it("binds only the exact published Fireseed HQ revision", () => {
    const entry = CURRENT_ERA_PRESENTATION_REGISTRY_V1.get("era.fireseed");
    expect(entry?.availability).toBe("available");
    if (!entry || entry.availability !== "available") {
      throw new Error("Fireseed presentation must be available");
    }
    const hq = entry.headquarters;
    expect(hq).toMatchObject({
      contentAssetSetId: "asset.building.facility.research-core",
      atlasSetId: "atlas.sprite.v5-fireseed-building-identities-v1",
      footprint: [3, 3],
      logicalSize: [168, 168],
      anchor: [0.5, 0.5],
      publication: {
        runtimePublication: true,
        manifestRuntimeIntegration: false,
        runtimeConsumer: "apps.web.v5-current-player-visuals",
        reviewStatus: "ag06-final-production-cutout"
      }
    });
    expect(hq.frames.map(({ role, stableAssetId, variant }) => ({
      role,
      stableAssetId,
      variant
    }))).toEqual([
      { role: "body", stableAssetId: hq.contentAssetSetId, variant: null },
      { role: "contact-shadow", stableAssetId: hq.contentAssetSetId, variant: null },
      { role: "emissive", stableAssetId: hq.contentAssetSetId, variant: null }
    ]);

    for (const evidence of [
      hq.manifest,
      hq.frameData,
      hq.currentPlayerRegistry.manifest,
      ...hq.frames.flatMap(({ densityFrames }) => [
        densityFrames["1x"],
        densityFrames["2x"]
      ])
    ]) {
      expect(hashFile(evidence.path)).toBe(evidence.sha256);
    }

    const frameData = json(hq.frameData.path);
    const worldFrame = (frameData.frames as Record<string, unknown>[]).find(
      (frame) => frame.buildingId === "building.hub" &&
        frame.stableAssetId === hq.contentAssetSetId
    );
    expect(worldFrame).toMatchObject({
      footprint: hq.footprint,
      logicalSize: hq.logicalSize,
      anchor: hq.anchor,
      bodyShadowSeparated: true,
      emissiveSeparated: true
    });
  });

  it("keeps all six later eras explicitly unavailable despite published building families", () => {
    for (const eraId of CURRENT_ERA_IDS.slice(1)) {
      const entry = CURRENT_ERA_PRESENTATION_REGISTRY_V1.get(eraId);
      expect(entry).toMatchObject({
        eraId,
        availability: "unavailable",
        headquarters: null,
        unavailableReason: "headquarters-frame-not-published-for-era",
        auditedBuildingFamily: {
          runtimePublication: true,
          runtimeIntegration: false,
          headquartersFramePresent: false
        }
      });
      if (!entry) throw new Error(`Missing ${eraId} presentation entry`);
      expect(hashFile(entry.auditedBuildingFamily.manifest.path))
        .toBe(entry.auditedBuildingFamily.manifest.sha256);
      expect(containsCanonicalHeadquarters(
        json(entry.auditedBuildingFamily.manifest.path)
      )).toBe(false);
    }
  });

  it("does not promote deferred or legacy HQ candidates", () => {
    expect(json("assets/manifests/v5-imagegen-asset-library-v1.json"))
      .toMatchObject({ runtimePublication: false, runtimeIntegration: false });
    expect(json("assets/manifests/v5-hq-material-input-gate-v1.json"))
      .toMatchObject({
        runtimePublication: false,
        integration: false,
        role: "identity.material-input-gate"
      });
    const legacy = json("assets/manifests/v5-mvp-runtime-visuals-v1.json");
    const legacyHeadquarters = findRecords(legacy, (record) =>
      record.canonicalId === "building.hub"
    );
    expect(legacyHeadquarters).toHaveLength(2);
    expect(legacyHeadquarters.every((record) =>
      JSON.stringify(record.authoritativeFootprint) === "[1,1]"
    )).toBe(true);
  });

  it("reports coverage, publication and mapping drift instead of accepting it", () => {
    const fireseed = CURRENT_ERA_PRESENTATION_REGISTRY_V1.entries[0]!;
    const drifted = {
      ...CURRENT_ERA_PRESENTATION_REGISTRY_V1,
      entries: [
        {
          ...fireseed,
          auditedBuildingFamily: {
            ...fireseed.auditedBuildingFamily,
            headquartersFramePresent: false
          },
          headquarters: fireseed.availability === "available"
            ? {
                ...fireseed.headquarters,
                publication: {
                  ...fireseed.headquarters.publication,
                  runtimePublication: false
                }
              }
            : null
        },
        fireseed
      ],
      get: () => null
    } as unknown as EraPresentationRegistryV1;

    expect(validateEraPresentationRegistryV1(drifted)).toEqual(
      expect.arrayContaining([
        "presentation registry must cover all current eras",
        "era.fireseed available contract lacks an audited HQ frame",
        "era.fireseed HQ is not runtime-published",
        "presentation registry duplicates era.fireseed",
        "presentation registry cannot resolve era.fireseed",
        "presentation registry cannot resolve era.starseed"
      ])
    );
  });
});

function hashFile(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function json(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

function containsCanonicalHeadquarters(value: unknown): boolean {
  return findRecords(value, (record) =>
    record.buildingId === "building.hub" || record.canonicalId === "building.hub"
  ).length > 0;
}

function findRecords(
  value: unknown,
  predicate: (record: Record<string, unknown>) => boolean
): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => findRecords(entry, predicate));
  }
  if (typeof value !== "object" || value === null) return [];
  const record = value as Record<string, unknown>;
  return [
    ...(predicate(record) ? [record] : []),
    ...Object.values(record).flatMap((entry) => findRecords(entry, predicate))
  ];
}
