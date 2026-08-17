import type {
  InfiniteWorldBrowserAuthority
} from "./infinite-world-browser-authority";
import type { RasterComparison } from "./infinite-world-raster-diff";
import type {
  InfiniteWorldSeamPlan,
  OracleCameraCell
} from "./infinite-world-seam-plan";

export type InfiniteWorldFramePhase =
  | "a-first"
  | "b"
  | "a-return";

export interface InfiniteWorldFrameRecord {
  readonly phase: InfiniteWorldFramePhase;
  readonly camera: OracleCameraCell;
  readonly file: string;
  readonly pngSha256: string;
  readonly byteLength: number;
  readonly clip: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly authority: InfiniteWorldBrowserAuthority;
  readonly authorityStableAcrossCapture: true;
}

export interface InfiniteWorldComparisonRecord {
  readonly id: string;
  readonly kind:
    | "adjacent-a-vs-b"
    | "adjacent-b-vs-a-return"
    | "roundtrip-a-vs-a-return";
  readonly leftPhase: InfiniteWorldFramePhase;
  readonly rightPhase: InfiniteWorldFramePhase;
  readonly passed: boolean;
  readonly result: Omit<RasterComparison, "diffPngBase64">;
  readonly diffFile: string | null;
  readonly diffPngSha256: string | null;
}

export interface InfiniteWorldSequenceRecord {
  readonly id: string;
  readonly status: "pass" | "fail";
  readonly plan: InfiniteWorldSeamPlan;
  readonly initialUrl: string;
  readonly frames: readonly InfiniteWorldFrameRecord[];
  readonly comparisons: readonly InfiniteWorldComparisonRecord[];
  readonly installedFixtureByteIdentical: boolean;
  readonly installedFixtureSemanticUnchanged: boolean;
  readonly installedFixtureSha256: string | null;
  readonly pageErrors: readonly string[];
  readonly consoleErrors: readonly string[];
  readonly failures: readonly string[];
  readonly diagnosticScreenshot: string | null;
}

export interface InfiniteWorldCapturePaths {
  readonly outputRoot: string;
  readonly captureRoot: string;
  readonly diffRoot: string;
  readonly diagnosticRoot: string;
}

export interface CapturedInfiniteWorldFrame {
  readonly record: InfiniteWorldFrameRecord;
  readonly png: Buffer;
}
