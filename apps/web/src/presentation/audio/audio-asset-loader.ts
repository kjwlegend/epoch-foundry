export interface RuntimeAudioManifestCue {
  readonly cueId: string;
  readonly file: string;
  readonly status?: string;
  readonly acceptance?: {
    readonly runtimeApproved?: boolean;
    readonly runtimeConsumer?: string | null;
  };
}

export interface RuntimeAudioManifestLike {
  readonly runtimePolicy?: {
    readonly runtimeApproved?: boolean;
  };
  readonly cues?: readonly RuntimeAudioManifestCue[];
}

export interface AudioBufferLoader {
  load(cueId: string, context: AudioContext): Promise<AudioBuffer | null>;
}

/**
 * Creates a fail-closed loader for an already-promoted runtime manifest.
 * Candidate manifests deliberately return null and therefore remain inert
 * source evidence until a separate promotion records a consumer.
 */
export function createManifestAudioBufferLoader(
  manifest: RuntimeAudioManifestLike,
  resolveUrl: (file: string) => string,
  fetchImpl: typeof fetch = globalThis.fetch
): AudioBufferLoader | null {
  try {
    if (manifest.runtimePolicy?.runtimeApproved !== true) return null;
  } catch {
    return null;
  }

  const entries = new Map<string, string>();
  let cues: readonly RuntimeAudioManifestCue[] = [];
  try {
    cues = manifest.cues ?? [];
  } catch {
    return null;
  }
  for (const cue of cues) {
    try {
      if (
        cue.status !== "runtime-approved" ||
        cue.acceptance?.runtimeApproved !== true ||
        typeof cue.acceptance.runtimeConsumer !== "string" ||
        cue.acceptance.runtimeConsumer.length === 0 ||
        typeof cue.cueId !== "string" ||
        typeof cue.file !== "string" ||
        cue.cueId.length === 0 ||
        cue.file.length === 0
      ) {
        continue;
      }
      entries.set(cue.cueId, resolveUrl(cue.file));
    } catch {
      // A bad asset URL is treated exactly like a missing asset.
    }
  }

  return {
    async load(cueId, context): Promise<AudioBuffer | null> {
      try {
        const url = entries.get(cueId);
        if (!url || typeof fetchImpl !== "function") return null;
        const response = await fetchImpl(url);
        if (!response.ok) return null;
        const bytes = await response.arrayBuffer();
        return await context.decodeAudioData(bytes);
      } catch {
        return null;
      }
    }
  };
}
