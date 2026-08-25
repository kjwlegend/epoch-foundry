import {
  CURRENT_ERA_PRESENTATION_REGISTRY_V1
} from "@fluxloom/content";
import type {
  PublishedHeadquartersPresentation
} from "@fluxloom/content";
import type {
  RuntimeEraId
} from "../../application/civilization/era-id";
import type {
  CurrentBuildingIdentityVisual
} from "./v5-current-player-visuals";

export type HeadquartersEraVisualDiagnostic =
  | "active-era-unavailable"
  | "unknown-era"
  | "headquarters-frame-not-published-for-era"
  | "published-visual-not-loaded"
  | "published-visual-drift";

export interface HeadquartersEraVisualResolution {
  /** Authoritative civilization era requested by the renderer. */
  readonly requestedEraId: RuntimeEraId | null;
  /** Era whose published visual is actually being drawn. */
  readonly resolvedEraId: RuntimeEraId | null;
  readonly visual: CurrentBuildingIdentityVisual | null;
  readonly exactMatch: boolean;
  readonly diagnostic: HeadquartersEraVisualDiagnostic | null;
}

/**
 * Resolve an HQ identity from an explicit era-indexed publication map.
 *
 * The resolver never infers asset IDs from an era name. A missing later-era
 * publication fails closed while preserving the authoritative requested era
 * for diagnostics. Adding another era therefore requires only a published map
 * entry; no A/B branch or inferred asset ID is added to rendering.
 */
export function resolveHeadquartersEraVisual(
  activeEraId: RuntimeEraId | null | undefined,
  visualsByEraId: ReadonlyMap<RuntimeEraId, CurrentBuildingIdentityVisual>
): HeadquartersEraVisualResolution {
  if (activeEraId == null) {
    return unavailable(null, "active-era-unavailable");
  }
  const contract = CURRENT_ERA_PRESENTATION_REGISTRY_V1.get(activeEraId);
  if (!contract) {
    return unavailable(activeEraId, "unknown-era");
  }
  if (contract.availability === "unavailable") {
    return unavailable(activeEraId, contract.unavailableReason);
  }
  const exact = visualsByEraId.get(activeEraId);
  if (!exact) {
    return unavailable(activeEraId, "published-visual-not-loaded");
  }
  if (!visualMatchesContract(exact, contract.headquarters)) {
    return unavailable(activeEraId, "published-visual-drift");
  }
  return {
    requestedEraId: activeEraId,
    resolvedEraId: activeEraId,
    visual: exact,
    exactMatch: true,
    diagnostic: null
  };
}

function unavailable(
  requestedEraId: RuntimeEraId | null,
  diagnostic: HeadquartersEraVisualDiagnostic
): HeadquartersEraVisualResolution {
  return {
    requestedEraId,
    resolvedEraId: null,
    visual: null,
    exactMatch: false,
    diagnostic
  };
}

function visualMatchesContract(
  visual: CurrentBuildingIdentityVisual,
  contract: PublishedHeadquartersPresentation
): boolean {
  if (
    visual.buildingId !== "building.hub" ||
    visual.assetId !== contract.contentAssetSetId ||
    !samePair(visual.footprint, contract.footprint) ||
    !samePair(visual.body.logicalSize, contract.logicalSize) ||
    !samePair(visual.contactShadow.logicalSize, contract.logicalSize) ||
    !samePair(visual.body.anchor, contract.anchor) ||
    !samePair(visual.contactShadow.anchor, contract.anchor)
  ) {
    return false;
  }
  const requiresEmissive = contract.frames.some(({ role }) => role === "emissive");
  if (requiresEmissive !== (visual.emissive !== null)) return false;
  return visual.emissive === null || (
    samePair(visual.emissive.logicalSize, contract.logicalSize) &&
    samePair(visual.emissive.anchor, contract.anchor)
  );
}

function samePair(
  left: readonly [number, number],
  right: readonly [number, number]
): boolean {
  return left[0] === right[0] && left[1] === right[1];
}
