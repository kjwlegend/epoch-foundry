export type AudioCueGroup =
  | "ui-confirmation"
  | "alert"
  | "extraction"
  | "production"
  | "milestone";

export interface SynthTone {
  readonly delayMs: number;
  readonly durationMs: number;
  readonly startFrequencyHz: number;
  readonly endFrequencyHz: number;
  readonly gain: number;
  readonly wave: OscillatorType;
}

export interface AudioCue {
  readonly id: string;
  /** Optional approved runtime asset key; synth tones remain the safe fallback. */
  readonly assetId?: string;
  readonly group: AudioCueGroup;
  readonly minimumGapMs: number;
  readonly tones: readonly SynthTone[];
  /** Higher priority cues are admitted before lower priority cues in a batch. */
  readonly priority?: number;
  /** A high-priority cue may reopen a bounded lower-priority group window. */
  readonly preemptsGroups?: readonly AudioCueGroup[];
}

export interface AudioCueThrottleState {
  readonly lastCueAtMs: Readonly<Record<string, number>>;
  readonly groupWindows: Readonly<
    Partial<Record<AudioCueGroup, AudioCueGroupWindow>>
  >;
}

export interface AudioCueThrottleResult {
  readonly accepted: readonly AudioCue[];
  readonly state: AudioCueThrottleState;
}

interface AudioCueGroupWindow {
  readonly startedAtMs: number;
  readonly acceptedCount: number;
}

interface AudioCueGroupPolicy {
  readonly windowMs: number;
  readonly maximumCues: number;
}

const GROUP_POLICIES: Readonly<
  Record<AudioCueGroup, AudioCueGroupPolicy>
> = {
  "ui-confirmation": { windowMs: 120, maximumCues: 3 },
  alert: { windowMs: 500, maximumCues: 2 },
  extraction: { windowMs: 180, maximumCues: 4 },
  production: { windowMs: 160, maximumCues: 3 },
  milestone: { windowMs: 800, maximumCues: 1 }
};

export function createAudioCueThrottleState(): AudioCueThrottleState {
  return {
    lastCueAtMs: {},
    groupWindows: {}
  };
}

export function throttleAudioCues(
  cues: readonly AudioCue[],
  nowMs: number,
  state: AudioCueThrottleState
): AudioCueThrottleResult {
  const accepted: AudioCue[] = [];
  const lastCueAtMs = { ...state.lastCueAtMs };
  const groupWindows = { ...state.groupWindows };
  const safeNowMs = Number.isFinite(nowMs) ? nowMs : 0;
  const orderedCues = cues
    .map((cue, index) => ({ cue, index }))
    .sort(
      (left, right) =>
        (right.cue.priority ?? 0) - (left.cue.priority ?? 0) ||
        left.index - right.index
    );

  for (const { cue } of orderedCues) {
    for (const group of cue.preemptsGroups ?? []) {
      delete groupWindows[group];
    }
    const lastCueAt = lastCueAtMs[cue.id] ?? -Infinity;
    if (safeNowMs - lastCueAt < cue.minimumGapMs) continue;

    const policy = GROUP_POLICIES[cue.group];
    const previousWindow = groupWindows[cue.group];
    const activeWindow =
      previousWindow &&
      safeNowMs >= previousWindow.startedAtMs &&
      safeNowMs - previousWindow.startedAtMs < policy.windowMs
        ? previousWindow
        : { startedAtMs: safeNowMs, acceptedCount: 0 };
    if (activeWindow.acceptedCount >= policy.maximumCues) continue;

    accepted.push(cue);
    lastCueAtMs[cue.id] = safeNowMs;
    groupWindows[cue.group] = {
      startedAtMs: activeWindow.startedAtMs,
      acceptedCount: activeWindow.acceptedCount + 1
    };
  }

  return {
    accepted,
    state: {
      lastCueAtMs,
      groupWindows
    }
  };
}

export function defineCue(
  id: string,
  group: AudioCueGroup,
  minimumGapMs: number,
  tones: readonly SynthTone[],
  assetId = id,
  priority = 0,
  preemptsGroups: readonly AudioCueGroup[] = []
): AudioCue {
  return {
    id,
    assetId,
    group,
    minimumGapMs,
    tones,
    priority,
    preemptsGroups
  };
}

export function tone(
  startFrequencyHz: number,
  endFrequencyHz: number,
  durationMs: number,
  wave: OscillatorType,
  gain: number,
  delayMs = 0
): SynthTone {
  return {
    delayMs,
    durationMs,
    startFrequencyHz,
    endFrequencyHz,
    gain,
    wave
  };
}
