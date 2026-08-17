import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT,
  validateContentCatalog,
  type BuildingDefinition,
  type ContentCatalog
} from "@fluxloom/content";
import {
  Simulation,
  validateSimulationContent,
  type BuildingDefinitionId,
  type SimulationContent
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  buildingSelection
} from "../src/application/controllers/build-catalog";
import { BuildController } from "../src/application/controllers/build-controller";
import {
  operationSelection
} from "../src/application/controllers/build-tool-model";

const QA_SPLITTER_ID =
  "building.qa.precision-splitter" satisfies BuildingDefinitionId;
const QA_NAME_KEY =
  "content.building.qa.precision-splitter.name" as const;

describe("BuildController content injection", () => {
  it("uses one injected catalog for default selection, notices, preview, placement, and reset", () => {
    const fixture = createSplitterFixture(true);
    const controller = new BuildController(
      () => fixture.simulation,
      fixture.catalog
    );

    expect(controller.selectedTool).toEqual({
      type: "operation",
      tool: "inspect"
    });
    expect(
      controller.selectTool(
        buildingSelection(QA_SPLITTER_ID)
      )
    ).toEqual({
      key: "notice.tool.building",
      values: { building: QA_NAME_KEY }
    });
    expect(controller.previewAt({ x: 8, y: 8 })).toMatchObject({
      mode: "place",
      allowed: true,
      reason: null,
      buildingId: QA_SPLITTER_ID,
      runtimeKind: "splitter",
      spatial: {
        portTargets: [
          { portId: "input.back", kind: "input" },
          { portId: "output.left", kind: "output" },
          { portId: "output.right", kind: "output" }
        ]
      }
    });
    expect(controller.useTool({ x: 8, y: 8 })).toEqual({
      changed: true,
      message: {
        key: "notice.build.placed",
        values: { building: QA_NAME_KEY }
      }
    });

    controller.selectTool(operationSelection("demolish"));
    expect(controller.previewAt({ x: 8, y: 8 })).toMatchObject({
      mode: "demolish",
      allowed: true,
      buildingId: QA_SPLITTER_ID,
      runtimeKind: "splitter",
      spatial: {
        portTargets: [
          { portId: "input.back" },
          { portId: "output.left" },
          { portId: "output.right" }
        ]
      }
    });

    controller.selectTool(buildingSelection("building.belt"));
    controller.rotateSelection(null);
    controller.reset();
    expect(controller.selectedTool).toEqual({
      type: "operation",
      tool: "inspect"
    });
    expect(controller.selectedDirection).toBe(1);
  });

  it("uses the injected catalog name while preserving Sim unlock authority", () => {
    const fixture = createSplitterFixture(false);
    const controller = new BuildController(
      () => fixture.simulation,
      fixture.catalog
    );

    expect(
      controller.selectTool(
        buildingSelection(QA_SPLITTER_ID)
      )
    ).toEqual({
      key: "notice.tool.building-locked",
      values: { building: QA_NAME_KEY }
    });
    expect(controller.previewAt({ x: 8, y: 8 })).toMatchObject({
      mode: "place",
      allowed: false,
      reason: "locked",
      buildingId: QA_SPLITTER_ID,
      runtimeKind: "splitter"
    });
  });

  it("keeps the omitted-catalog constructor on the production default", () => {
    const simulation = new Simulation(
      0x53_33_13,
      SIMULATION_CONTENT
    );
    const controller = new BuildController(() => simulation);

    expect(controller.selectedTool).toEqual({
      type: "operation",
      tool: "inspect"
    });
  });
});

function createSplitterFixture(unlocked: boolean): {
  readonly catalog: ContentCatalog;
  readonly simulation: Simulation;
} {
  const itemIds = CONTENT_CATALOG.items.map(({ id }) => id);
  const building: BuildingDefinition = {
    id: QA_SPLITTER_ID,
    runtimeKind: "splitter",
    behavior: "transport.round-robin-splitter-v1",
    placeable: true,
    nameKey: QA_NAME_KEY,
    loreNameKey: null,
    descriptionKey:
      "content.building.qa.precision-splitter.description",
    footprint: [{ right: 0, back: 0 }],
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: 1 },
        acceptsItemIds: itemIds
      },
      {
        id: "output.left",
        kind: "output",
        side: "left",
        offset: { right: -1, back: 0 },
        acceptsItemIds: itemIds
      },
      {
        id: "output.right",
        kind: "output",
        side: "right",
        offset: { right: 1, back: 0 },
        acceptsItemIds: itemIds
      }
    ],
    supportedRecipeIds: [],
    assetSetId: "asset.building.transport-belt",
    unlockId: unlocked ? null : "unlock.precision-routing",
    stats: { progressPerTick: 145 }
  };
  const unlocks = CONTENT_CATALOG.unlocks.map((unlock) =>
    !unlocked && unlock.id === "unlock.precision-routing"
      ? {
          ...unlock,
          grantedContentIds: [
            ...unlock.grantedContentIds,
            QA_SPLITTER_ID
          ]
        }
      : unlock
  );
  const initiallyUnlockedContentIds = unlocked
    ? [
        QA_SPLITTER_ID,
        ...CONTENT_CATALOG.initiallyUnlockedContentIds
      ]
    : CONTENT_CATALOG.initiallyUnlockedContentIds;
  const catalog: ContentCatalog = {
    ...CONTENT_CATALOG,
    contentVersion: "test.web-controller-injection.1",
    buildings: [building, ...CONTENT_CATALOG.buildings],
    buildCatalogEntries: [
      {
        buildingId: QA_SPLITTER_ID,
        groupId: "build-group.logistics.distribution",
        order: 10,
        revealPolicy: "visible"
      },
      ...CONTENT_CATALOG.buildCatalogEntries
    ],
    unlocks,
    initiallyUnlockedContentIds
  };
  validateContentCatalog(catalog);

  const simulationContent: SimulationContent = {
    ...SIMULATION_CONTENT,
    contentVersion: catalog.contentVersion,
    rulesetVersion: catalog.contentVersion,
    buildings: [
      {
        id: QA_SPLITTER_ID,
        runtimeKind: "splitter",
        behavior: "transport.round-robin-splitter-v1",
        placeable: true,
        footprint: building.footprint,
        ports: building.ports.map(
          ({ id, kind, side, offset }) => ({
            id,
            kind,
            side,
            offset
          })
        ),
        stats: {}
      },
      ...SIMULATION_CONTENT.buildings
    ],
    unlocks,
    initiallyUnlockedContentIds
  };
  validateSimulationContent(simulationContent);
  return {
    catalog,
    simulation: new Simulation(
      0x53_33_12,
      simulationContent
    )
  };
}
