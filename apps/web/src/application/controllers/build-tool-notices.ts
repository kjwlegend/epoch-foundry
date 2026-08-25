import type {
  Direction
} from "@fluxloom/sim";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";
import type {
  BuildPreview,
  PlacementFailureReason,
  ToolSelection
} from "./build-tool-model";
import {
  buildingDefinition
} from "./build-catalog";

export function toolNotice(
  selection: ToolSelection,
  locked = false
): RuntimeNotice {
  if (selection.type === "building") {
    const definition = buildingDefinition(selection.buildingId);
    if (!definition) {
      return notice("notice.placement.unknown-building");
    }
    return notice(
      locked
        ? "notice.tool.building-locked"
        : "notice.tool.building",
      { building: definition.nameKey }
    );
  }
  if (selection.tool === "inspect") {
    return notice("notice.tool.inspect");
  }
  if (selection.tool === "demolish") {
    return notice("notice.tool.demolish");
  }
  return notice("notice.tool.pan");
}

export function placementErrorNotice(
  reason: PlacementFailureReason
): RuntimeNotice {
  if (reason === "occupied") {
    return notice("notice.placement.occupied");
  }
  if (reason === "hub") {
    return notice("notice.placement.hub");
  }
  if (reason === "locked") {
    return notice("notice.placement.locked");
  }
  if (reason === "insufficient-stock") {
    return notice("notice.placement.insufficient-stock");
  }
  if (reason === "unexplored-area") {
    return notice("notice.placement.unexplored-area");
  }
  if (reason === "unknown-building") {
    return notice("notice.placement.unknown-building");
  }
  if (reason === "not-placeable") {
    return notice("notice.placement.not-placeable");
  }
  if (reason === "invalid-position") {
    return notice("notice.placement.invalid-position");
  }
  if (reason === "invalid-direction") {
    return notice("notice.placement.invalid-direction");
  }
  if (reason === "extractor-needs-resource") {
    return notice("notice.placement.extractor-needs-resource");
  }
  if (reason === "extractor-wrong-resource") {
    return notice("notice.placement.extractor-wrong-resource");
  }
  if (reason === "extractor-mixed-resources") {
    return notice("notice.placement.extractor-mixed-resources");
  }
  return notice("notice.placement.extractor-needs-single-source");
}

export function buildPreviewNotice(
  preview: BuildPreview,
  direction: Direction
): RuntimeNotice {
  if (!preview.allowed) {
    return preview.reason === "nothing-to-demolish"
      ? notice("notice.preview.demolish-empty")
      : placementErrorNotice(preview.reason);
  }
  if (preview.mode === "reorient") {
    return notice("notice.preview.reorient", {
      direction: directionKey(direction)
    });
  }
  if (preview.mode === "demolish") {
    return notice("notice.preview.demolish.building", {
      building: buildingNameKey(preview.buildingId)
    });
  }
  return notice("notice.preview.place.building", {
    building: buildingNameKey(preview.buildingId),
    direction: directionKey(direction)
  });
}

export function directionKey(direction: Direction): string {
  return [
    "ui.direction.north",
    "ui.direction.east",
    "ui.direction.south",
    "ui.direction.west"
  ][direction] ?? "ui.direction.unknown";
}

function buildingNameKey(
  buildingId: Exclude<BuildPreview["buildingId"], null>
): string {
  return (
    buildingDefinition(buildingId)?.nameKey ??
    "ui.tools.unknown-building"
  );
}
