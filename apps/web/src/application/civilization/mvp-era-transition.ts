export const MVP_ERA_TRANSITION_MAX_MS = 1_500;

export type MvpEraVisualVariant = "A" | "B" | "procedural";
export type MvpTransitionAssetPair = "valid" | "missing" | "malformed";

/**
 * Post-swap result projection supplied by the MVP V8 runtime. The Web layer
 * may present this result, but it never supplies target, grant, or eligibility
 * facts of its own.
 */
export interface MvpEraTransitionSnapshot {
  readonly queryRevision: number;
  readonly fromEraId: string;
  readonly toEraId: string;
  readonly result: "committed" | "rejected";
  readonly activeEraId: string | null;
  readonly frontierGrantIds: readonly string[];
  readonly reasonCode: string | null;
  readonly startedAtMs: number;
  readonly visualVariant: MvpEraVisualVariant;
  readonly assetPair: MvpTransitionAssetPair;
}

/** Presentation-only input. Sim owns commands, events, validation and state. */
export interface MvpEraTransitionPresentationInput {
  readonly fromEraId: string;
  readonly toEraId: string;
  readonly startedAtMs: number;
  readonly committed: boolean;
  readonly activeEraId: string | null;
  readonly reasonCode: string | null;
  readonly queryRevision?: number;
  readonly frontierGrantIds?: readonly string[];
  readonly visualVariant?: MvpEraVisualVariant;
  readonly assetPair?: MvpTransitionAssetPair;
}

export type MvpEraTransitionMode =
  | "normal"
  | "skipped"
  | "muted"
  | "reduced-motion"
  | "asset-missing";

export interface MvpEraTransitionOptions {
  readonly reducedMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly assetAvailable?: boolean;
  readonly skip?: boolean;
}

export interface MvpEraTransitionPresentation {
  readonly fromEraId: string;
  readonly toEraId: string;
  readonly startedAtMs: number;
  readonly durationMs: number;
  readonly mode: MvpEraTransitionMode;
  readonly reducedMotion: boolean;
  readonly audioEnabled: boolean;
  readonly assetAvailable: boolean;
  readonly visualVariant: MvpEraVisualVariant;
  readonly queryRevision: number | null;
  readonly terminal: boolean;
  readonly canSkip: boolean;
}

export interface MvpEraTransitionTerminalModel {
  readonly mode: MvpEraTransitionMode;
  readonly committed: boolean;
  readonly activeEraId: string | null;
  readonly reasonCode: string | null;
  readonly isTerminal: true;
}

/**
 * Build a presentation input only after the result belongs to the same
 * authoritative query revision as the panel snapshot. A committed Frontier
 * result additionally needs the active era and at least one grant from that
 * same post-swap query. Rejected results remain presentation-only recovery.
 */
export function projectMvpEraTransitionInput(
  snapshot: MvpEraTransitionSnapshot,
  snapshotQueryRevision: number
): MvpEraTransitionPresentationInput | null {
  if (snapshot.queryRevision !== snapshotQueryRevision) return null;
  const input: MvpEraTransitionPresentationInput = {
    fromEraId: snapshot.fromEraId,
    toEraId: snapshot.toEraId,
    startedAtMs: snapshot.startedAtMs,
    committed: snapshot.result === "committed",
    activeEraId: snapshot.activeEraId,
    reasonCode: snapshot.reasonCode,
    queryRevision: snapshot.queryRevision,
    frontierGrantIds: snapshot.frontierGrantIds,
    visualVariant: snapshot.visualVariant,
    assetPair: snapshot.assetPair
  };
  if (input.committed && !isAuthoritativeFrontierTransition(input)) {
    return null;
  }
  return input;
}

export function isAuthoritativeFrontierTransition(
  input: MvpEraTransitionPresentationInput
): boolean {
  return (
    input.committed === true &&
    input.toEraId === "era.frontier" &&
    input.activeEraId === "era.frontier" &&
    input.frontierGrantIds !== undefined &&
    input.frontierGrantIds.length > 0
  );
}

/**
 * Chooses a bounded visual path without waiting for animation, audio or
 * asset callbacks. All paths are only projections of the same upstream
 * result and cannot authorize or mutate an era.
 */
export function createMvpEraTransitionPresentation(
  input: MvpEraTransitionPresentationInput,
  options: MvpEraTransitionOptions = {}
): MvpEraTransitionPresentation {
  const reducedMotion = options.reducedMotion ?? false;
  const audioEnabled = options.audioEnabled ?? true;
  const assetAvailable =
    options.assetAvailable ??
    (input.assetPair === undefined || input.assetPair === "valid");
  const skip = options.skip ?? false;
  const mode: MvpEraTransitionMode = skip
    ? "skipped"
    : !assetAvailable
      ? "asset-missing"
      : reducedMotion
        ? "reduced-motion"
        : audioEnabled
          ? "normal"
          : "muted";
  const terminal = mode !== "normal" && mode !== "muted";
  const visualVariant =
    input.assetPair !== undefined && input.assetPair !== "valid"
      ? "procedural"
      : input.visualVariant === "B" &&
          !isAuthoritativeFrontierTransition(input)
        ? "procedural"
        : input.visualVariant ?? "A";

  return {
    fromEraId: input.fromEraId,
    toEraId: input.toEraId,
    startedAtMs: input.startedAtMs,
    durationMs: terminal ? 0 : MVP_ERA_TRANSITION_MAX_MS,
    mode,
    reducedMotion,
    audioEnabled,
    assetAvailable,
    visualVariant,
    queryRevision: input.queryRevision ?? null,
    terminal,
    canSkip: !terminal
  };
}

export function createMvpEraTransitionTerminalModel(
  input: MvpEraTransitionPresentationInput,
  presentation: MvpEraTransitionPresentation
): MvpEraTransitionTerminalModel {
  return {
    mode: presentation.mode,
    committed: input.committed,
    activeEraId: input.activeEraId,
    reasonCode: input.reasonCode,
    isTerminal: true
  };
}
