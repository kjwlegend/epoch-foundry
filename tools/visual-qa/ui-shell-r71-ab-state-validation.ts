import type { UiShellR71AbMode } from
  "./ui-shell-r71-ab-capture-config";

export function validateUiShellR71AbFinalState(
  state: Record<string, unknown>,
  mode: UiShellR71AbMode,
  label: string
): void {
  invariant(
    typeof state.activeElement === "string" &&
      typeof state.selectedPosition === "string" &&
      optionalText(state.inspectionBuildingDefinitionId) &&
      typeof state.inspectorOpen === "boolean" &&
      optionalText(state.inspectorHeading) &&
      typeof state.catalogOpen === "boolean" &&
      ["closed", "categories", "groups", "entries"].includes(
        String(state.catalogLevel)
      ) &&
      stringArray(state.catalogContentIds) &&
      typeof state.technologyTrackVisible === "boolean",
    `${label}: final state schema differs`
  );
  invariant(
    state.r7Token === (mode === "candidate" ? "safe-frame" : "") &&
      ["", "true", "false"].includes(String(state.r7CatalogOpen)) &&
      ["", "true", "false"].includes(String(state.r7InspectorOpen)),
    `${label}: R7 token/state projection differs`
  );
  const insets = record(state, "worldSafeInsets");
  for (const key of ["left", "right", "top", "bottom"]) {
    invariant(
      numberOrNull(insets[key]),
      `${label}: world-safe inset ${key} differs`
    );
  }
  const geometry = record(state, "geometry");
  for (const key of [
    "status",
    "technology",
    "catalog",
    "inspector",
    "tutorial",
    "hint",
    "dock"
  ]) {
    invariant(rectOrNull(geometry[key]), `${label}: ${key} geometry differs`);
  }
  invariant(
    numberOrNull(state.toolDockCenterErrorPx),
    `${label}: dock-center error differs`
  );
}

function rectOrNull(value: unknown): boolean {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  return ["left", "top", "right", "bottom", "width", "height"]
    .every((key) =>
      typeof value[key] === "number" && Number.isFinite(value[key])
    );
}

function numberOrNull(value: unknown): boolean {
  return value === null ||
    typeof value === "number" && Number.isFinite(value);
}

function optionalText(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function stringArray(value: unknown): value is string[] {
  return Array.isArray(value) &&
    value.every((entry) => typeof entry === "string");
}

function record(
  value: Record<string, unknown>,
  key: string
): Record<string, unknown> {
  const result = value[key];
  invariant(isRecord(result), `${key} must be an object`);
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
