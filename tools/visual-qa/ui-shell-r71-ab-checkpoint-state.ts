import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";
import type {
  UiShellR71AbCaptureRecord,
  UiShellR71AbFinalState
} from "./ui-shell-r71-ab-capture-config";
import { readUiShellR71AbFinalState } from
  "./ui-shell-r71-ab-page-state";

export type UiShellR71AbCheckpointStage =
  | "afterActions"
  | "beforeWarm"
  | "afterWarm"
  | "afterFinal";

export interface UiShellR71AbStateCheckpoint {
  readonly stage: UiShellR71AbCheckpointStage;
  readonly activeElement: string;
  readonly fontsStatus: FontFaceSetLoadStatus;
  readonly finalStateDigestSha256: string;
  readonly geometryDigestSha256: string;
}

export interface UiShellR71AbCheckpointReading {
  readonly evidence: UiShellR71AbStateCheckpoint;
  readonly finalState: UiShellR71AbFinalState;
}

export async function readUiShellR71AbCheckpoint(
  page: Page,
  authority: UiShellR71AbCaptureRecord["fixture"],
  stage: UiShellR71AbCheckpointStage
): Promise<UiShellR71AbCheckpointReading> {
  const [finalState, fontsStatus] = await Promise.all([
    readUiShellR71AbFinalState(page, authority),
    page.evaluate(() => document.fonts.status)
  ]);
  return {
    evidence: {
      stage,
      activeElement: finalState.activeElement,
      fontsStatus,
      finalStateDigestSha256: digest(finalState),
      geometryDigestSha256: digest(finalState.geometry)
    },
    finalState
  };
}

export function assertUiShellR71AbThreeStageState(
  beforeWarm: UiShellR71AbCheckpointReading,
  afterWarm: UiShellR71AbCheckpointReading,
  afterFinal: UiShellR71AbCheckpointReading
): string {
  const stateDigests = [beforeWarm, afterWarm, afterFinal].map(
    ({ evidence }) => evidence.finalStateDigestSha256
  );
  invariant(
    new Set(stateDigests).size === 1,
    "beforeWarm/afterWarm/afterFinal final-state digests differ"
  );
  return stateDigests[0] ?? "";
}

function digest(value: unknown): string {
  return createHash("sha256")
    .update(Buffer.from(JSON.stringify(value)))
    .digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
