import os from "node:os";
import path from "node:path";
import { writeFile } from "node:fs/promises";
import {
  renderSha256Sums,
  sha256File
} from "./local-flow-diagnostic-artifacts";
import type {
  InspectionLocatorCapturePlan
} from "./inspection-locator-capture-config";
import type {
  InspectionLocatorCaptureRecord
} from "./inspection-locator-capture-record";
import type {
  InspectionLocatorContactSheetRecord
} from "./inspection-locator-contact-sheet";
import {
  LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT
} from "./local-flow-diagnostic-capture-config";
import type {
  LocalFlowProductionCaptureIdentity
} from "./local-flow-diagnostic-browser-capture";
import type {
  LocalFlowDiagnosticFixture
} from "./local-flow-diagnostic-fixtures";

export async function writeInspectionLocatorManifest(
  stagingRoot: string,
  roundId: string,
  production: LocalFlowProductionCaptureIdentity,
  fixtures: readonly LocalFlowDiagnosticFixture[],
  plans: readonly InspectionLocatorCapturePlan[],
  captures: readonly InspectionLocatorCaptureRecord[],
  verificationCaptures:
    readonly InspectionLocatorCaptureRecord[],
  contactSheets:
    readonly InspectionLocatorContactSheetRecord[]
): Promise<void> {
  const environment =
    LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT;
  const manifest = {
    schemaVersion: 1,
    gate: "inspection-locator-active-matrix",
    roundId,
    specification:
      "docs/production/37-inspector-local-flow-diagnostic-spec.md",
    build: {
      production: true,
      entrypoint: "dist/index.html",
      entrypointSha256: production.entrypointSha256,
      buildSha256: production.buildSha256,
      browser: production.browser,
      operatingSystem:
        `${os.platform()} ${os.release()} ${os.arch()}`,
      locale: environment.locale,
      colorScheme: environment.colorScheme,
      deviceScaleFactor: environment.deviceScaleFactor,
      captureMode:
        "explicit-slot-click-deterministic-viewport",
      screenshotPasses: 2,
      screenshotByteDeterminism: true,
      worldZoom: 0.5,
      machineArt: environment.machineArt,
      extractorArt: environment.extractorArt,
      visionEmulation:
        "Chromium CDP Emulation.setEmulatedVisionDeficiency"
    },
    fixtureGroundTruth: fixtures.map(
      ({ serialized: _serialized, ...fixture }) => fixture
    ),
    plans: plans.map((plan) => ({
      id: plan.id,
      filename: plan.filename,
      fixtureId: plan.fixture.id,
      slotIndex: plan.scenario.slotIndex,
      locatorPosition: plan.scenario.targetPosition,
      surfaceId: plan.surface.id,
      viewport: plan.surface.viewport,
      profileId: plan.profile.id
    })),
    captures,
    determinismPass2: verificationCaptures.map(
      ({ id, sha256 }) => ({ id, sha256 })
    ),
    contactSheets
  };
  const manifestPath = path.join(
    stagingRoot,
    "inspection-locator-capture-manifest.json"
  );
  await writeFile(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`
  );
  const artifacts = [
    ...captures.map(({ file, sha256 }) => ({
      file,
      sha256
    })),
    ...contactSheets.map(({ file, sha256 }) => ({
      file,
      sha256
    })),
    {
      file: path.relative(stagingRoot, manifestPath),
      sha256: await sha256File(manifestPath)
    }
  ];
  await writeFile(
    path.join(stagingRoot, "SHA256SUMS.txt"),
    renderSha256Sums(artifacts)
  );
}
