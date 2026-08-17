import type { CivilizationDefinitionPort } from "./civilization-definition";
import type {
  CivilizationLogisticsBridgeDefinitionPort,
  PhysicalReceiverEndpoint
} from "./civilization-logistics-bridge-contract";
import type {
  CivilizationTechnologyId
} from "./civilization-model";
import type { GridPosition } from "./civilization-types";
import type { ObjectiveId } from "./simulation-model";
import type { SimulationContent } from "./simulation-model";
import type { MutableCivilizationState } from "../systems/civilization-state";
import { createCivilizationState } from "../systems/civilization-state";
import { validateCivilizationDefinition } from "../systems/civilization-definition-validation";
import { validateCivilizationLogisticsBridgeDefinition } from "../systems/civilization-logistics-bridge-validation";
import { validateObjectiveTechnologyMappingPort, emptyObjectiveTechnologyMapping } from "./civilization-research-projection";

export interface CivilizationBridgePhysicalReceiver {
  readonly endpoint: PhysicalReceiverEndpoint;
  readonly position: GridPosition;
}

export interface CivilizationLogisticsBridgeComposition {
  readonly definition: CivilizationLogisticsBridgeDefinitionPort;
  readonly receivers: readonly CivilizationBridgePhysicalReceiver[];
}

export interface CivilizationBridgeInputPosition {
  readonly receiverDefinitionId: string;
  readonly position: GridPosition;
}

/**
 * The composition is the only seam that binds a declarative C definition to
 * physical transport cells. It carries no caller-selected target identity.
 */
export function createCivilizationLogisticsBridgeComposition(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  inputPositions: readonly CivilizationBridgeInputPosition[]
): CivilizationLogisticsBridgeComposition {
  if (!Array.isArray(inputPositions) || inputPositions.length !== definition.receiverBindings.length) {
    throw new Error("civilization bridge requires exactly one physical position per receiver");
  }
  const bindingIds = new Set(definition.receiverBindings.map((binding) => binding.receiverDefinitionId));
  const positionByReceiver = new Map<string, GridPosition>();
  for (const entry of inputPositions) {
    assertExactKeys(entry, ["position", "receiverDefinitionId"], "physical receiver position");
    if (typeof entry.receiverDefinitionId !== "string" || !bindingIds.has(entry.receiverDefinitionId)) {
      throw new Error("physical receiver position references an unknown receiver");
    }
    if (positionByReceiver.has(entry.receiverDefinitionId)) {
      throw new Error("physical receiver position is duplicated");
    }
    assertGridPosition(entry.position, "physical receiver position");
    positionByReceiver.set(entry.receiverDefinitionId, { ...entry.position });
  }
  for (const binding of definition.receiverBindings) {
    if (!positionByReceiver.has(binding.receiverDefinitionId)) {
      throw new Error(`missing physical receiver position ${binding.receiverDefinitionId}`);
    }
  }
  const clonedDefinition = freezeDeep(cloneBridgeDefinition(definition));
  const receivers = clonedDefinition.receiverBindings.map((binding) => ({
    endpoint: freezeDeep({
      receiverDefinitionId: binding.receiverDefinitionId,
      anchor: { ...binding.anchor },
      inputPortId: binding.inputPortId
    }),
    position: freezeDeep({ ...positionByReceiver.get(binding.receiverDefinitionId)! })
  }));
  return freezeDeep({ definition: clonedDefinition, receivers });
}

export interface ObjectiveTechnologyMapping {
  readonly objectiveId: ObjectiveId;
  readonly technologyId: CivilizationTechnologyId;
}

/** Content-owned, read-only mapping; Sim validates and consumes it. */
export interface ObjectiveTechnologyMappingPort {
  readonly mappings: readonly ObjectiveTechnologyMapping[];
}

export interface CivilizationBridgeOptions {
  readonly composition: CivilizationLogisticsBridgeComposition;
  readonly objectiveTechnologyMapping?: ObjectiveTechnologyMappingPort;
}

export type SimulationCivilizationBridgeOptions = CivilizationBridgeOptions;

export interface PreparedCivilizationBridge {
  readonly definition: CivilizationDefinitionPort;
  readonly composition: CivilizationLogisticsBridgeComposition;
  readonly objectiveTechnologyMapping: ObjectiveTechnologyMappingPort;
  readonly state: MutableCivilizationState;
}

export function prepareCivilizationBridge(
  seed: number,
  content: SimulationContent,
  options?: SimulationCivilizationBridgeOptions
): PreparedCivilizationBridge | null {
  if (!options) return null;
  assertAllowedKeys(options, ["composition", "objectiveTechnologyMapping"]);
  const composition = normalizeComposition(options.composition);
  const definition = composition.definition;
  validateCivilizationDefinition(definition);
  validateCivilizationLogisticsBridgeDefinition(definition, content);
  const mapping = options.objectiveTechnologyMapping
    ? validateObjectiveTechnologyMappingPort(options.objectiveTechnologyMapping, content, definition)
    : emptyObjectiveTechnologyMapping();
  return {
    definition,
    composition,
    objectiveTechnologyMapping: mapping,
    state: createCivilizationState(seed, definition) as MutableCivilizationState
  };
}

function normalizeComposition(
  composition: CivilizationLogisticsBridgeComposition
): CivilizationLogisticsBridgeComposition {
  if (!composition || typeof composition !== "object" || !Array.isArray(composition.receivers)) {
    throw new Error("civilization bridge composition is invalid");
  }
  assertExactKeys(composition, ["definition", "receivers"], "civilization bridge composition");
  const bindings = composition.definition?.receiverBindings;
  if (!Array.isArray(bindings) || composition.receivers.length !== bindings.length) {
    throw new Error("civilization bridge composition receiver count is invalid");
  }
  const positions: CivilizationBridgeInputPosition[] = [];
  const seen = new Set<string>();
  const seenPhysicalPositions = new Set<string>();
  for (const receiver of composition.receivers) {
    if (!receiver || typeof receiver !== "object") throw new Error("civilization bridge receiver is invalid");
    assertExactKeys(receiver, ["endpoint", "position"], "civilization bridge receiver");
    assertExactKeys(receiver.endpoint, ["anchor", "inputPortId", "receiverDefinitionId"], "civilization bridge endpoint");
    assertGridPosition(receiver.endpoint.anchor, "civilization bridge endpoint anchor");
    assertGridPosition(receiver.position, "civilization bridge physical position");
    const binding = bindings.find((candidate) => candidate.receiverDefinitionId === receiver.endpoint.receiverDefinitionId);
    if (!binding || seen.has(receiver.endpoint.receiverDefinitionId) ||
        binding.inputPortId !== receiver.endpoint.inputPortId ||
        binding.anchor.x !== receiver.endpoint.anchor.x || binding.anchor.y !== receiver.endpoint.anchor.y) {
      throw new Error("civilization bridge composition endpoint does not match definition");
    }
    seen.add(receiver.endpoint.receiverDefinitionId);
    const physicalKey = `${receiver.position.x},${receiver.position.y}`;
    if (seenPhysicalPositions.has(physicalKey)) {
      throw new Error("civilization bridge physical receiver position is duplicated");
    }
    seenPhysicalPositions.add(physicalKey);
    positions.push({ receiverDefinitionId: receiver.endpoint.receiverDefinitionId, position: receiver.position });
  }
  if (seen.size !== bindings.length) throw new Error("civilization bridge composition is missing a receiver");
  return createCivilizationLogisticsBridgeComposition(composition.definition, positions);
}

function cloneBridgeDefinition(
  definition: CivilizationLogisticsBridgeDefinitionPort
): CivilizationLogisticsBridgeDefinitionPort {
  return {
    ...definition,
    worldBounds: { ...definition.worldBounds },
    transition: {
      ...definition.transition,
      grantedCapabilityIds: [...definition.transition.grantedCapabilityIds],
      grantedObjectiveIds: [...definition.transition.grantedObjectiveIds]
    },
    ...(definition.advancedTransitions
      ? {
          advancedTransitions: definition.advancedTransitions.map(
            (transition) => ({
              ...transition,
              automaticFacts: transition.automaticFacts.map((fact) => ({
                ...fact
              })),
              commitGrants: {
                ...transition.commitGrants,
                buildingIds: [...transition.commitGrants.buildingIds],
                revealedResourceNodeIds: [
                  ...transition.commitGrants.revealedResourceNodeIds
                ],
                capabilityIds: [...transition.commitGrants.capabilityIds]
              }
            })
          )
        }
      : {}),
    ...(definition.blockedEraQualifications
      ? {
          blockedEraQualifications: definition.blockedEraQualifications.map(
            (qualification) => ({
              ...qualification,
              automaticFacts: qualification.automaticFacts.map((fact) => ({
                ...fact
              }))
            })
          )
        }
      : {}),
    headquarters: {
      ...definition.headquarters,
      position: { ...definition.headquarters.position },
      footprint: definition.headquarters.footprint.map((position) => ({ ...position })),
      project: cloneProject(definition.headquarters.project)
    },
    settlement: {
      ...definition.settlement,
      position: { ...definition.settlement.position },
      footprint: definition.settlement.footprint.map((position) => ({ ...position })),
      project: cloneProject(definition.settlement.project),
      sustainedSupply: { ...definition.settlement.sustainedSupply }
    },
    receiverBindings: definition.receiverBindings.map((binding) => ({
      ...binding,
      anchor: { ...binding.anchor },
      acceptedItemIds: [...binding.acceptedItemIds]
    }))
  };
}

function cloneProject(
  project: CivilizationLogisticsBridgeDefinitionPort["headquarters"]["project"]
): CivilizationLogisticsBridgeDefinitionPort["headquarters"]["project"] {
  return {
    ...project,
    cost: project.cost.map((stack) => ({ ...stack }))
  };
}

function assertGridPosition(position: GridPosition, label: string): void {
  assertExactKeys(position, ["x", "y"], label);
  if (!Number.isSafeInteger(position.x) || !Number.isSafeInteger(position.y)) {
    throw new Error(`${label} must contain safe integer coordinates`);
  }
}

function assertExactKeys(value: object, keys: readonly string[], label: string): void {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw new Error(`${label} has unexpected fields`);
  }
}

function assertAllowedKeys(value: object, keys: readonly string[]): void {
  const allowed = new Set(keys);
  if (Object.keys(value).some((key) => !allowed.has(key))) {
    throw new Error("civilization bridge options contain unexpected fields");
  }
}

function freezeDeep<T>(value: T): T {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) freezeDeep(child);
  return value;
}
