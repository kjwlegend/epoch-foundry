import type {
  CivilizationDefinitionPort,
  GridBounds,
  GridPosition
} from "@fluxloom/sim";
import { resolveBuildingPortTargets } from "@fluxloom/sim";
import { MATERIAL_BUILDINGS } from "../buildings/material-buildings";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO_ID,
  MVP_CONTENT_VERSION,
  MVP_RULESET_VERSION,
  MVP_WORLD_GENERATION_VERSION
} from "./fireseed-frontier-mvp-content";

const MVP_HUB_BUILDING = MATERIAL_BUILDINGS.find(
  (building) => building.id === MVP_CIVILIZATION_DEFINITION.headquarters.buildingId
);
if (!MVP_HUB_BUILDING) {
  throw new Error("MVP scenario cannot resolve building.hub");
}
const MVP_HUB_INPUT_PORT = resolveBuildingPortTargets(
  MVP_HUB_BUILDING,
  MVP_CIVILIZATION_DEFINITION.headquarters.position,
  0
).find((port) => port.portId === "input.all" && port.kind === "input");
if (!MVP_HUB_INPUT_PORT) {
  throw new Error("MVP scenario requires the Content-owned input.all port");
}

export interface MvpScenarioFixture {
  readonly id: typeof MVP_SCENARIO_ID;
  readonly version: number;
  readonly contentVersion: typeof MVP_CONTENT_VERSION;
  readonly rulesetVersion: typeof MVP_RULESET_VERSION;
  readonly worldGenerationVersion: typeof MVP_WORLD_GENERATION_VERSION;
  readonly seed: number;
  readonly playableBounds: GridBounds;
  readonly hub: {
    readonly buildingId: "building.hub";
    readonly position: GridPosition;
    readonly inputPortId: "input.all";
    readonly inputPortPosition: GridPosition;
    readonly clearanceRadius: 3;
  };
  readonly outpost: {
    readonly settlementId: CivilizationDefinitionPort["settlement"]["id"];
    readonly anchor: GridPosition;
    readonly inputPortId: "input.primary";
    readonly inputPortPosition: GridPosition;
    readonly clearanceRadius: 1;
  };
  readonly requiredWoodSource: {
    readonly position: GridPosition;
    readonly resourceNodeId: "resource-node.forest";
  };
}

export interface MvpScenarioGeometry {
  readonly bounds: GridBounds;
  readonly cellCount: number;
  readonly footprint: readonly GridPosition[];
}

export interface MvpScenarioValidationEvidence {
  readonly scenarioId: string;
  readonly seed: number;
  readonly cellCount: number;
  readonly bounds: GridBounds;
  readonly hubPosition: GridPosition;
  readonly hubInputPortPosition: GridPosition;
  readonly outpostAnchor: GridPosition;
  readonly outpostInputPortPosition: GridPosition;
  readonly woodSourcePosition: GridPosition;
  readonly woodRoute: readonly GridPosition[];
}

export const MVP_SCENARIO: MvpScenarioFixture = Object.freeze({
  id: MVP_SCENARIO_ID,
  version: 9,
  contentVersion: MVP_CONTENT_VERSION,
  rulesetVersion: MVP_RULESET_VERSION,
  worldGenerationVersion: MVP_WORLD_GENERATION_VERSION,
  seed: 0,
  playableBounds: MVP_CIVILIZATION_DEFINITION.worldBounds,
  hub: Object.freeze({
    buildingId: MVP_CIVILIZATION_DEFINITION.headquarters.buildingId,
    position: MVP_CIVILIZATION_DEFINITION.headquarters.position,
    inputPortId: "input.all" as const,
    inputPortPosition: Object.freeze({ ...MVP_HUB_INPUT_PORT.position }),
    clearanceRadius: 3 as const
  }),
  outpost: Object.freeze({
    settlementId: MVP_CIVILIZATION_DEFINITION.settlement.id,
    anchor: MVP_CIVILIZATION_DEFINITION.settlement.position,
    inputPortId: "input.primary" as const,
    inputPortPosition: Object.freeze({ x: 11, y: 8 }),
    clearanceRadius: 1 as const
  }),
  requiredWoodSource: Object.freeze({
    position: Object.freeze({ x: -6, y: 0 }),
    resourceNodeId: "resource-node.forest" as const
  })
});
