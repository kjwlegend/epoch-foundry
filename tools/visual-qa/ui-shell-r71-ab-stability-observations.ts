import type {
  UiShellR71AbStateCheckpoint
} from "./ui-shell-r71-ab-checkpoint-state";
import type { UiShellR71AbBarrierId } from
  "./ui-shell-r71-ab-capture-environment";
import type {
  UiShellR71AbPointerObservation,
  UiShellR71AbStyleInstallObservation
} from "./ui-shell-r71-ab-pointer-style";
import type { UiShellR71AbRenderStabilityObservation } from
  "./ui-shell-r71-ab-render-geometry";

export interface UiShellR71AbBarrierObservation {
  readonly barrierId: UiShellR71AbBarrierId;
  readonly animationFrames: 2;
  readonly fontsStatusBefore: FontFaceSetLoadStatus;
  readonly fontsStatusAfter: "loaded";
}

export interface UiShellR71AbContextStabilityEvidence {
  readonly pointer: UiShellR71AbPointerObservation;
  readonly styleInstall: UiShellR71AbStyleInstallObservation;
  readonly barriers: readonly [
    UiShellR71AbBarrierObservation,
    UiShellR71AbBarrierObservation
  ];
  readonly checkpoints: readonly [
    UiShellR71AbStateCheckpoint,
    UiShellR71AbStateCheckpoint,
    UiShellR71AbStateCheckpoint,
    UiShellR71AbStateCheckpoint
  ];
  readonly renderObservations: readonly [
    UiShellR71AbRenderStabilityObservation,
    UiShellR71AbRenderStabilityObservation,
    UiShellR71AbRenderStabilityObservation
  ];
  readonly threeStageFinalStateDigestSha256: string;
}

export type {
  UiShellR71AbCheckpointReading,
  UiShellR71AbCheckpointStage,
  UiShellR71AbStateCheckpoint
} from "./ui-shell-r71-ab-checkpoint-state";
export type {
  UiShellR71AbPointerObservation,
  UiShellR71AbStyleInstallObservation
} from "./ui-shell-r71-ab-pointer-style";
export type {
  UiShellR71AbPhysicalEdgeObservation,
  UiShellR71AbRenderStabilityObservation
} from "./ui-shell-r71-ab-render-geometry";
