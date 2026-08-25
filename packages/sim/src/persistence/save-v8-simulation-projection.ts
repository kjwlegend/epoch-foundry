import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { CivilizationState } from "../domain/civilization-model";
import {
  DELIVERY_RATE_WINDOW_TICKS,
  type BuildingState,
  type SimulationContent
} from "../domain/simulation-model";
import { isBufferedTuner } from "../domain/buffered-processor-state";
import type { SaveGameV7 } from "./save-schema";
import {
  createSaveGameV8,
  type SaveGameV8
} from "./save-v8-schema";
import { decodeSaveGameV8State } from "./save-v8-codec";
import { validateCivilizationState, type ValidatedCivilizationState } from "../systems/civilization-state-validation";
import {
  mappingIsSatisfied
} from "../domain/civilization-research-projection";
import type { ObjectiveTechnologyMappingPort } from "../domain/civilization-logistics-bridge-composition";

export interface SimulationSaveV8Projection {
  readonly base: SaveGameV7;
  readonly civilizationState: ValidatedCivilizationState;
}

export function createSimulationSaveGameV8(
  base: SaveGameV7,
  state: CivilizationState,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): SaveGameV8 {
  const validated = validateCivilizationState(state, definition);
  return createSaveGameV8(
    { base: cloneV7(base, content), state: validated },
    definition,
    content
  );
}

export function decodeSimulationSaveGameV8(
  serialized: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  mapping: ObjectiveTechnologyMappingPort | null
): SimulationSaveV8Projection {
  const decoded = decodeSaveGameV8State(serialized, definition, content);
  if (mapping && !mappingIsSatisfied(
    decoded.civilizationState,
    mapping,
    new Set(decoded.save.progression.completedObjectiveIds)
  )) {
    throw new Error("V8 civilization objective and technology facts are inconsistent");
  }
  return {
    base: cloneV7(decoded.save, content),
    civilizationState: decoded.civilizationState
  };
}

function cloneV7(
  value: SaveGameV7 | SaveGameV8,
  content: SimulationContent
): SaveGameV7 {
  return {
    schemaVersion: 7,
    contentVersion: content.contentVersion,
    rulesetVersion: content.rulesetVersion,
    seed: value.seed,
    tick: value.tick,
    fractionalTicks: value.fractionalTicks,
    delivered: value.delivered,
    deliveredByItem: { ...value.deliveredByItem },
    nextItemId: value.nextItemId,
    buildings: value.buildings.map(cloneSavedBuilding),
    deliveryRecords: value.deliveryRecords.map((record) => ({ ...record })),
    buildingRuntime: value.buildingRuntime.map((runtime) => ({
      ...runtime,
      position: { ...runtime.position },
      outputTicks: runtime.outputTicks.filter(
        (outputTick) =>
          outputTick > value.tick - DELIVERY_RATE_WINDOW_TICKS
      )
    })),
    progression: {
      ...value.progression,
      completedObjectiveIds: [...value.progression.completedObjectiveIds],
      unlockedContentIds: [...value.progression.unlockedContentIds],
      tutorialFacts: value.progression.tutorialFacts.map((fact) => ({ ...fact })),
      sustainedObjectives: value.progression.sustainedObjectives.map((objective) => ({ ...objective }))
    }
  };
}

function cloneSavedBuilding(building: BuildingState): BuildingState {
  if (building.kind === "passive") {
    return {
      buildingId: building.buildingId,
      kind: "passive",
      position: { ...building.position },
      direction: building.direction,
      item: null
    };
  }
  if (building.kind === "extractor") {
    return {
      ...building,
      position: { ...building.position },
      sourceStates: building.sourceStates.map((source) => ({ ...source, position: { ...source.position } })),
      outputQueue: building.outputQueue.map((item) => ({ ...item }))
    };
  }
  if (building.kind === "splitter-four-phase") {
    return {
      ...building,
      position: { ...building.position },
      inputLeftItem: building.inputLeftItem
        ? { ...building.inputLeftItem }
        : null,
      inputRightItem: building.inputRightItem
        ? { ...building.inputRightItem }
        : null
    };
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    return {
      ...building,
      position: { ...building.position },
      item: null,
      inputBuffer: building.inputBuffer.map((item) => ({ ...item })),
      activeInputItems: building.activeInputItems.map((item) => ({ ...item })),
      outputQueue: building.outputQueue.map((item) => ({ ...item }))
    };
  }
  return {
    ...building,
    position: { ...building.position },
    item: building.item ? { ...building.item } : null
  };
}
