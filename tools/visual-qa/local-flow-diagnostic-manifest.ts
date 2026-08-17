import os from "node:os";
import path from "node:path";
import { writeFile } from "node:fs/promises";
import {
  renderSha256Sums,
  sha256File
} from "./local-flow-diagnostic-artifacts";
import type {
  LocalFlowProductionCaptureIdentity
} from "./local-flow-diagnostic-browser-capture";
import type {
  LocalFlowDiagnosticCaptureRecord
} from "./local-flow-diagnostic-capture-record";
import {
  LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT,
  LOCAL_FLOW_DIAGNOSTIC_PROFILES,
  LOCAL_FLOW_DIAGNOSTIC_SURFACES,
  type LocalFlowDiagnosticCapturePlan
} from "./local-flow-diagnostic-capture-config";
import type {
  LocalFlowDiagnosticContactSheetRecord
} from "./local-flow-diagnostic-contact-sheet";
import type {
  LocalFlowDiagnosticFixture
} from "./local-flow-diagnostic-fixtures";

export async function writeLocalFlowDiagnosticManifest(
  stagingRoot: string,
  roundId: string,
  production: LocalFlowProductionCaptureIdentity,
  fixtures: readonly LocalFlowDiagnosticFixture[],
  plans: readonly LocalFlowDiagnosticCapturePlan[],
  captures: readonly LocalFlowDiagnosticCaptureRecord[],
  verificationCaptures:
    readonly LocalFlowDiagnosticCaptureRecord[],
  contactSheets:
    readonly LocalFlowDiagnosticContactSheetRecord[]
): Promise<void> {
  const manifest = {
    schemaVersion: 1,
    gate: "inspector-local-flow-diagnostic-matrix",
    roundId,
    specification:
      "docs/production/37-inspector-local-flow-diagnostic-spec.md",
    build: {
      production: true,
      entrypoint: "dist/index.html",
      entrypointSha256: production.entrypointSha256,
      buildSha256: production.buildSha256,
      browser: production.browser,
      operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`,
      locale:
        LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT.locale,
      colorScheme:
        LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT
          .colorScheme,
      deviceScaleFactor: 1,
      captureMode:
        "interactive-deterministic-full-page",
      screenshotPasses: 2,
      screenshotByteDeterminism: true,
      machineArt: "procedural",
      extractorArt: "rotated-v0",
      visionEmulation:
        "Chromium CDP Emulation.setEmulatedVisionDeficiency"
    },
    fixtureGroundTruth: fixtures.map(
      ({
        serialized: _serialized,
        ...fixture
      }) => fixture
    ),
    surfaces: LOCAL_FLOW_DIAGNOSTIC_SURFACES,
    profiles: LOCAL_FLOW_DIAGNOSTIC_PROFILES,
    plans: plans.map((plan) => ({
      id: plan.id,
      filename: plan.filename,
      fixtureId: plan.fixture.id,
      surfaceId: plan.surface.id,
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
    "local-flow-diagnostic-capture-manifest.json"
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
