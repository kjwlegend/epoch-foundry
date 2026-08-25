export type RuntimeLoadingStageId =
  | "bootstrap"
  | "preferences"
  | "save"
  | "visuals"
  | "world"
  | "ready";

export interface RuntimeLoadingProgress {
  readonly stageId: RuntimeLoadingStageId;
  /** Milestone progress, not a byte-download percentage. */
  readonly progressPermille: number;
}

export type RuntimeLoadingProgressListener = (
  progress: RuntimeLoadingProgress
) => void;

export const INITIAL_RUNTIME_LOADING_PROGRESS: RuntimeLoadingProgress =
  Object.freeze({
    stageId: "bootstrap",
    progressPermille: 0
  });

export function runtimeLoadingProgress(
  stageId: RuntimeLoadingStageId,
  progressPermille: number
): RuntimeLoadingProgress {
  return Object.freeze({
    stageId,
    progressPermille: Math.max(
      0,
      Math.min(1000, Math.round(progressPermille))
    )
  });
}
