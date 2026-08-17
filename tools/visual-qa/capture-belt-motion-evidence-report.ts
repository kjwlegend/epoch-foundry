import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import type {
  BrowserDatasetSnapshot,
  CapturedFrame,
  PublicControlAction
} from "./capture-belt-motion-evidence-browser";
import {
  comparePngFrames,
  sha256,
  type PixelDifference,
  type TickWindowEvidence
} from "./capture-belt-motion-evidence-model";
import type { SavedTickObservation } from "./capture-belt-motion-evidence-storage";
import type { VisualSceneFixture } from "./visual-scenarios";

export type EnrichedFrame = CapturedFrame & {
  readonly differenceFromPrevious: PixelDifference | null;
};

interface BrowserIssues {
  readonly pageErrors: readonly {
    readonly atIso: string;
    readonly message: string;
  }[];
  readonly consoleErrors: readonly {
    readonly atIso: string;
    readonly message: string;
    readonly location: {
      readonly url: string;
      readonly lineNumber: number;
      readonly columnNumber: number;
    };
  }[];
  readonly requestFailures: readonly {
    readonly atIso: string;
    readonly url: string;
    readonly errorText: string | null;
  }[];
}

export interface BeltMotionReportInput {
  readonly outputRoot: string;
  readonly entrypointSha256: string;
  readonly browserVersion: string;
  readonly fixture: VisualSceneFixture;
  readonly captureContract: {
    readonly viewport: { readonly width: number; readonly height: number };
    readonly normalDurationMs: number;
    readonly normalFrameCount: number;
    readonly pausedDurationMs: number;
    readonly pausedFrameCount: number;
    readonly resumedDurationMs: number;
    readonly resumedFrameCount: number;
  };
  readonly checkpoints: {
    readonly readyState: BrowserDatasetSnapshot;
    readonly calibrationPause: PublicControlAction;
    readonly normalStartTick: SavedTickObservation;
    readonly normalResume: PublicControlAction;
    readonly normalPause: PublicControlAction;
    readonly normalEndTick: SavedTickObservation;
    readonly pauseHoldEndTick: SavedTickObservation;
    readonly resumedAction: PublicControlAction;
    readonly resumedPause: PublicControlAction;
    readonly resumedEndTick: SavedTickObservation;
    readonly finalState: BrowserDatasetSnapshot;
  };
  readonly simulation: {
    readonly normal: TickWindowEvidence;
    readonly resumed: TickWindowEvidence;
    readonly pausedTickStable: boolean;
  };
  readonly frames: {
    readonly normal: readonly EnrichedFrame[];
    readonly paused: readonly EnrichedFrame[];
    readonly resumed: readonly EnrichedFrame[];
    readonly pausedHoldDifference: PixelDifference;
  };
  readonly video: {
    readonly file: string;
    readonly sha256: string;
    readonly bytes: number;
  };
  readonly browserIssues: BrowserIssues;
}

export function buildBeltMotionReport(input: BeltMotionReportInput): {
  readonly manifest: Record<string, unknown>;
  readonly integrityPassed: boolean;
  readonly changedNormalPairs: number;
  readonly frameCount: number;
} {
  const allFrames = [
    ...input.frames.normal,
    ...input.frames.paused,
    ...input.frames.resumed
  ];
  const changedNormalPairs = input.frames.normal.filter(
    ({ differenceFromPrevious }) =>
      (differenceFromPrevious?.changedPixels ?? 0) > 0
  ).length;
  const ready = input.checkpoints.readyState;
  const integrityPassed =
    input.frames.normal.length >= 12 &&
    input.simulation.normal.withinTolerance &&
    input.simulation.resumed.withinTolerance &&
    input.simulation.pausedTickStable &&
    input.browserIssues.pageErrors.length === 0 &&
    input.browserIssues.consoleErrors.length === 0 &&
    ready.locationSearch === "" &&
    ready.speedText === "1×" &&
    ready.viewport.devicePixelRatio === 1 &&
    !ready.reducedMotion;

  const manifest = {
    schemaVersion: 1,
    evidenceType: "internal-runtime-belt-motion-baseline",
    status: integrityPassed ? "complete" : "complete-with-integrity-failures",
    failClosed: true,
    generatedAtIso: new Date().toISOString(),
    outputId: path.basename(input.outputRoot),
    build: {
      production: true,
      entrypoint: "dist/index.html",
      entrypointSha256: input.entrypointSha256,
      repository: repositoryIdentity(),
      contentVersion: SIMULATION_CONTENT.contentVersion,
      rulesetVersion: SIMULATION_CONTENT.rulesetVersion,
      browser: `chromium ${input.browserVersion}`,
      operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`
    },
    fixture: {
      id: input.fixture.id,
      seed: input.fixture.seed,
      installedTick: input.fixture.tick,
      serializedSaveSha256: sha256(input.fixture.serialized),
      buildingCount: input.fixture.buildingCount,
      itemCount: input.fixture.itemCount
    },
    captureContract: {
      route: "/",
      query: "",
      visualQaMode: false,
      viewport: input.captureContract.viewport,
      deviceScaleFactor: 1,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: "no-preference",
      screenshotAnimations: "allowed",
      expectedSimulationUpdatesPerSecond: 20,
      expectedSpeed: "1×",
      normal: {
        durationMs: input.captureContract.normalDurationMs,
        frameCount: input.captureContract.normalFrameCount
      },
      pausedHold: {
        durationMs: input.captureContract.pausedDurationMs,
        frameCount: input.captureContract.pausedFrameCount
      },
      resumed: {
        durationMs: input.captureContract.resumedDurationMs,
        frameCount: input.captureContract.resumedFrameCount
      }
    },
    checkpoints: input.checkpoints,
    simulation: input.simulation,
    media: {
      video: {
        ...input.video,
        format: "webm",
        provenance: "Playwright context recording; internal evidence only"
      },
      frameCount: allFrames.length,
      frames: allFrames,
      pausedHoldDifference: input.frames.pausedHoldDifference
    },
    observations: {
      normalAdjacentPairs: Math.max(0, input.frames.normal.length - 1),
      normalAdjacentPairsWithAnyPixelChange: changedNormalPairs,
      pixelChangeObserved: changedNormalPairs > 0,
      beltMotionVerdict: "not-claimed",
      reason:
        "Full-frame pixel changes can come from items, machines, UI, effects, or belts. Static frames and hashes do not attribute motion to the belt surface; review the internal video or a dedicated motion-isolated comparison."
    },
    browserIssues: input.browserIssues,
    claimBoundary: {
      provesWhenComplete: [
        "the production build loaded the installed belt-topology-evidence save through the ordinary default route",
        "the visible public controls reported 1x and performed the recorded pause and resume actions",
        "the saved simulation tick advanced at the recorded rate and remained fixed during the recorded paused hold",
        "the listed PNG frames and internal WebM existed with the recorded hashes"
      ],
      doesNotProve: [
        "that the belt surface itself animated",
        "that any static-frame pixel difference was caused by a belt",
        "human-perceived smoothness, continuity, or visual quality",
        "a blind comparison result or external playtest result"
      ]
    }
  };
  return {
    manifest,
    integrityPassed,
    changedNormalPairs,
    frameCount: allFrames.length
  };
}

export async function addPixelDifferences(
  root: string,
  frames: readonly CapturedFrame[]
): Promise<readonly EnrichedFrame[]> {
  const result: EnrichedFrame[] = [];
  let previous: Buffer | null = null;
  for (const frame of frames) {
    const bytes = await readFile(path.join(root, frame.file));
    result.push({
      ...frame,
      differenceFromPrevious: previous
        ? comparePngFrames(previous, bytes)
        : null
    });
    previous = bytes;
  }
  return result;
}

export async function compareFirstAndLast(
  root: string,
  frames: readonly CapturedFrame[]
): Promise<PixelDifference> {
  const first = frames[0];
  const last = frames.at(-1);
  if (!first || !last) throw new Error("Cannot compare an empty frame sequence");
  return comparePngFrames(
    await readFile(path.join(root, first.file)),
    await readFile(path.join(root, last.file))
  );
}

function repositoryIdentity(): {
  readonly commit: string | null;
  readonly dirty: boolean | null;
} {
  try {
    const commit = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
    const dirty = execFileSync("git", ["status", "--short"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim().length > 0;
    return { commit: commit || null, dirty };
  } catch {
    return { commit: null, dirty: null };
  }
}
