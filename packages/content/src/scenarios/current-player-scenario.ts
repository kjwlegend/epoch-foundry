import type {
  CivilizationDefinitionPort,
  GridBounds,
  GridPosition
} from "@fluxloom/sim";
import { resolveBuildingPortTargets } from "@fluxloom/sim";
import { FOUNDATION_BUILDINGS } from "../buildings/foundation-buildings";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION,
  CURRENT_PLAYER_CONTENT_VERSION,
  CURRENT_PLAYER_RULESET_VERSION,
  CURRENT_PLAYER_SCENARIO_ID,
  CURRENT_PLAYER_WORLD_GENERATION_VERSION
} from "../runtime/current-player-content";

const CURRENT_PLAYER_HUB_BUILDING = FOUNDATION_BUILDINGS.find(
  (building) =>
    building.id === CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.buildingId
);
if (!CURRENT_PLAYER_HUB_BUILDING) {
  throw new Error("MVP scenario cannot resolve building.hub");
}
const CURRENT_PLAYER_HUB_INPUT_PORT = resolveBuildingPortTargets(
  CURRENT_PLAYER_HUB_BUILDING,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.position,
  0
).find((port) => port.portId === "input.all" && port.kind === "input");
if (!CURRENT_PLAYER_HUB_INPUT_PORT) {
  throw new Error("MVP scenario requires the Content-owned input.all port");
}

export interface CurrentPlayerScenarioFixture {
  readonly id: typeof CURRENT_PLAYER_SCENARIO_ID;
  readonly version: number;
  readonly contentVersion: typeof CURRENT_PLAYER_CONTENT_VERSION;
  readonly rulesetVersion: typeof CURRENT_PLAYER_RULESET_VERSION;
  readonly worldGenerationVersion: typeof CURRENT_PLAYER_WORLD_GENERATION_VERSION;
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

export interface CurrentPlayerScenarioGeometry {
  readonly bounds: GridBounds;
  readonly cellCount: number;
  readonly footprint: readonly GridPosition[];
}

export interface CurrentPlayerScenarioValidationEvidence {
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

export const CURRENT_PLAYER_SCENARIO: CurrentPlayerScenarioFixture =
  Object.freeze({
    id: CURRENT_PLAYER_SCENARIO_ID,
    version: 9,
    contentVersion: CURRENT_PLAYER_CONTENT_VERSION,
    rulesetVersion: CURRENT_PLAYER_RULESET_VERSION,
    worldGenerationVersion: CURRENT_PLAYER_WORLD_GENERATION_VERSION,
    seed: 0,
    playableBounds: CURRENT_PLAYER_CIVILIZATION_DEFINITION.worldBounds,
    hub: Object.freeze({
      buildingId: CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.buildingId,
      position: CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.position,
      inputPortId: "input.all" as const,
      inputPortPosition: Object.freeze({
        ...CURRENT_PLAYER_HUB_INPUT_PORT.position
      }),
      clearanceRadius: 3 as const
    }),
    outpost: Object.freeze({
      settlementId: CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.id,
      anchor: CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.position,
      inputPortId: "input.primary" as const,
      inputPortPosition: Object.freeze({ x: 11, y: 8 }),
      clearanceRadius: 1 as const
    }),
    requiredWoodSource: Object.freeze({
      position: Object.freeze({ x: -6, y: 0 }),
      resourceNodeId: "resource-node.forest" as const
    })
  });
