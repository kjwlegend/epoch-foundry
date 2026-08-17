import { createHash } from "node:crypto";

export const RUNTIME_SYSTEM_AUDIT_ROUND_ID =
  "r-runtime-system-audit-20260803";
export const RUNTIME_SYSTEM_BOARD_FILE = "runtime-system-board-v1.png";
export const RUNTIME_SYSTEM_BOARD_WIDTH = 4096;
export const RUNTIME_SYSTEM_BOARD_HEIGHT = 9850;

export const A23_SCENE_IDS = [
  "extraction",
  "processing",
  "junction",
  "research",
  "fault",
  "factory"
] as const;

export const MOTION_AUDIT_GROUPS = [
  {
    id: "normal",
    title: "NORMAL · EMPTY-TRACK SURFACE PHASE",
    phase: "normal",
    frameIndices: [0, 1, 2],
    roi: { x: 244, y: 758, width: 44, height: 24 }
  },
  {
    id: "paused",
    title: "PAUSED · SAME ROI MUST REMAIN IDENTICAL",
    phase: "paused",
    frameIndices: [0, 2, 4],
    roi: { x: 244, y: 758, width: 44, height: 24 }
  },
  {
    id: "resumed",
    title: "RESUMED · SAME ROI MUST MOVE AGAIN",
    phase: "resumed",
    frameIndices: [0, 1, 2],
    roi: { x: 244, y: 758, width: 44, height: 24 }
  },
  {
    id: "corner",
    title: "CORNER HAND-OFF · FIXED TOP-RIGHT ROI",
    phase: "normal",
    frameIndices: [1, 2, 3],
    roi: { x: 1000, y: 0, width: 204, height: 180 }
  }
] as const;

export const AUDIT_ONLY_CANDIDATE_PALETTE = [
  { role: "world-ceramic", value: "#d8d0be" },
  { role: "world-clay", value: "#c4835b" },
  { role: "world-mineral", value: "#6b7d8e" },
  { role: "world-shadow", value: "#28303a" },
  { role: "machine-graphite", value: "#1b2632" },
  { role: "machine-navy", value: "#233b52" },
  { role: "machine-steel", value: "#647b8d" },
  { role: "machine-edge", value: "#b9c7cf" },
  { role: "flow-cyan", value: "#24d4e3" },
  { role: "flow-cobalt", value: "#3b7cff" },
  { role: "build-orange", value: "#ff7a2f" },
  { role: "power-yellow", value: "#f7c948" },
  { role: "research-magenta", value: "#d855a3" },
  { role: "resource-wood", value: "#c97b42" },
  { role: "resource-iron", value: "#aab6c2" },
  { role: "resource-copper", value: "#e36f3d" },
  { role: "resource-gold", value: "#f2c14e" },
  { role: "resource-coal", value: "#343d48" },
  { role: "success", value: "#43c97d" },
  { role: "danger", value: "#f24f52" }
] as const;

export interface RuntimePaletteEntry {
  readonly role: string;
  readonly value: string;
}

export interface AuditCoverage {
  readonly requiredA23Scenes: number;
  readonly coveredA23Scenes: number;
  readonly requiredMotionSlots: number;
  readonly coveredMotionSlots: number;
  readonly uniqueMotionFiles: number;
  readonly requiredDirectionImages: number;
  readonly coveredDirectionImages: number;
  readonly runtimePaletteRoles: number;
  readonly candidatePaletteRoles: number;
  readonly gaps: readonly string[];
  readonly passed: boolean;
}

export function parseDefaultWorldPalette(
  source: string
): readonly RuntimePaletteEntry[] {
  const block = source.match(
    /export const DEFAULT_WORLD_COLORS\s*=\s*\{([\s\S]*?)\}\s*as const;/
  )?.[1];
  if (block === undefined) {
    throw new Error("DEFAULT_WORLD_COLORS block is missing");
  }
  const entries = [...block.matchAll(/([a-zA-Z][a-zA-Z0-9]*):\s*0x([0-9a-fA-F]{6})/g)]
    .map((match) => ({
      role: match[1] ?? "",
      value: `#${(match[2] ?? "").toLowerCase()}`
    }));
  if (entries.length === 0 || entries.some((entry) => entry.role === "")) {
    throw new Error("DEFAULT_WORLD_COLORS contains no parseable roles");
  }
  return entries;
}

export function candidatePaletteSha256(): string {
  return createHash("sha256")
    .update(JSON.stringify(AUDIT_ONLY_CANDIDATE_PALETTE))
    .digest("hex");
}

export function buildAuditCoverage(input: {
  readonly sceneIds: readonly string[];
  readonly motionSlotFiles: readonly string[];
  readonly directionImageCount: number;
  readonly runtimePaletteRoles: number;
  readonly additionalGaps?: readonly string[];
}): AuditCoverage {
  const gaps = [...(input.additionalGaps ?? [])];
  const sceneIds = new Set(input.sceneIds);
  for (const sceneId of A23_SCENE_IDS) {
    if (!sceneIds.has(sceneId)) {
      gaps.push(`Missing A23 scene: ${sceneId}`);
    }
  }
  for (const sceneId of sceneIds) {
    if (!A23_SCENE_IDS.includes(sceneId as (typeof A23_SCENE_IDS)[number])) {
      gaps.push(`Unexpected A23 scene: ${sceneId}`);
    }
  }
  const requiredMotionSlots = MOTION_AUDIT_GROUPS.reduce(
    (sum, group) => sum + group.frameIndices.length,
    0
  );
  if (input.motionSlotFiles.length !== requiredMotionSlots) {
    gaps.push(
      `Motion slots ${input.motionSlotFiles.length}/${requiredMotionSlots}`
    );
  }
  if (input.directionImageCount !== 1) {
    gaps.push(`Direction images ${input.directionImageCount}/1`);
  }
  if (input.runtimePaletteRoles === 0) {
    gaps.push("Runtime palette contains no roles");
  }
  return {
    requiredA23Scenes: A23_SCENE_IDS.length,
    coveredA23Scenes: A23_SCENE_IDS.filter((id) => sceneIds.has(id)).length,
    requiredMotionSlots,
    coveredMotionSlots: input.motionSlotFiles.length,
    uniqueMotionFiles: new Set(input.motionSlotFiles).size,
    requiredDirectionImages: 1,
    coveredDirectionImages: input.directionImageCount,
    runtimePaletteRoles: input.runtimePaletteRoles,
    candidatePaletteRoles: AUDIT_ONLY_CANDIDATE_PALETTE.length,
    gaps,
    passed: gaps.length === 0
  };
}

export function assertAuditCoverage(coverage: AuditCoverage): void {
  if (!coverage.passed) {
    throw new Error(
      `Runtime-system audit coverage failed: ${coverage.gaps.join("; ")}`
    );
  }
}
