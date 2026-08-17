import { describe, expect, it } from "vitest";
import {
  CATALOG_SEMANTIC_GLYPH_TOKENS,
  catalogSemanticGlyphOutlineFingerprint,
  catalogSemanticGlyphToken,
  type CatalogSemanticGlyphToken
} from "../src/ui/controls/CatalogSemanticGlyph";

const PRODUCTION_GROUPS = [
  ["build-group.gathering.general", "general"],
  ["build-group.gathering.forestry", "forestry"],
  ["build-group.gathering.surface-mining", "surface-mining"],
  ["build-group.logistics.transport", "transport"],
  ["build-group.logistics.distribution", "distribution"],
  ["build-group.logistics.storage", "storage"],
  ["build-group.production.conversion", "conversion"],
  ["build-group.production.assembly", "assembly"],
  ["build-group.facilities.region", "region"],
  ["build-group.facilities.recycling", "recycling"]
] as const satisfies readonly (readonly [
  string,
  Exclude<CatalogSemanticGlyphToken, "unknown">
])[];

describe("catalog semantic glyphs", () => {
  it("covers all ten production groups with stable semantic tokens", () => {
    const tokens = PRODUCTION_GROUPS.map(([groupId]) =>
      catalogSemanticGlyphToken({
        kind: "group",
        groupId,
        iconAssetId: "asset.building.missing"
      })
    );

    expect(tokens).toEqual(PRODUCTION_GROUPS.map(([, token]) => token));
    expect(new Set(tokens).size).toBe(10);
    expect(tokens).toEqual(
      CATALOG_SEMANTIC_GLYPH_TOKENS.filter(
        (token) => token !== "unknown"
      )
    );
  });

  it("maps real building asset sets into the same machine grammar", () => {
    expect(
      [
        "asset.building.extractor.basic",
        "asset.building.extractor.forestry",
        "asset.building.extractor.surface-mine",
        "asset.building.transport-belt",
        "asset.building.processor.material-converter",
        "asset.building.facility.research-core"
      ].map((assetSetId) =>
        catalogSemanticGlyphToken({ kind: "entry", assetSetId })
      )
    ).toEqual([
      "general",
      "forestry",
      "surface-mining",
      "transport",
      "conversion",
      "region"
    ]);
  });

  it("does not expose final splitter identities through the semantic fallback", () => {
    expect(
      [
        "asset.building.logistics.three-phase-splitter",
        "asset.building.logistics.four-phase-splitter"
      ].map((assetSetId) =>
        catalogSemanticGlyphToken({ kind: "entry", assetSetId })
      )
    ).toEqual(["unknown", "unknown"]);
  });

  it("uses an explicit unknown glyph instead of a shared silent fallback", () => {
    expect(
      catalogSemanticGlyphToken({
        kind: "group",
        groupId: "build-group.future.unmapped",
        iconAssetId: "asset.building.future.unmapped"
      })
    ).toBe("unknown");
    expect(
      catalogSemanticGlyphToken({
        kind: "entry",
        assetSetId: "asset.building.future.unmapped"
      })
    ).toBe("unknown");
  });

  it("renders every token from a distinct SVG outline fingerprint", () => {
    const fingerprints = CATALOG_SEMANTIC_GLYPH_TOKENS.map((token) =>
      catalogSemanticGlyphOutlineFingerprint(token)
    );

    expect(new Set(fingerprints).size).toBe(
      CATALOG_SEMANTIC_GLYPH_TOKENS.length
    );
    for (const fingerprint of fingerprints) {
      expect(fingerprint).toMatch(/"kind":"(path|rect|circle)"/);
      expect(fingerprint.length).toBeGreaterThan(40);
    }
  });
});
