import type {
  LocalFlowDiagnosticCaptureRecord
} from "./local-flow-diagnostic-capture-record";
import {
  localFlowCaptureCoverageFailures,
  noOpLocalFlowDiagnosticProfiles
} from "./local-flow-diagnostic-capture-config";

export function assertLocalFlowCaptureGate(
  records: readonly LocalFlowDiagnosticCaptureRecord[]
): void {
  const coverageFailures =
    localFlowCaptureCoverageFailures(records);
  if (coverageFailures.length > 0) {
    throw new Error(
      `Local-flow capture matrix is incomplete: ${coverageFailures.join(
        ", "
      )}`
    );
  }
  const noOpProfiles =
    noOpLocalFlowDiagnosticProfiles(records);
  if (noOpProfiles.length > 0) {
    throw new Error(
      `Local-flow profiles produced no static visual effect: ${noOpProfiles.join(
        ", "
      )}`
    );
  }
}

export function assertLocalFlowByteDeterminism(
  firstPass: readonly LocalFlowDiagnosticCaptureRecord[],
  secondPass: readonly LocalFlowDiagnosticCaptureRecord[]
): void {
  const secondById = new Map(
    secondPass.map((capture) => [capture.id, capture])
  );
  const failures = firstPass.flatMap((capture) => {
    const repeated = secondById.get(capture.id);
    return repeated?.sha256 === capture.sha256
      ? []
      : [
          `${capture.id}:${capture.sha256}:${repeated?.sha256 ?? "missing"}`
        ];
  });
  if (failures.length > 0) {
    throw new Error(
      `Local-flow screenshots are not byte deterministic: ${failures.join(
        ", "
      )}`
    );
  }
}
