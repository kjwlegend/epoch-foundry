import type {
  CleanRoomMatchGrade,
  CleanRoomMediaType,
  CleanRoomSceneId,
  CleanRoomScoreDimension
} from "./shapez-clean-room-blind-contract";

export interface CleanRoomMediaSource {
  readonly meaning: string;
  readonly mediaPath: string | null;
  readonly sceneContractMatched: boolean;
  readonly captureContractPassed: boolean;
  readonly normalized: boolean;
  readonly pixelLeakReview: "pass" | "fail" | "missing";
  readonly blockers: readonly string[];
}

export interface CleanRoomPairInput {
  readonly sceneId: CleanRoomSceneId;
  readonly matchGrade: CleanRoomMatchGrade;
  readonly playerTask: string;
  readonly mediaType: CleanRoomMediaType;
  readonly first: CleanRoomMediaSource;
  readonly second: CleanRoomMediaSource;
  readonly applicableDimensions: readonly CleanRoomScoreDimension[];
  readonly notApplicable: Readonly<
    Partial<Record<CleanRoomScoreDimension, string>>
  >;
}

export interface CleanRoomSupportingEvidence {
  readonly role: string;
  readonly path: string;
  readonly excludedFromPairingBecause: string;
}

export interface CleanRoomRoundInput {
  readonly protocolVersion: string;
  readonly pairs: readonly CleanRoomPairInput[];
  readonly supportingEvidence: readonly CleanRoomSupportingEvidence[];
}

export interface ObservedMedia {
  readonly kind: CleanRoomMediaType;
  readonly format: "png" | "webm" | "unknown";
  readonly width: number | null;
  readonly height: number | null;
  readonly durationSeconds: number | null;
  readonly framesPerSecond: number | null;
  readonly sha256: string | null;
}

export interface CleanRoomEligibilityRecord {
  readonly sceneId: CleanRoomSceneId;
  readonly matchGrade: CleanRoomMatchGrade;
  readonly mediaType: CleanRoomMediaType;
  readonly eligible: boolean;
  readonly blockers: readonly string[];
  readonly firstObserved: ObservedMedia | null;
  readonly secondObserved: ObservedMedia | null;
}

export interface CleanRoomBuildOptions {
  readonly roundId: string;
  readonly seed: string;
  readonly evaluatorCount: number;
  readonly shuffleSides: boolean;
  readonly outputRoot: string;
  readonly hmacKey: Uint8Array | null;
}

export interface CleanRoomBuildResult {
  readonly roundId: string;
  readonly status:
    | "blocked-preflight"
    | "partial-diagnostic"
    | "ready-for-independent-scoring";
  readonly evaluatorCount: number;
  readonly eligiblePairCount: number;
  readonly requiredPairCount: number;
  readonly formalBenchmarkEligible: boolean;
  readonly publicLeakFree: boolean;
  readonly hashedFileCount: number;
  readonly eligibility: readonly CleanRoomEligibilityRecord[];
}
