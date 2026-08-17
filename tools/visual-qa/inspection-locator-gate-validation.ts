import type {
  InspectionLocatorCaptureRecord
} from "./inspection-locator-capture-record";
import {
  inspectionLocatorCoverageFailures,
  noOpInspectionLocatorProfiles
} from "./inspection-locator-capture-config";

export function assertInspectionLocatorCaptureGate(
  records: readonly InspectionLocatorCaptureRecord[]
): void {
  const coverageFailures =
    inspectionLocatorCoverageFailures(records);
  if (coverageFailures.length > 0) {
    throw new Error(
      `Inspection-locator matrix is incomplete: ${coverageFailures.join(
        ", "
      )}`
    );
  }
  const noOpProfiles =
    noOpInspectionLocatorProfiles(records);
  if (noOpProfiles.length > 0) {
    throw new Error(
      `Inspection-locator profiles produced no static visual effect: ${noOpProfiles.join(
        ", "
      )}`
    );
  }
}

export function assertInspectionLocatorByteDeterminism(
  firstPass: readonly Pick<
    InspectionLocatorCaptureRecord,
    "id" | "sha256"
  >[],
  secondPass: readonly Pick<
    InspectionLocatorCaptureRecord,
    "id" | "sha256"
  >[]
): void {
  const firstIds = new Set(
    firstPass.map(({ id }) => id)
  );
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
  for (const capture of secondPass) {
    if (!firstIds.has(capture.id)) {
      failures.push(`${capture.id}:unexpected-second-pass`);
    }
  }
  if (failures.length > 0) {
    throw new Error(
      `Inspection-locator screenshots are not byte deterministic: ${failures.join(
        ", "
      )}`
    );
  }
}
