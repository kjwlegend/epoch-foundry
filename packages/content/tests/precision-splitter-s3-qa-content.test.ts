import {
  Simulation,
  decodeSave,
  validateSimulationContent
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import * as PUBLIC_CONTENT from "../src";
import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT,
  validateContentCatalog
} from "../src";
import {
  PRECISION_SPLITTER_QA_PROFILE_ID,
  createPrecisionSplitterQaContent
} from "@fluxloom/content/qa/precision-splitter";

const SPLITTER_ID =
  "building.test.precision-splitter" as const;

describe("precision splitter S3 QA content boundary", () => {
  it("composes one valid QA catalog, matching Sim content, and coherent unlock snapshot", () => {
    const productionBefore = JSON.stringify({
      catalog: CONTENT_CATALOG,
      simulationContent: SIMULATION_CONTENT
    });
    const qa = createQaContent();

    expect(qa.profileId).toBe(
      PRECISION_SPLITTER_QA_PROFILE_ID
    );
    expect(qa.catalog.contentVersion).toBe(
      "materials.2.0.0-fireseed-six.qa.precision-splitter.s3"
    );
    expect(qa.simulationContent.rulesetVersion).toBe(
      "materials.2.0.0-fireseed-six.qa.precision-splitter.s3"
    );
    expect(() =>
      validateContentCatalog(qa.catalog)
    ).not.toThrow();
    expect(() =>
      validateSimulationContent(qa.simulationContent)
    ).not.toThrow();
    expect(
      qa.simulationContent.buildings.map(({ id }) => id)
    ).toEqual(qa.catalog.buildings.map(({ id }) => id));

    expect(
      qa.catalog.buildings.filter(({ id }) => id === SPLITTER_ID)
    ).toHaveLength(1);
    expect(
      qa.catalog.buildCatalogEntries.find(
        ({ buildingId }) => buildingId === SPLITTER_ID
      )
    ).toEqual({
      buildingId: SPLITTER_ID,
      groupId: "build-group.logistics.distribution",
      order: 30,
      revealPolicy: "visible"
    });
    expect(
      qa.catalog.unlocks.find(
        ({ id }) => id === "unlock.precision-routing"
      )?.grantedContentIds
    ).toEqual([
      "tech.precision-routing",
      SPLITTER_ID
    ]);
    expect(qa.unlockSnapshot).toMatchObject({
      currentObjectiveId: "objective.research.coal",
      completedObjectiveIds: [
        "objective.research.wood",
        "objective.research.iron",
        "objective.research.copper"
      ]
    });
    expect(qa.unlockSnapshot.unlockedContentIds).toContain(
      SPLITTER_ID
    );
    expect(qa.unlockSnapshot.unlockedContentIds).toContain(
      "tech.precision-routing"
    );
    expect(qa.candidateMessages["zh-CN"]).toHaveProperty(
      "content.building.test.precision-splitter.name",
      "精确分流器"
    );
    expect(qa.candidateAssetPlan.id).toBe(
      "asset.building.test.precision-splitter"
    );
    expect(
      JSON.stringify({
        catalog: CONTENT_CATALOG,
        simulationContent: SIMULATION_CONTENT
      })
    ).toBe(productionBefore);
  });

  it("keeps domain unlock authority while making the QA snapshot sufficient for a valid test world", () => {
    const qa = createQaContent();
    const locked = new Simulation(
      0x53_33_01,
      qa.simulationContent
    );
    expect(
      locked.placeBuilding(SPLITTER_ID, { x: 8, y: 8 }, 0)
    ).toEqual({ ok: false, reason: "locked" });

    const lockedSave = locked.toSave();
    const unlocked = Simulation.fromSave(
      {
        ...lockedSave,
        progression: {
          ...lockedSave.progression,
          ...qa.unlockSnapshot
        }
      },
      qa.simulationContent
    );
    expect(
      unlocked.placeBuilding(SPLITTER_ID, { x: 8, y: 8 }, 0)
    ).toMatchObject({
      ok: true,
      buildingId: SPLITTER_ID,
      runtimeKind: "splitter"
    });
  });

  it("keeps the production root, grants, new game, and save versions splitter-free", () => {
    createQaContent();

    expect(
      Object.keys(PUBLIC_CONTENT).filter(
        (key) =>
          key.includes("PRECISION_SPLITTER") ||
          key.includes("QaContent")
      )
    ).toEqual([]);
    expect(
      CONTENT_CATALOG.buildings.map(({ id }) => id)
    ).not.toContain(SPLITTER_ID);
    expect(
      CONTENT_CATALOG.buildCatalogEntries.map(
        ({ buildingId }) => buildingId
      )
    ).not.toContain(SPLITTER_ID);
    expect(
      CONTENT_CATALOG.initiallyUnlockedContentIds
    ).not.toContain(SPLITTER_ID);
    expect(
      CONTENT_CATALOG.unlocks.flatMap(
        ({ grantedContentIds }) => grantedContentIds
      )
    ).not.toContain(SPLITTER_ID);
    expect(
      SIMULATION_CONTENT.buildings.map(({ id }) => id)
    ).not.toContain(SPLITTER_ID);

    const production = new Simulation(
      0x53_33_02,
      SIMULATION_CONTENT
    );
    expect(production.isContentUnlocked(SPLITTER_ID)).toBe(false);
    expect(
      production.placeBuilding(
        SPLITTER_ID,
        { x: 8, y: 8 },
        0
      )
    ).toEqual({ ok: false, reason: "unknown-building" });
  });

  it("uses incompatible QA versions so saves cannot cross the production boundary", () => {
    const qa = createQaContent();
    const qaSave = new Simulation(
      0x53_33_03,
      qa.simulationContent
    ).serializeSave();
    const productionSave = new Simulation(
      0x53_33_03,
      SIMULATION_CONTENT
    ).serializeSave();

    expect(() =>
      decodeSave(qaSave, SIMULATION_CONTENT)
    ).toThrow(/content version|ruleset version/i);
    expect(() =>
      decodeSave(productionSave, qa.simulationContent)
    ).toThrow(/content version|ruleset version/i);
  });

  it("fails closed for a mismatched source projection or an already-composed catalog", () => {
    expect(() =>
      createPrecisionSplitterQaContent({
        catalog: CONTENT_CATALOG,
        simulationContent: {
          ...SIMULATION_CONTENT,
          beltProgressPerTick:
            SIMULATION_CONTENT.beltProgressPerTick + 1
        }
      })
    ).toThrow(/must be projected from the injected production catalog/);

    const qa = createQaContent();
    expect(() =>
      createPrecisionSplitterQaContent({
        catalog: qa.catalog,
        simulationContent: qa.simulationContent
      })
    ).toThrow(/must remain outside CONTENT_CATALOG/);
  });
});

function createQaContent() {
  return createPrecisionSplitterQaContent({
    catalog: CONTENT_CATALOG,
    simulationContent: SIMULATION_CONTENT
  });
}
