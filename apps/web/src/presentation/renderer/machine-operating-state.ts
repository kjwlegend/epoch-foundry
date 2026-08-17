import type { BuildingOperatingState } from "@fluxloom/sim";

const WORKING_STATES: ReadonlySet<BuildingOperatingState> =
  new Set([
    "collecting",
    "regrowing",
    "deep-extracting",
    "processing",
    "moving"
  ]);

export function isMachineWorkingState(
  state: BuildingOperatingState
): boolean {
  return WORKING_STATES.has(state);
}

export function isMachineMotionState(
  state: BuildingOperatingState
): boolean {
  return (
    isMachineWorkingState(state) ||
    state === "ready-to-output"
  );
}
