import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import type {
  BrowserDatasetSnapshot,
  PublicControlAction
} from "./capture-belt-motion-evidence-browser";
import type { TickWindowEvidence } from "./capture-belt-motion-evidence-model";
import type { SavedTickObservation } from "./capture-belt-motion-evidence-storage";
import type { LiveBeltMotionAnalysis } from "./live-belt-motion-analysis";
import type {
  LiveMotionCaptureGeometry,
  LiveMotionEvidencePhase,
  LiveMotionFrame
} from "./live-belt-motion-browser";
import type { LiveBeltMotionFixture } from "./live-belt-motion-fixture";
import type { ContinuousBeltMotionVideo } from "./live-belt-motion-video";

export interface LiveMotionBrowserIssues {
  readonly pageErrors: readonly { readonly atIso: string; readonly message: string }[];
  readonly consoleErrors: readonly {
    readonly atIso: string;
    readonly message: string;
    readonly location: { readonly url: string; readonly lineNumber: number; readonly columnNumber: number };
  }[];
  readonly requestFailures: readonly {
    readonly atIso: string;
    readonly url: string;
    readonly errorText: string | null;
  }[];
}

export interface LiveBeltMotionReportInput {
  readonly outputRoot: string;
  readonly entrypointSha256: string;
  readonly browserVersion: string;
  readonly fixture: LiveBeltMotionFixture;
  readonly geometry: LiveMotionCaptureGeometry;
  readonly frames: Readonly<Record<LiveMotionEvidencePhase, readonly LiveMotionFrame[]>>;
  readonly analysis: LiveBeltMotionAnalysis;
  readonly checkpoints: {
    readonly ready: BrowserDatasetSnapshot;
    readonly calibrationPause: PublicControlAction;
    readonly normalStartTick: SavedTickObservation;
    readonly normalResume: PublicControlAction;
    readonly normalPause: PublicControlAction;
    readonly normalEndTick: SavedTickObservation;
    readonly pausedEndTick: SavedTickObservation;
    readonly resumedAction: PublicControlAction;
    readonly resumedPause: PublicControlAction;
    readonly resumedEndTick: SavedTickObservation;
  };
  readonly simulation: {
    readonly normal: TickWindowEvidence;
    readonly resumed: TickWindowEvidence;
    readonly pausedTickStable: boolean;
  };
  readonly video: ContinuousBeltMotionVideo;
  readonly capturePlan: {
    readonly denseRunningMs: number;
    readonly continuousPausedMs: number;
    readonly continuousResumedMs: number;
    readonly denseDecodeFps: number;
    readonly continuousFixtureReset: boolean;
  };
  readonly browserIssues: LiveMotionBrowserIssues;
}

export function buildLiveBeltMotionReport(input: LiveBeltMotionReportInput): {
  readonly manifest: Record<string, unknown>;
  readonly integrityPassed: boolean;
} {
  const frameCount = Object.values(input.frames).reduce(
    (count, frames) => count + frames.length,
    0
  );
  const minimumDenseFrameCount =
    Math.floor(input.capturePlan.denseRunningMs / 1_000 * input.capturePlan.denseDecodeFps) - 1;
  const integrityPassed =
    input.frames["dense-continuity"].length >= minimumDenseFrameCount &&
    input.frames.normal.length >= 21 &&
    input.frames.paused.length >= 5 &&
    input.frames.resumed.length >= 11 &&
    input.simulation.normal.withinTolerance &&
    input.simulation.resumed.withinTolerance &&
    input.simulation.pausedTickStable &&
    input.analysis.tracer.detectionRatio >= 0.8 &&
    input.analysis.tracer.motionObserved &&
    input.analysis.tracer.withinSpriteHalfWidthPx &&
    input.analysis.continuity.dense.samplingSufficient &&
    input.analysis.continuity.dense.discontinuityGatePassed &&
    input.analysis.pauseResume.runtimeTransitionGatePassed &&
    input.video.integrityPassed &&
    input.browserIssues.pageErrors.length === 0 &&
    input.browserIssues.consoleErrors.length === 0 &&
    input.browserIssues.requestFailures.length === 0;

  return {
    integrityPassed,
    manifest: {
      schemaVersion: 2,
      evidenceType: "internal-live-output-belt-motion-attribution",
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
        serializedSaveSha256: input.fixture.saveSha256,
        buildingCount: input.fixture.buildingCount,
        itemCount: input.fixture.itemCount,
        routeCellCount: input.fixture.route.length,
        route: input.fixture.route,
        emptyTrackProbe: input.fixture.emptyTrackProbe,
        turnCellIndices: input.fixture.turnCellIndices,
        tracer: input.fixture.tracer,
        output: "final route cell connects to the public research hub"
      },
      captureContract: {
        route: "/",
        query: "",
        visualQaMode: false,
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        worldZoom: 1,
        expectedSimulationUpdatesPerSecond: 20,
        denseContinuity: {
          durationMs: input.capturePlan.denseRunningMs,
          frameCount: input.frames["dense-continuity"].length,
          source: `decoded ${input.capturePlan.denseDecodeFps} fps samples from raw browser continuous video`,
          maximumAcceptedPairIntervalMs:
            input.analysis.geometryContract.denseMaximumIntervalMs
        },
        normal: { durationMs: 8_000, frameCount: input.frames.normal.length },
        paused: { durationMs: 4_000, frameCount: input.frames.paused.length },
        resumed: { durationMs: 4_000, frameCount: input.frames.resumed.length },
        continuousVideoSequence: {
          runningBeforePauseMs: input.capturePlan.denseRunningMs,
          pausedMs: input.capturePlan.continuousPausedMs,
          resumedMs: input.capturePlan.continuousResumedMs,
          deterministicFixtureResetBeforeRecording:
            input.capturePlan.continuousFixtureReset,
          pngCaptureConcurrent: false
        },
        canvasOnlyAnalysisCrop: input.geometry.crop,
        emptyTrackRoi: input.geometry.emptyTrackRoi
      },
      checkpoints: input.checkpoints,
      simulation: input.simulation,
      media: {
        frameCount,
        frames: input.frames,
        video: {
          ...input.video,
          format: "webm",
          provenance:
            "Raw browser HTMLCanvasElement.captureStream(60) + MediaRecorder VP9; no screenshot reconstruction or synthetic frame duplication"
        }
      },
      analysis: input.analysis,
      verdict: {
        cargoMotion: input.analysis.tracer.motionObserved ? "observed" : "not-observed",
        beltSurfaceMotion: input.analysis.emptyTrack.surfaceMotionObserved
          ? "observed"
          : "not-observed",
        pausedSurfaceFreeze: input.analysis.emptyTrack.pauseFrozen
          ? "confirmed"
          : "failed",
        denseBoundaryAndTurnDiscontinuity:
          input.analysis.continuity.dense.discontinuityGatePassed
            ? "bounded-pass-at-recorded-dense-samples"
            : "failed-or-insufficient",
        coarse400msContinuity: "attribution-only-not-a-continuity-gate",
        pauseResumeTransition:
          input.analysis.pauseResume.runtimeTransitionGatePassed
            ? "bounded-runtime-transition-pass"
            : "failed-or-inconclusive",
        continuousVideo:
          input.video.integrityPassed
            ? "decoded-frame-rate-gate-passed"
            : "failed"
      },
      browserIssues: input.browserIssues,
      claimBoundary: {
        provesWhenComplete: [
          "an unblocked deterministic route ending at the public hub ran at the recorded tick rate",
          "the cargo centroid advanced through the recorded cells and turns at the sampled frames",
          "the dense window distinguished boundary and turn timing residuals from ordinary within-cell travel under the recorded threshold",
          "the raw browser MediaRecorder track met the decoded frame-rate and duration gates without screenshot reconstruction",
          "pause entry, frozen hold and resume entry stayed within the recorded rollback and elapsed-time envelopes",
          "pixel differences in the cargo-free canvas ROI are attributable to that empty track region rather than the HUD",
          "the same empty-track ROI produced the recorded paused and resumed differences"
        ],
        doesNotProve: [
          "sub-frame interpolation or perceived smoothness between screenshots",
          "exact fractional-pixel identity at the asynchronous browser transition boundary; that remains a renderer-model test claim",
          "a <=1.5 px sprite-center path fit; the tint detector observes an asymmetric subcomponent and is bounded only to the 11 px sprite half-width",
          "formal continuity from the 400 ms screenshot series; it is attribution-only",
          "that a nonzero empty-track ROI difference is necessarily a tread animation without visual review",
          "commercial visual quality, player comprehension, or a blind comparison result",
          "any production behavior outside this deterministic fixture and capture window"
        ]
      }
    }
  };
}

function repositoryIdentity(): Record<string, unknown> {
  try {
    const worktreeRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
    const status = execFileSync(
      "git",
      ["status", "--short", "--untracked-files=normal"],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
      }
    ).trim();
    let commit: string | null = null;
    let headState: "commit" | "unborn" = "unborn";
    try {
      commit = execFileSync("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
      }).trim() || null;
      headState = commit ? "commit" : "unborn";
    } catch {
      headState = "unborn";
    }
    const entries = status ? status.split(/\r?\n/) : [];
    const untrackedEntries = entries.filter((entry) => entry.startsWith("??")).length;
    return {
      vcs: "git",
      worktreeRoot,
      headState,
      commit,
      dirty: entries.length > 0,
      statusEntryCount: entries.length,
      trackedChangeEntries: entries.length - untrackedEntries,
      untrackedEntries,
      statusSha256: createHash("sha256").update(status).digest("hex"),
      statusPreview: entries.slice(0, 50),
      identityLimitation: headState === "unborn"
        ? "This Git worktree has no commit yet; the production entrypoint hash and status hash bind this evidence to the recorded dirty/untracked state."
        : null
    };
  } catch {
    return {
      vcs: "none",
      worktreeRoot: null,
      headState: "not-a-git-worktree",
      commit: null,
      dirty: true,
      statusEntryCount: null,
      trackedChangeEntries: null,
      untrackedEntries: null,
      statusSha256: null,
      statusPreview: [],
      identityLimitation: "Git worktree identity was unavailable; evidence is bound only to the production entrypoint hash."
    };
  }
}
