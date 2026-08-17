import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import type {
  MvpV2BackendEvidence,
  MvpV2SaveWriteObservation,
  MvpV2StorageSnapshot,
  MvpV2ValidImportEvidence
} from "./mvp-save-evidence-contract";

interface MvpSaveImportIssues {
  readonly missing: readonly string[];
  readonly violations: readonly string[];
}

export function evaluateMvpSaveValidImport(
  backend: MvpV2BackendEvidence | null
): MvpSaveImportIssues {
  const missing: string[] = [];
  const violations: string[] = [];
  if (!backend || !backend.validImport) {
    missing.push("valid import transaction evidence");
    return { missing, violations };
  }
  const valid = backend.validImport;
  if (!valid.accepted) violations.push(`${backend.backend} valid import was rejected`);
  if (!valid.fullValidationCompletedBeforeWrite) {
    violations.push(`${backend.backend} valid import wrote before complete validation`);
  }
  if (!valid.readBackValidated) missing.push(`${backend.backend} valid import read-back validation`);
  if (valid.exactReadBackPayloadMatch === null) missing.push(`${backend.backend} exact read-back payload match`);
  else if (!valid.exactReadBackPayloadMatch) violations.push(`${backend.backend} read-back payload mismatch`);
  if (!valid.before || !valid.after) {
    missing.push(`${backend.backend} named slot snapshots before/after`);
    return { missing, violations };
  }

  const activeBefore = valid.before.activeSlotId;
  if (!activeBefore) {
    missing.push(`${backend.backend} active V8 slot before`);
  } else {
    const activeSlot = findSlot(valid.before, activeBefore);
    if (!activeSlot) missing.push(`${backend.backend} named healthy active V8 slot snapshot`);
    else if (!isHealthyV8Slot(activeSlot)) {
      violations.push(`${backend.backend} pre-save target was not a healthy V8 slot`);
    }
  }

  const createdSlotId = valid.createdSlotId;
  if (!createdSlotId) {
    missing.push(`${backend.backend} created slot ID`);
    return { missing, violations };
  }
  if (valid.before.visibleSlotIds.includes(createdSlotId)) {
    violations.push(`${backend.backend} exposed the fresh slot before atomic commit`);
  }
  const beforeSlotIds = new Set(valid.before.slots.map(({ slotId }) => slotId));
  const afterCreated = findSlot(valid.after, createdSlotId);
  if (beforeSlotIds.has(createdSlotId)) violations.push(`${backend.backend} reused an existing slot ID`);
  if (!afterCreated) violations.push(`${backend.backend} created slot is absent after import`);
  else if (!isHealthyV8Slot(afterCreated)) violations.push(`${backend.backend} created slot is not a healthy V8 slot`);
  if (!valid.after.visibleSlotIds.includes(createdSlotId)) {
    violations.push(`${backend.backend} did not publish the created slot at commit`);
  }
  if (valid.after.activeSlotId !== createdSlotId) {
    violations.push(`${backend.backend} did not activate the created slot at the same commit`);
  }
  const afterActive = findSlot(valid.after, activeBefore ?? "");
  if (!afterActive || !isHealthyV8Slot(afterActive)) {
    violations.push(`${backend.backend} original active slot was not kept as a healthy validated V8 slot`);
  }
  if (valid.requestedExistingSlotId === createdSlotId) {
    violations.push(`${backend.backend} reused the requested existing slot`);
  }

  for (const beforeSlot of valid.before.slots) {
    const afterSlot = findSlot(valid.after, beforeSlot.slotId);
    if (!afterSlot) {
      violations.push(`${backend.backend} removed existing slot ${beforeSlot.slotId}`);
      continue;
    }
    if (
      beforeSlot.slotId !== activeBefore &&
      (afterSlot.schemaVersion !== beforeSlot.schemaVersion ||
        afterSlot.canonicalSha256 !== beforeSlot.canonicalSha256 ||
        afterSlot.backupSha256 !== beforeSlot.backupSha256)
    ) {
      violations.push(`${backend.backend} changed unrelated existing slot ${beforeSlot.slotId}`);
    }
  }

  evaluateValidImportObservations(
    valid.writeObservations,
    activeBefore,
    createdSlotId,
    valid.before,
    valid.after,
    backend.backend,
    missing,
    violations
  );
  compareCallCounts(valid.transaction.repositoryCallCounts, valid.writeObservations, `${backend.backend} valid import`, missing, violations);
  return { missing, violations };
}

function evaluateValidImportObservations(
  observations: readonly MvpV2SaveWriteObservation[],
  activeBefore: string | null,
  createdSlotId: string,
  before: MvpV2StorageSnapshot,
  after: MvpV2StorageSnapshot,
  backend: string,
  missing: string[],
  violations: string[]
): void {
  const expected = [
    ["pre-save", "write"],
    ["create", "create"],
    ["read", "read"],
    ["validate", "validate"],
    ["commit", "commit"]
  ] as const;
  if (observations.length !== expected.length) {
    violations.push(`${backend} valid import did not provide exactly five ordered observations`);
    return;
  }
  const ordered = observations.every(
    (observation, index) =>
      observation.phase === expected[index]![0] &&
      observation.operation === expected[index]![1] &&
      (index === 0 || observation.order > observations[index - 1]!.order)
  );
  if (!ordered) violations.push(`${backend} valid import observations are not ordered by phase`);

  const preSave = observations[0]!;
  if (
    preSave.targetSlotId !== activeBefore ||
    !preSave.attempted ||
    !preSave.committed ||
    preSave.schemaVersion !== CURRENT_MVP_SAVE_SCHEMA_VERSION ||
    preSave.activeSlotId !== activeBefore ||
    !sameIds(preSave.visibleSlotIds, before.visibleSlotIds) ||
    preSave.visibleIndexHash !== before.visibleIndexHash
  ) {
    violations.push(`${backend} did not pre-save the original active V8 slot exactly once`);
  }

  for (const observation of observations.slice(1, 4)) {
    if (
      observation.targetSlotId !== createdSlotId ||
      !observation.attempted ||
      observation.committed ||
      observation.activeSlotId !== activeBefore ||
      observation.visibleSlotIds.includes(createdSlotId) ||
      observation.visibleIndexHash !== before.visibleIndexHash
    ) {
      violations.push(`${backend} exposed or activated the created slot before atomic commit`);
    }
  }

  const commit = observations[4]!;
  if (
    commit.targetSlotId !== createdSlotId ||
    !commit.attempted ||
    !commit.committed ||
    commit.activeSlotId !== createdSlotId ||
    !sameIds(commit.visibleSlotIds, after.visibleSlotIds) ||
    commit.visibleIndexHash !== after.visibleIndexHash
  ) {
    violations.push(`${backend} did not atomically publish and activate the created slot`);
  }
  if (!sameIds(after.visibleSlotIds, after.slots.map(({ slotId }) => slotId))) {
    missing.push(`${backend} final visible slot index`);
  }
}

function isHealthyV8Slot(slot: NonNullable<MvpV2StorageSnapshot["slots"]>[number]): boolean {
  return slot.schemaVersion === CURRENT_MVP_SAVE_SCHEMA_VERSION &&
    isSha256Digest(slot.canonicalSha256) &&
    (slot.backupSha256 === null || isSha256Digest(slot.backupSha256));
}

function isSha256Digest(value: string | null): value is string {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

function compareCallCounts(
  counts: MvpV2ValidImportEvidence["transaction"]["repositoryCallCounts"],
  observations: readonly MvpV2SaveWriteObservation[],
  label: string,
  missing: string[],
  violations: string[]
): void {
  if (!counts) {
    missing.push(`${label} exact repository call counts`);
    return;
  }
  const expected = { write: 0, create: 0, read: 0, validate: 0, commit: 0, delete: 0 };
  for (const observation of observations) {
    if (observation.attempted) expected[observation.operation] += 1;
  }
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    if (counts[key] !== expected[key]) violations.push(`${label} call count ${key} does not match ordered observations`);
  }
}

function findSlot(snapshot: MvpV2StorageSnapshot, slotId: string) {
  return snapshot.slots.find((slot) => slot.slotId === slotId);
}

function sameIds(first: readonly string[], second: readonly string[]): boolean {
  const sortedFirst = [...first].sort();
  const sortedSecond = [...second].sort();
  return sortedFirst.length === sortedSecond.length &&
    sortedFirst.every((id, index) => id === sortedSecond[index]);
}
