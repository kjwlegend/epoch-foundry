import { chromium, type Browser } from "@playwright/test";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { captureOfficialReference } from "./capture-shapez-official-reference-browser";
import {
  gitOutput,
  listFiles,
  probeDecodedVideoFrameCount,
  referenceRoundId,
  writeJson
} from "./capture-shapez-official-reference-io";
import {
  publishStagedDirectory,
  renderSha256Sums,
  sha256File
} from "./local-flow-diagnostic-artifacts";

const ROUND_ID = referenceRoundId();
const EXPECTED_FULL_REVISION = "ae88eb48b2834e32fd8c5cf5d91179c6328d78db";
const EXPECTED_BUNDLE_REVISION = "ae88eb48";
const REFERENCE_URL = "https://shapez.io/";
const EXPECTED_BUNDLE_URL =
  `https://shapez.io/v/${EXPECTED_BUNDLE_REVISION}/bundle.js`;
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const STAGING_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  `.${ROUND_ID}.staging-${process.pid}`
);
const MANIFEST_FILE = "private/reference-manifest.json";
const METRICS_FILE = "private/source-captures/motion-pixel-metrics.json";

await rm(STAGING_ROOT, { recursive: true, force: true });
await mkdir(path.join(STAGING_ROOT, "private", "source-captures"), {
  recursive: true
});

let browser: Browser | null = null;
let phase = "revision-preflight";
let preflight: Record<string, unknown> = {};
let terminalError: Error | null = null;
try {
  const localRevision = await gitOutput([
    "-C", "reference-game/shapez.io", "rev-parse", "HEAD"
  ]);
  const localStatus = await gitOutput([
    "-C", "reference-game/shapez.io", "status", "--porcelain",
    "--untracked-files=all"
  ]);
  let remoteRevision: string | null = null;
  let remoteLiveCheckError: string | null = null;
  try {
    const remoteLine = await gitOutput([
      "ls-remote",
      "https://github.com/tobspr-games/shapez.io.git",
      "refs/heads/master"
    ], 5_000);
    remoteRevision = remoteLine.split(/\s+/)[0] ?? "";
  } catch (error) {
    remoteLiveCheckError =
      error instanceof Error ? error.message : String(error);
  }
  preflight = {
    expectedFullRevision: EXPECTED_FULL_REVISION,
    expectedBundleRevision: EXPECTED_BUNDLE_REVISION,
    localCheckoutRevision: localRevision,
    localCheckoutClean: localStatus === "",
    localCheckoutStatusEntries: localStatus === "" ? [] : localStatus.split("\n"),
    remoteMasterRevision: remoteRevision,
    remoteLiveCheckAvailable: remoteRevision !== null,
    remoteLiveCheckError,
    remoteLookup:
      "read-only git ls-remote with a 5-second bound; no fetch or pull",
    referenceGameSourceRead: false
  };
  if (localRevision !== EXPECTED_FULL_REVISION) {
    throw new Error(`Local reference revision drifted to ${localRevision}`);
  }
  if (localStatus !== "") {
    throw new Error("Local reference checkout is not clean");
  }
  if (remoteRevision !== null && remoteRevision !== EXPECTED_FULL_REVISION) {
    throw new Error(`Remote master revision drifted to ${remoteRevision}`);
  }

  phase = "official-public-ui-capture";
  browser = await chromium.launch({
    args: [
      "--mute-audio",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding"
    ]
  });
  const capture = await captureOfficialReference(
    browser,
    REFERENCE_URL,
    EXPECTED_BUNDLE_URL,
    STAGING_ROOT
  );
  if (capture.bundleEvidence.url !== EXPECTED_BUNDLE_URL) {
    throw new Error(
      `Official bundle drifted to ${capture.bundleEvidence.url}`
    );
  }
  phase = "artifact-finalization";
  const decodedVideoFrameCount = await probeDecodedVideoFrameCount(
    path.join(STAGING_ROOT, capture.motionVideo.file)
  );
  if (decodedVideoFrameCount < 280 || decodedVideoFrameCount > 320) {
    throw new Error(
      `Decoded canvas video has ${decodedVideoFrameCount} frames; expected 280-320`
    );
  }
  await writeFile(
    path.join(STAGING_ROOT, METRICS_FILE),
    `${JSON.stringify({
      wholeCanvas: capture.motionPixelMetrics,
      routeRegion: capture.routeMotionPixelMetrics
    }, null, 2)}\n`
  );
  const manifest = {
    protocolVersion: "shapez-clean-room-draft-20260803",
    roundId: ROUND_ID,
    status: "raw-official-reference-captured",
    formalBenchmarkEligible: false,
    formalBlockers: [
      "Only cr-01-extraction is captured; the required six-scene core pack is incomplete.",
      "The 10-second canvas WebM is raw browser MediaRecorder output and has not passed the required deterministic normalization pass.",
      "The official Demo watermark is embedded in the world canvas and prevents source-blind use without destructive masking.",
      "A reusable opaque isolated profile and media normalization pass are not part of this raw capture."
    ].concat(
      preflight.remoteLiveCheckAvailable === false
        ? [
            "The live GitHub remote-master check was unavailable; local HEAD plus the official deployed bundle URL are recorded only as raw dual evidence."
          ]
        : []
    ),
    referenceUrl: REFERENCE_URL,
    expectedFullRevision: EXPECTED_FULL_REVISION,
    expectedBundleRevision: EXPECTED_BUNDLE_REVISION,
    observedBundleUrl: capture.bundleEvidence.url,
    captureDate: capture.capturedAt,
    browserVersion: `chromium ${browser.version()}`,
    operatingSystem: {
      platform: os.platform(), release: os.release(), arch: os.arch()
    },
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    sceneId: "cr-01-extraction",
    matchGrade: "task-match",
    cameraAndDensityContract:
      "Official default tutorial camera; no pan, zoom, save, profile, or internal-state injection.",
    warmupSeconds: 2,
    durationSeconds: capture.motionVideo.observedDurationMs / 1_000,
    targetFps: capture.motionVideo.targetFps,
    observedFrames: decodedVideoFrameCount,
    timeSeriesFrameCount: capture.motionFrames.length,
    timeSeriesRequestedIntervalMs:
      capture.motionPixelMetrics.requestedIntervalMs,
    sourceMediaSha256: [
      capture.staticMedia,
      capture.motionVideo,
      ...capture.motionFrames
    ].map(({ file, sha256 }) => ({ file, sha256 })),
    normalizedMediaSha256: null,
    normalizationCommandAndVersion: null,
    opaqueProfileSha256: null,
    revisionEvidence: preflight,
    bundleEvidence: capture.bundleEvidence,
    captureBoundary: {
      officialPublicUiOnly: true,
      visiblePointerAndKeyboardActionsOnly: true,
      internalGlobalsAccessed: false,
      saveOrProfileInjected: false,
      upstreamSourceOrAssetRead: false,
      bundleResponseBodyRead: false,
      bundleResponseBodyStored: false,
      screenshotsStoredOnlyUnderIgnoredArtifactRoot: true
    },
    canvasInventory: capture.canvasInventory,
    sceneSetupEvidence: capture.sceneSetupEvidence,
    staticMedia: capture.staticMedia,
    motionVideo: {
      ...capture.motionVideo,
      decodedFrameCount: decodedVideoFrameCount,
      decodedEffectiveFps:
        decodedVideoFrameCount /
        (capture.motionVideo.observedDurationMs / 1_000)
    },
    motionFrames: capture.motionFrames,
    motionPixelMetricsFile: {
      file: METRICS_FILE,
      sha256: await sha256File(path.join(STAGING_ROOT, METRICS_FILE))
    },
    motionPixelMetricsSummary: {
      observedDurationMs: capture.motionPixelMetrics.observedDurationMs,
      transitionCount: capture.motionPixelMetrics.transitionCount,
      changedTransitionCount:
        capture.motionPixelMetrics.changedTransitionCount,
      maximumMismatchRatio:
        capture.motionPixelMetrics.maximumMismatchRatio,
      meanMismatchRatio: capture.motionPixelMetrics.meanMismatchRatio,
      routeRegion: capture.routeMotionPixelMetrics.region,
      routeChangedTransitionCount:
        capture.routeMotionPixelMetrics.changedTransitionCount,
      routeMaximumMismatchRatio:
        capture.routeMotionPixelMetrics.maximumMismatchRatio,
      routeMeanMismatchRatio:
        capture.routeMotionPixelMetrics.meanMismatchRatio
    },
    runtimeErrors: capture.runtimeErrors,
    claimsNotMade: [
      "formal six-scene external benchmark",
      "source-blind packet",
      "30 FPS motion equivalence",
      "visual superiority or AAA parity"
    ]
  };
  await writeJson(path.join(STAGING_ROOT, MANIFEST_FILE), manifest);
} catch (error) {
  terminalError = error instanceof Error ? error : new Error(String(error));
  await writeJson(path.join(STAGING_ROOT, MANIFEST_FILE), {
    protocolVersion: "shapez-clean-room-draft-20260803",
    roundId: ROUND_ID,
    status: "blocked-fail-closed",
    formalBenchmarkEligible: false,
    referenceUrl: REFERENCE_URL,
    expectedFullRevision: EXPECTED_FULL_REVISION,
    expectedBundleRevision: EXPECTED_BUNDLE_REVISION,
    failedPhase: phase,
    blocker: {
      name: terminalError.name,
      message: terminalError.message
    },
    revisionEvidence: preflight,
    captureBoundary: {
      officialPublicUiOnly: true,
      internalGlobalsAccessed: false,
      upstreamSourceOrAssetRead: false,
      incompletePixelsAreNotReferenceMedia: true
    }
  });
} finally {
  if (browser) await browser.close();
}

const artifactFiles = (await listFiles(STAGING_ROOT)).filter(
  (file) => file !== "hashes.sha256"
);
const hashes = await Promise.all(
  artifactFiles.map(async (file) => ({
    file,
    sha256: await sha256File(path.join(STAGING_ROOT, file))
  }))
);
await writeFile(
  path.join(STAGING_ROOT, "hashes.sha256"),
  renderSha256Sums(hashes)
);
await publishStagedDirectory(STAGING_ROOT, OUTPUT_ROOT);

const finalManifest = JSON.parse(
  await readFile(path.join(OUTPUT_ROOT, MANIFEST_FILE), "utf8")
) as Record<string, unknown>;
console.log(JSON.stringify({
  roundId: ROUND_ID,
  output: OUTPUT_ROOT,
  status: finalManifest.status,
  formalBenchmarkEligible: false,
  observedBundleUrl: finalManifest.observedBundleUrl ?? null,
  sceneId: finalManifest.sceneId ?? null,
  timeSeriesFrameCount: finalManifest.timeSeriesFrameCount ?? 0,
  motionVideo: finalManifest.motionVideo ?? null,
  motionPixelMetricsSummary:
    finalManifest.motionPixelMetricsSummary ?? null,
  runtimeErrors: finalManifest.runtimeErrors ?? null,
  blocker: finalManifest.blocker ?? null
}, null, 2));
if (terminalError) process.exitCode = 1;
