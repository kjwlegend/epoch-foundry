import type {
  ContentCatalog,
  LightingPresentationCatalog,
  LightingProfileId,
  SolarAmbientTintProfileId
} from "@fluxloom/content";
import {
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION
} from "@fluxloom/content";
import { resolveBuildingSpatialLayout } from "@fluxloom/sim";
import type {
  BuildingSnapshot,
  CivilizationSnapshot,
  GridPosition
} from "@fluxloom/sim";
import type {
  RuntimeSolarCalendarViewModel
} from "./solar-calendar-view-model";

export interface RuntimeLightingEmitter {
  readonly bindingId: string;
  readonly carrierKind: "headquarters" | "settlement" | "building";
  readonly carrierId: string;
  readonly profileId: LightingProfileId;
  readonly position: { readonly x: number; readonly y: number };
  readonly rangeCells: number;
  readonly clarityPermille: number;
  readonly colorTemperatureKelvin: number;
}

export type RuntimeLightingPresentation =
  | {
      readonly status: "unavailable";
      readonly reason:
        | "calendar-unavailable"
        | "civilization-query-unavailable"
        | "revision-mismatch"
        | "lighting-definition-unavailable"
        | "carrier-layout-invalid";
      readonly simulationTick: number | null;
      readonly ambientClarityPermille: 1_000;
      readonly tintProfileId: "solar-tint.daylight-neutral";
      readonly emitters: readonly [];
    }
  | {
      readonly status: "available";
      readonly reason: null;
      readonly simulationTick: number;
      readonly ambientClarityPermille: number;
      readonly tintProfileId: SolarAmbientTintProfileId;
      readonly emitters: readonly RuntimeLightingEmitter[];
    };

export interface RuntimeLightingProjectionInput {
  readonly simulationTick: number;
  readonly calendar: RuntimeSolarCalendarViewModel;
  readonly civilization: CivilizationSnapshot | null;
  readonly buildings: readonly BuildingSnapshot[];
  readonly catalog: ContentCatalog;
  readonly lighting: LightingPresentationCatalog | null | undefined;
}

export function projectLightingPresentation(
  input: RuntimeLightingProjectionInput
): RuntimeLightingPresentation {
  if (input.calendar.status !== "available") {
    return unavailable("calendar-unavailable", null);
  }
  if (!input.civilization) {
    return unavailable(
      "civilization-query-unavailable",
      input.calendar.revision.simulationTick
    );
  }
  if (
    input.simulationTick !== input.calendar.revision.simulationTick ||
    input.civilization.tick !== input.simulationTick
  ) {
    return unavailable("revision-mismatch", input.simulationTick);
  }
  if (!isSupportedLightingCatalog(input.lighting)) {
    return unavailable("lighting-definition-unavailable", input.simulationTick);
  }

  const profiles = new Map(
    input.lighting.profiles.map((profile) => [profile.id, profile])
  );
  const emitters: RuntimeLightingEmitter[] = [];
  for (const binding of input.lighting.bindings) {
    const profile = profiles.get(binding.profileId);
    if (
      !profile ||
      !profile.activePhaseIds.includes(input.calendar.phase.phaseId)
    ) {
      continue;
    }
    if (binding.carrier.kind === "headquarters") {
      const headquarters = input.civilization.headquarters;
      if (
        headquarters.buildingId !== binding.carrier.definitionId
      ) {
        return unavailable("carrier-layout-invalid", input.simulationTick);
      }
      const definition = input.catalog.buildings.find(
        (candidate) => candidate.id === headquarters.buildingId
      );
      if (!definition) {
        return unavailable("carrier-layout-invalid", input.simulationTick);
      }
      const resolved = resolveBuildingSpatialLayout(
        definition,
        headquarters.position,
        0
      );
      if (!resolved.ok || resolved.layout.footprint.length === 0) {
        return unavailable("carrier-layout-invalid", input.simulationTick);
      }
      emitters.push(createEmitter(
        binding.id,
        "headquarters",
        headquarters.id,
        profile,
        footprintCenter(resolved.layout.footprint)
      ));
      continue;
    }

    if (binding.carrier.kind === "building") {
      const definition = input.catalog.buildings.find(
        (candidate) => candidate.id === binding.carrier.definitionId
      );
      if (!definition) {
        return unavailable("carrier-layout-invalid", input.simulationTick);
      }
      for (const building of input.buildings) {
        if (building.buildingId !== binding.carrier.definitionId) continue;
        const resolved = resolveBuildingSpatialLayout(
          definition,
          building.position,
          building.direction
        );
        if (!resolved.ok || resolved.layout.footprint.length === 0) {
          return unavailable("carrier-layout-invalid", input.simulationTick);
        }
        emitters.push(createEmitter(
          binding.id,
          "building",
          `${building.buildingId}@${building.position.x},${building.position.y}`,
          profile,
          footprintCenter(resolved.layout.footprint)
        ));
      }
      continue;
    }

    const settlement = input.civilization.settlement;
    if (
      settlement.definitionId !== binding.carrier.definitionId ||
      !settlement.established ||
      settlement.stageId !== binding.carrier.requiredStageId
    ) {
      continue;
    }
    const publicSettlement =
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition.settlement;
    if (
      publicSettlement.definitionId !== settlement.definitionId ||
      publicSettlement.footprint.length === 0
    ) {
      return unavailable("carrier-layout-invalid", input.simulationTick);
    }
    emitters.push(createEmitter(
      binding.id,
      "settlement",
      settlement.id,
      profile,
      footprintCenter(publicSettlement.footprint.map((offset) => ({
        x: settlement.position.x + offset.x,
        y: settlement.position.y + offset.y
      })))
    ));
  }

  return {
    status: "available",
    reason: null,
    simulationTick: input.simulationTick,
    ambientClarityPermille: input.calendar.ambient.clarityPermille,
    tintProfileId: input.calendar.ambient.tintProfileId,
    emitters: Object.freeze(emitters)
  };
}

function unavailable(
  reason: Extract<RuntimeLightingPresentation, { status: "unavailable" }>["reason"],
  simulationTick: number | null
): RuntimeLightingPresentation {
  return {
    status: "unavailable",
    reason,
    simulationTick,
    ambientClarityPermille: 1_000,
    tintProfileId: "solar-tint.daylight-neutral",
    emitters: []
  };
}

function isSupportedLightingCatalog(
  catalog: LightingPresentationCatalog | null | undefined
): catalog is LightingPresentationCatalog {
  return Boolean(
    catalog &&
    catalog.id === "lighting-presentation.fireseed-v1" &&
    catalog.definitionVersion === 1 &&
    catalog.profiles.length === 4 &&
    catalog.bindings.length === 4 &&
    catalog.profiles.every(
      (profile) =>
        profile.authorityMode === "presentation-only" &&
        profile.shape === "radial"
    ) &&
    catalog.bindings.every(
      (binding) =>
        binding.requiredRuntimeCapability === null &&
        binding.anchorPolicy === "resolved-footprint-center"
    )
  );
}

function footprintCenter(
  footprint: readonly GridPosition[]
): { readonly x: number; readonly y: number } {
  const sum = footprint.reduce(
    (total, position) => ({
      x: total.x + position.x,
      y: total.y + position.y
    }),
    { x: 0, y: 0 }
  );
  return {
    x: sum.x / footprint.length,
    y: sum.y / footprint.length
  };
}

function createEmitter(
  bindingId: string,
  carrierKind: RuntimeLightingEmitter["carrierKind"],
  carrierId: string,
  profile: LightingPresentationCatalog["profiles"][number],
  position: RuntimeLightingEmitter["position"]
): RuntimeLightingEmitter {
  return Object.freeze({
    bindingId,
    carrierKind,
    carrierId,
    profileId: profile.id,
    position: Object.freeze({ ...position }),
    rangeCells: profile.rangeCells,
    clarityPermille: profile.clarityPermille,
    colorTemperatureKelvin: profile.colorTemperatureKelvin
  });
}
