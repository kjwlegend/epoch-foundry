import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  CLEAN_ROOM_SCENES,
  scoreDimensions,
  type CleanRoomMediaType
} from "./shapez-clean-room-blind-contract";
import type {
  CleanRoomMediaSource,
  CleanRoomRoundInput
} from "./shapez-clean-room-blind-model";

export async function currentShapezCleanRoomEvidence(
  workspaceRoot: string
): Promise<CleanRoomRoundInput> {
  const artifactRoot = path.join(workspaceRoot, "artifacts", "visual-qa");
  const referenceRoot = path.join(
    artifactRoot,
    "r-shapez-official-reference-20260803-public-ui-v1"
  );
  const referenceManifest = await optionalJson(
    path.join(referenceRoot, "private", "reference-manifest.json")
  );
  const referenceBlockers = stringArray(referenceManifest?.formalBlockers);
  const referenceCapturePassed = referenceManifest?.formalBenchmarkEligible === true;
  const normalizedMotion = referenceManifest?.normalizedMediaSha256 != null;
  const watermarkPresent = referenceBlockers.some((reason) =>
    reason.toLowerCase().includes("watermark")
  );

  const runtimeRoot = path.join(
    artifactRoot,
    "r-living-workshop-runtime-r2-20260803"
  );
  const beltRoot = path.join(artifactRoot, "r-e65a1d39");
  const pairs = CLEAN_ROOM_SCENES.flatMap((scene) =>
    (["static", "motion"] as const).map((mediaType) => {
      const sources = currentSources({
        sceneId: scene.sceneId,
        mediaType,
        runtimeRoot,
        beltRoot,
        referenceRoot,
        referenceCapturePassed,
        normalizedMotion,
        watermarkPresent,
        referenceBlockers
      });
      return {
        sceneId: scene.sceneId,
        matchGrade: scene.matchGrade,
        playerTask: scene.playerTask,
        mediaType,
        first: sources.first,
        second: sources.second,
        applicableDimensions: scoreDimensions(mediaType),
        notApplicable: {}
      };
    })
  );

  return {
    protocolVersion: "shapez-clean-room-blind-packet-v1",
    pairs,
    supportingEvidence: [
      {
        role: "static-style-direction",
        path: path.join(
          artifactRoot,
          "r-living-workshop-style-frame-20260803",
          "living-material-workshop-style-frame-r1.png"
        ),
        excludedFromPairingBecause:
          "A style frame is not a matched runtime scene and is 3840x2160 rather than the locked 1440x900 world-canvas contract."
      },
      {
        role: "current-runtime-truth",
        path: path.join(runtimeRoot, "captures", "default-route-main-world-canvas.png"),
        excludedFromPairingBecause:
          "The default route is paused before an extraction chain exists and is not the locked cr-01 fixture."
      },
      {
        role: "live-belt-motion-proof",
        path: path.join(beltRoot, "video", "live-belt-motion.webm"),
        excludedFromPairingBecause:
          "The current file proves a local belt-motion fixture but is 1204x812, spans run/pause/resume, and has no matched external cr-02 media."
      }
    ]
  };
}

function currentSources(options: {
  readonly sceneId: string;
  readonly mediaType: CleanRoomMediaType;
  readonly runtimeRoot: string;
  readonly beltRoot: string;
  readonly referenceRoot: string;
  readonly referenceCapturePassed: boolean;
  readonly normalizedMotion: boolean;
  readonly watermarkPresent: boolean;
  readonly referenceBlockers: readonly string[];
}): { readonly first: CleanRoomMediaSource; readonly second: CleanRoomMediaSource } {
  if (options.sceneId === "cr-01-extraction") {
    const first =
      options.mediaType === "static"
        ? source({
            meaning: "Fluxloom current runtime",
            mediaPath: path.join(
              options.runtimeRoot,
              "captures",
              "default-route-main-world-canvas.png"
            ),
            sceneContractMatched: false,
            captureContractPassed: false,
            normalized: true,
            pixelLeakReview: "missing",
            blockers: [
              "The default route is paused and does not contain the required extractor-to-delivery chain.",
              "This runtime-truth capture was not produced as a locked clean-room scene."
            ]
          })
        : missing("Fluxloom current runtime", "No cr-01 ten-second runtime motion capture exists.");
    const referencePath = path.join(
      options.referenceRoot,
      "private",
      "source-captures",
      options.mediaType === "static"
        ? "cr-01-extraction-static.png"
        : "cr-01-extraction-motion.webm"
    );
    const second = source({
      meaning: "shapez official black-box reference",
      mediaPath: referencePath,
      sceneContractMatched: true,
      captureContractPassed: options.referenceCapturePassed,
      normalized: options.mediaType === "static" || options.normalizedMotion,
      pixelLeakReview: options.watermarkPresent ? "fail" : "missing",
      blockers: options.referenceBlockers
    });
    return { first, second };
  }

  if (options.sceneId === "cr-02-belt-continuity") {
    const first = source({
      meaning: "Fluxloom live belt motion fixture",
      mediaPath:
        options.mediaType === "static"
          ? path.join(
              options.beltRoot,
              "frames",
              "normal",
              "frame-000--00000ms.png"
            )
          : path.join(options.beltRoot, "video", "live-belt-motion.webm"),
      sceneContractMatched: true,
      captureContractPassed: false,
      normalized: false,
      pixelLeakReview: "missing",
      blockers: [
        "Media dimensions are 1204x812 instead of 1440x900.",
        options.mediaType === "motion"
          ? "The video combines run, pause and resume over about 16 seconds instead of one normalized 10-second window."
          : "The frame was sampled from a motion-proof fixture rather than a locked static comparison capture."
      ]
    });
    return {
      first,
      second: missing(
        "shapez official black-box reference",
        "No cr-02 official black-box capture exists."
      )
    };
  }

  return {
    first: missing("Fluxloom current runtime", "Required clean-room scene is not captured."),
    second: missing(
      "shapez official black-box reference",
      "Required official black-box scene is not captured."
    )
  };
}

function source(value: CleanRoomMediaSource): CleanRoomMediaSource {
  return value;
}

function missing(meaning: string, reason: string): CleanRoomMediaSource {
  return {
    meaning,
    mediaPath: null,
    sceneContractMatched: false,
    captureContractPassed: false,
    normalized: false,
    pixelLeakReview: "missing",
    blockers: [reason]
  };
}

async function optionalJson(
  filename: string
): Promise<Record<string, unknown> | null> {
  try {
    const value = JSON.parse(await readFile(filename, "utf8")) as unknown;
    return isRecord(value) ? value : null;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return null;
    throw error;
  }
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
