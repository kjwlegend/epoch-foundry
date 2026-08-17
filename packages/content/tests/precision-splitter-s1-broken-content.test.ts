import { describe, expect, it } from "vitest";
import {
  CONTENT_CATALOG,
  validateContentCatalog
} from "../src";
import {
  INACTIVE_PRECISION_SPLITTER_DEFINITIONS,
  type InactivePrecisionSplitterCandidateDefinitions
} from "../src/target/precision-splitter-candidate";
import {
  validateInactivePrecisionSplitterCandidate
} from "../src/validation/precision-splitter-candidate-validation";

describe("precision splitter S1 broken content fixtures", () => {
  it("rejects duplicate, orphaned, unknown, and non-placeable catalog entries", () => {
    const firstEntry = CONTENT_CATALOG.buildCatalogEntries[0]!;
    const catalogs = [
      {
        catalog: {
          ...CONTENT_CATALOG,
          buildCatalogEntries: [
            ...CONTENT_CATALOG.buildCatalogEntries,
            { ...firstEntry, order: 20 }
          ]
        },
        error: /buildCatalogEntries duplicates/
      },
      {
        catalog: {
          ...CONTENT_CATALOG,
          buildCatalogEntries:
            CONTENT_CATALOG.buildCatalogEntries.slice(1)
        },
        error: /has no build catalog entry/
      },
      {
        catalog: {
          ...CONTENT_CATALOG,
          buildCatalogEntries:
            CONTENT_CATALOG.buildCatalogEntries.map(
              (entry, index) =>
                index === 0
                  ? {
                      ...entry,
                      groupId:
                        "build-group.logistics.missing" as const
                    }
                  : entry
            )
        },
        error: /references unknown group/
      },
      {
        catalog: {
          ...CONTENT_CATALOG,
          buildCatalogEntries: [
            ...CONTENT_CATALOG.buildCatalogEntries,
            {
              buildingId: "building.hub" as const,
              groupId:
                "build-group.facilities.region" as const,
              order: 10,
              revealPolicy: "visible" as const
            }
          ]
        },
        error: /references non-placeable building\.hub/
      }
    ];
    for (const fixture of catalogs) {
      expect(() =>
        validateContentCatalog(fixture.catalog)
      ).toThrow(fixture.error);
    }
  });

  it("rejects broken candidate unlock, tech, asset, localization, and rules", () => {
    const base = INACTIVE_PRECISION_SPLITTER_DEFINITIONS;
    const cases: readonly {
      readonly definitions:
        InactivePrecisionSplitterCandidateDefinitions;
      readonly error: string | RegExp;
    }[] = [
      {
        definitions: {
          ...base,
          building: {
            ...base.building,
            unlockId: "unlock.missing"
          }
        },
        error: /unlockId references unknown unlock/
      },
      {
        definitions: {
          ...base,
          technologyId: "tech.missing"
        },
        error: /must grant tech\.missing/
      },
      {
        definitions: {
          ...base,
          assetPlan: {
            ...base.assetPlan,
            id: "asset.building.missing"
          }
        },
        error: /assetSetId has no candidate asset plan/
      },
      {
        definitions: {
          ...base,
          messages: {
            ...base.messages,
            en: {}
          }
        },
        error: /missing en localization/
      },
      {
        definitions: {
          ...base,
          building: {
            ...base.building,
            stats: { progressPerTick: 144 }
          }
        },
        error: /progressPerTick must be 145/
      }
    ];
    for (const fixture of cases) {
      expect(() =>
        validateInactivePrecisionSplitterCandidate(
          CONTENT_CATALOG,
          fixture.definitions
        )
      ).toThrow(fixture.error);
    }
  });

  it("rejects candidate activation through initial or objective unlocks", () => {
    const base = INACTIVE_PRECISION_SPLITTER_DEFINITIONS;
    expect(() =>
      validateInactivePrecisionSplitterCandidate({
        ...CONTENT_CATALOG,
        initiallyUnlockedContentIds: [
          ...CONTENT_CATALOG.initiallyUnlockedContentIds,
          base.building.id
        ]
      })
    ).toThrow(/must not be unlocked during S1/);

    expect(() =>
      validateInactivePrecisionSplitterCandidate({
        ...CONTENT_CATALOG,
        unlocks: CONTENT_CATALOG.unlocks.map((unlock) =>
          unlock.id === base.building.unlockId
            ? {
                ...unlock,
                grantedContentIds: [
                  ...unlock.grantedContentIds,
                  base.building.id
                ]
              }
            : unlock
        )
      })
    ).toThrow(/must not be unlocked during S1/);
  });
});
