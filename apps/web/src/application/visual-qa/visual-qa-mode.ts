import type { GridPosition } from "@fluxloom/sim";

const VISUAL_QA_PARAMETER = "visual-qa";
const FOCUS_PARAMETER = "focus";

/**
 * Focused browser diagnostics may freeze a V5 runtime at a supplied cell.
 * This adapter deliberately has no presentation, asset, or renderer switches.
 */
export function isVisualQaCaptureMode(
  location?: Pick<Location, "pathname" | "search">
): boolean {
  const current = location ??
    (typeof window === "undefined" ? null : window.location);
  if (!current || current.pathname !== "/play") return false;
  return new URLSearchParams(current.search).get(VISUAL_QA_PARAMETER) === "1";
}

export function visualQaFocusPosition(
  location?: Pick<Location, "search">
): GridPosition | null {
  const search = location?.search ??
    (typeof window === "undefined" ? "" : window.location.search);
  const raw = new URLSearchParams(search).get(FOCUS_PARAMETER);
  if (!raw) return null;
  const values = raw.split(",").map(Number);
  const x = values[0];
  const y = values[1];
  if (
    x === undefined ||
    y === undefined ||
    !Number.isInteger(x) ||
    !Number.isInteger(y)
  ) return null;
  return { x, y };
}

export function markVisualQaReady(tick: number): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.visualQaReady = "true";
  document.documentElement.dataset.visualQaTick = String(tick);
}
