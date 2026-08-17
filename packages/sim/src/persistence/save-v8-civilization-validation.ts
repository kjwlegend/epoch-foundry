import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { CivilizationConstructionState, CivilizationState, HeadquartersState, SettlementState, SupplyDeliveryRecord, SupplyTargetState } from "../domain/civilization-model";
import { normalizeSupplyTarget } from "../systems/civilization-supply";
import { isRecord, requireArray, requireExactFields, requireGridPosition, requireNonNegativeInteger, requirePositiveInteger } from "./save-value-validation";

export function validateV8Headquarters(value: unknown, tick: number, definition: CivilizationDefinitionPort): HeadquartersState {
  if (!isRecord(value)) throw new Error("Invalid saveV8.headquarters");
  requireExactFields(value, ["id", "buildingId", "position", "levelId", "project"], "saveV8.headquarters");
  const position = requireGridPosition(value.position, "saveV8.headquarters.position");
  if (value.id !== definition.headquarters.id || value.buildingId !== definition.headquarters.buildingId || position.x !== definition.headquarters.position.x || position.y !== definition.headquarters.position.y) throw new Error("SaveGame V8 headquarters identity is invalid");
  if (value.levelId !== definition.headquarters.initialLevelId && value.levelId !== definition.headquarters.awakenedLevelId) throw new Error("SaveGame V8 headquarters level is invalid");
  const project = value.project === null ? null : validateV8Project(value.project, definition.headquarters.project, tick);
  if (value.levelId === definition.headquarters.awakenedLevelId && project?.status !== "completed") throw new Error("Awakened HQ must have a completed project");
  if (value.levelId === definition.headquarters.initialLevelId && project?.status === "completed") throw new Error("HQ core cannot have a completed project");
  return { id: definition.headquarters.id, buildingId: definition.headquarters.buildingId, position, levelId: value.levelId as HeadquartersState["levelId"], project };
}

export function validateV8Settlement(value: unknown, tick: number, definition: CivilizationDefinitionPort): SettlementState {
  if (!isRecord(value)) throw new Error("Invalid saveV8.settlement");
  requireExactFields(value, ["id", "definitionId", "position", "established", "stageId", "project"], "saveV8.settlement");
  const position = requireGridPosition(value.position, "saveV8.settlement.position");
  if (value.id !== definition.settlement.id || value.definitionId !== definition.settlement.definitionId || value.established !== true || position.x !== definition.settlement.position.x || position.y !== definition.settlement.position.y) throw new Error("SaveGame V8 settlement identity is invalid");
  if (value.stageId !== definition.settlement.dormantStageId && value.stageId !== definition.settlement.outpostStageId) throw new Error("SaveGame V8 settlement stage is invalid");
  const project = value.project === null ? null : validateV8Project(value.project, definition.settlement.project, tick);
  if (value.stageId === definition.settlement.outpostStageId && project?.status !== "completed") throw new Error("Outpost stage requires a completed project");
  return { id: definition.settlement.id, definitionId: definition.settlement.definitionId, position, established: true, stageId: value.stageId as SettlementState["stageId"], project };
}

export function validateV8Project(value: unknown, definition: CivilizationDefinitionPort["headquarters"]["project"], tick: number): CivilizationConstructionState {
  if (!isRecord(value)) throw new Error("Invalid construction project");
  requireExactFields(value, ["projectId", "targetId", "status", "cost", "contributedItems", "progressTicks", "completionTicks"], "saveV8.project");
  if (value.projectId !== definition.projectId || value.targetId !== definition.targetId) throw new Error("SaveGame V8 project identity is invalid");
  const cost = validateStacks(value.cost, "saveV8.project.cost", true);
  const contributedItems = validateStacks(value.contributedItems, "saveV8.project.contributedItems", false);
  if (JSON.stringify(cost) !== JSON.stringify(definition.cost)) throw new Error("SaveGame V8 project cost does not match definition");
  const progressTicks = requireNonNegativeInteger(value.progressTicks, "saveV8.project.progressTicks");
  const completionTicks = requirePositiveInteger(value.completionTicks, "saveV8.project.completionTicks");
  if (completionTicks !== definition.completionTicks || progressTicks > completionTicks) throw new Error("SaveGame V8 project ticks are invalid");
  const funded = cost.every((stack) => contributedItems.find((candidate) => candidate.itemId === stack.itemId)?.amount === stack.amount);
  const status = value.status;
  if (status !== "authorized" && status !== "waiting-materials" && status !== "constructing" && status !== "paused" && status !== "completed") throw new Error("SaveGame V8 project status is invalid");
  if (status === "completed" && (!funded || progressTicks !== completionTicks)) throw new Error("Completed project is not fully funded");
  if (status === "constructing" && (!funded || progressTicks >= completionTicks)) throw new Error("Constructing project is inconsistent");
  if ((status === "authorized" || status === "waiting-materials") && (funded || progressTicks !== 0)) throw new Error("Waiting project is inconsistent");
  if (status === "paused" && (funded || progressTicks === 0)) throw new Error("Paused project is inconsistent");
  if (tick < 0) throw new Error("Invalid saveV8.tick");
  return { projectId: definition.projectId, targetId: definition.targetId, status, cost, contributedItems, progressTicks, completionTicks };
}

export function validateV8SupplyTargets(value: unknown, tick: number, definition: CivilizationDefinitionPort): SupplyTargetState[] {
  const values = requireArray(value, "saveV8.supplyTargets");
  const expectedIds = [definition.headquarters.project.targetId, definition.settlement.sustainedSupply.targetId].sort();
  const targets = values.map((candidate) => validateV8SupplyTarget(candidate, tick, definition));
  const ids = targets.map((target) => target.targetId).sort();
  if (ids.length !== expectedIds.length || ids.some((id, index) => id !== expectedIds[index])) throw new Error("SaveGame V8 supply targets are incomplete");
  return targets.sort((first, second) => first.targetId.localeCompare(second.targetId));
}

function validateV8SupplyTarget(value: unknown, tick: number, definition: CivilizationDefinitionPort): SupplyTargetState {
  if (!isRecord(value)) throw new Error("Invalid saveV8.supplyTarget");
  requireExactFields(value, ["targetId", "itemId", "phase", "targetRatePerMinute", "measurementWindowTicks", "qualificationTicksRequired", "graceTicksAllowed", "status", "qualifiedTicks", "graceTicks", "interruptionReason", "deliveries"], "saveV8.supplyTarget");
  const targetId = value.targetId;
  const isConstruction = targetId === definition.headquarters.project.targetId;
  const isSustained = targetId === definition.settlement.sustainedSupply.targetId;
  if (!isConstruction && !isSustained) throw new Error("SaveGame V8 contains an unknown supply target");
  const itemId = isConstruction ? definition.headquarters.project.cost[0]?.itemId : definition.settlement.sustainedSupply.itemId;
  if (!itemId || value.itemId !== itemId) throw new Error("SaveGame V8 supply item does not match definition");
  const supply = isSustained ? definition.settlement.sustainedSupply : null;
  if ((supply && (value.targetRatePerMinute !== supply.targetRatePerMinute || value.measurementWindowTicks !== supply.measurementWindowTicks || value.qualificationTicksRequired !== supply.qualificationTicks || value.graceTicksAllowed !== supply.graceTicks)) || (!supply && (value.targetRatePerMinute !== 0 || value.measurementWindowTicks !== 0 || value.qualificationTicksRequired !== 0 || value.graceTicksAllowed !== 0))) throw new Error("SaveGame V8 supply target contract is invalid");
  const phase = value.phase;
  const status = value.status;
  if (phase !== "unavailable" && phase !== "construction" && phase !== "sustained") throw new Error("SaveGame V8 supply phase is invalid");
  if (status !== "idle" && status !== "qualifying" && status !== "qualified" && status !== "grace" && status !== "paused" && status !== "restored") throw new Error("SaveGame V8 supply status is invalid");
  const qualifiedTicks = requireNonNegativeInteger(value.qualifiedTicks, "saveV8.supplyTarget.qualifiedTicks");
  const graceTicks = requireNonNegativeInteger(value.graceTicks, "saveV8.supplyTarget.graceTicks");
  const interruptionReason = value.interruptionReason;
  if (interruptionReason !== "none" && interruptionReason !== "below-target-rate" && interruptionReason !== "grace-expired") throw new Error("SaveGame V8 supply interruption is invalid");
  const deliveries = requireArray(value.deliveries, "saveV8.supplyTarget.deliveries").map((candidate) => validateV8Delivery(candidate, itemId, tick));
  const target: SupplyTargetState = { targetId, itemId, phase, targetRatePerMinute: value.targetRatePerMinute as number, measurementWindowTicks: value.measurementWindowTicks as number, qualificationTicksRequired: value.qualificationTicksRequired as number, graceTicksAllowed: value.graceTicksAllowed as number, status, qualifiedTicks, graceTicks, interruptionReason, deliveries };
  const normalized = normalizeSupplyTarget(target, tick);
  if (phase !== "sustained" && (normalized.deliveries.length > 0 || status !== "idle" || qualifiedTicks !== 0 || graceTicks !== 0)) throw new Error("Construction target contains sustained state");
  if (status === "grace" && interruptionReason !== "below-target-rate") throw new Error("Grace supply interruption is inconsistent");
  if (status === "paused" && interruptionReason !== "grace-expired") throw new Error("Paused supply interruption is inconsistent");
  if (status === "qualified" && qualifiedTicks < (supply?.qualificationTicks ?? 0)) throw new Error("Qualified supply has insufficient progress");
  return normalized;
}

function validateV8Delivery(value: unknown, itemId: string, tick: number): SupplyDeliveryRecord {
  if (!isRecord(value)) throw new Error("Invalid saveV8.supplyTarget.delivery");
  requireExactFields(value, ["tick", "itemId", "amount"], "saveV8.supplyTarget.delivery");
  const deliveryTick = requireNonNegativeInteger(value.tick, "saveV8.supplyTarget.delivery.tick");
  if (deliveryTick > tick || value.itemId !== itemId) throw new Error("SaveGame V8 delivery is invalid");
  return { tick: deliveryTick, itemId: itemId as SupplyDeliveryRecord["itemId"], amount: requirePositiveInteger(value.amount, "saveV8.supplyTarget.delivery.amount") };
}

function validateStacks(value: unknown, label: string, positive: boolean): CivilizationConstructionState["cost"] {
  const values = requireArray(value, label).map((candidate) => {
    if (!isRecord(candidate)) throw new Error(`Invalid ${label}`);
    requireExactFields(candidate, ["itemId", "amount"], label);
    if (typeof candidate.itemId !== "string") throw new Error(`Invalid ${label}.itemId`);
    const amount = positive ? requirePositiveInteger(candidate.amount, `${label}.amount`) : requireNonNegativeInteger(candidate.amount, `${label}.amount`);
    return { itemId: candidate.itemId as CivilizationConstructionState["cost"][number]["itemId"], amount };
  });
  if (new Set(values.map((value) => value.itemId)).size !== values.length) throw new Error(`${label} contains duplicate items`);
  return values;
}
