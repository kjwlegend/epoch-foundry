import {
  CURRENT_ERA_IDS,
  type CurrentEraId
} from "../catalog/era-registry";
import type {
  EraHeadquartersPresentationContract,
  EraPresentationRegistryV1,
  HeadquartersVisualRole,
  PresentationFileEvidence
} from "./era-presentation-contract";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const REQUIRED_HEADQUARTERS_ROLES = Object.freeze([
  "body",
  "contact-shadow",
  "emissive"
] as const satisfies readonly HeadquartersVisualRole[]);

export function validateEraPresentationRegistryV1(
  registry: EraPresentationRegistryV1
): readonly string[] {
  const errors: string[] = [];
  if (registry.contractVersion !== "era-headquarters-presentation.v1") {
    errors.push("presentation registry contract version is invalid");
  }
  if (registry.entries.length !== CURRENT_ERA_IDS.length) {
    errors.push("presentation registry must cover all current eras");
  }

  const seenEraIds = new Set<CurrentEraId>();
  const seenAvailableAssetSetIds = new Set<string>();
  for (const [index, entry] of registry.entries.entries()) {
    const eraId = entry.eraId;
    if (entry.eraId !== CURRENT_ERA_IDS[index]) {
      errors.push(`presentation registry order is invalid at ${entry.eraId}`);
    }
    if (seenEraIds.has(entry.eraId)) {
      errors.push(`presentation registry duplicates ${entry.eraId}`);
    }
    seenEraIds.add(entry.eraId);
    if (entry.headquartersBuildingDefinitionId !== "building.hub") {
      errors.push(`${entry.eraId} headquarters definition is invalid`);
    }
    validateFamilyEvidence(entry, errors);

    if (entry.availability === "unavailable") {
      if (entry.headquarters !== null || entry.unavailableReason === null) {
        errors.push(`${eraId} unavailable contract contains an asset`);
      }
      if (entry.auditedBuildingFamily.headquartersFramePresent) {
        errors.push(`${entry.eraId} unavailable contract claims an HQ frame`);
      }
      continue;
    }

    if (entry.unavailableReason !== null) {
      errors.push(`${eraId} available contract has an unavailable reason`);
    }
    if (!entry.auditedBuildingFamily.headquartersFramePresent) {
      errors.push(`${entry.eraId} available contract lacks an audited HQ frame`);
    }
    const headquarters = entry.headquarters;
    if (seenAvailableAssetSetIds.has(headquarters.contentAssetSetId)) {
      errors.push(
        `presentation registry reuses HQ asset ${headquarters.contentAssetSetId}`
      );
    }
    seenAvailableAssetSetIds.add(headquarters.contentAssetSetId);
    for (const evidence of [
      headquarters.manifest,
      headquarters.frameData,
      headquarters.currentPlayerRegistry.manifest
    ]) {
      validateFileEvidence(entry.eraId, evidence, errors);
    }
    if (
      headquarters.currentPlayerRegistry.registryId !==
      "v5-current-player-visuals-v1"
    ) {
      errors.push(`${entry.eraId} current-player registry is invalid`);
    }
    if (!headquarters.publication.runtimePublication) {
      errors.push(`${entry.eraId} HQ is not runtime-published`);
    }
    if (
      !validPositivePair(headquarters.footprint) ||
      !validPositivePair(headquarters.logicalSize) ||
      !validAnchor(headquarters.anchor)
    ) {
      errors.push(`${entry.eraId} HQ geometry is invalid`);
    }
    if (headquarters.frames.length !== REQUIRED_HEADQUARTERS_ROLES.length) {
      errors.push(`${entry.eraId} HQ role coverage is incomplete`);
    }
    const roles = new Set<HeadquartersVisualRole>();
    for (const frame of headquarters.frames) {
      roles.add(frame.role);
      if (frame.stableAssetId !== headquarters.contentAssetSetId) {
        errors.push(`${entry.eraId} HQ role has a mismatched stable asset ID`);
      }
      validateFileEvidence(entry.eraId, frame.densityFrames["1x"], errors);
      validateFileEvidence(entry.eraId, frame.densityFrames["2x"], errors);
    }
    if (
      REQUIRED_HEADQUARTERS_ROLES.some((role) => !roles.has(role)) ||
      roles.size !== REQUIRED_HEADQUARTERS_ROLES.length
    ) {
      errors.push(`${entry.eraId} HQ roles are not unique and complete`);
    }
  }

  for (const eraId of CURRENT_ERA_IDS) {
    if (!seenEraIds.has(eraId) || registry.get(eraId)?.eraId !== eraId) {
      errors.push(`presentation registry cannot resolve ${eraId}`);
    }
  }
  if (registry.get("era.unknown") !== null) {
    errors.push("presentation registry must fail closed for unknown eras");
  }
  return Object.freeze(errors);
}

function validateFamilyEvidence(
  entry: EraHeadquartersPresentationContract,
  errors: string[]
): void {
  const family = entry.auditedBuildingFamily;
  if (!family.manifestId || !family.status) {
    errors.push(`${entry.eraId} building-family evidence is incomplete`);
  }
  validateFileEvidence(entry.eraId, family.manifest, errors);
}

function validateFileEvidence(
  eraId: CurrentEraId,
  evidence: PresentationFileEvidence,
  errors: string[]
): void {
  if (!evidence.path.startsWith("assets/") || !SHA256_PATTERN.test(evidence.sha256)) {
    errors.push(`${eraId} presentation file evidence is invalid`);
  }
}

function validPositivePair(value: readonly [number, number]): boolean {
  return value.every((part) => Number.isFinite(part) && part > 0);
}

function validAnchor(value: readonly [number, number]): boolean {
  return value.every((part) => Number.isFinite(part) && part >= 0 && part <= 1);
}
