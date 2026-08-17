import { chromium } from "@playwright/test";
import {
  mkdir,
  rm
} from "node:fs/promises";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  hashDirectory,
  publishStagedDirectory,
  sha256File
} from "./local-flow-diagnostic-artifacts";
import {
  captureLocalFlowDiagnosticPlan
} from "./local-flow-diagnostic-browser-capture";
import type {
  LocalFlowDiagnosticCaptureRecord
} from "./local-flow-diagnostic-capture-record";
import {
  LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT,
  LOCAL_FLOW_DIAGNOSTIC_PROFILES,
  LOCAL_FLOW_DIAGNOSTIC_SURFACES,
  createLocalFlowDiagnosticCapturePlans
} from "./local-flow-diagnostic-capture-config";
import {
  createLocalFlowDiagnosticContactSheets,
  type LocalFlowDiagnosticContactSheetCapture
} from "./local-flow-diagnostic-contact-sheet";
import {
  createLocalFlowDiagnosticFixtures
} from "./local-flow-diagnostic-fixtures";
import {
  assertLocalFlowByteDeterminism,
  assertLocalFlowCaptureGate
} from "./local-flow-diagnostic-gate-validation";
import {
  writeLocalFlowDiagnosticManifest
} from "./local-flow-diagnostic-manifest";

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ??
  "round-local-flow-diagnostic";
const OUTPUT_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  ROUND_ID
);
const STAGING_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  `.${ROUND_ID}.staging-${process.pid}`
);
const CAPTURE_ROOT = path.join(STAGING_ROOT, "captures");
const VERIFICATION_ROOT = path.join(
  STAGING_ROOT,
  ".determinism-pass-2"
);
const plans = createLocalFlowDiagnosticCapturePlans();
const fixtures = createLocalFlowDiagnosticFixtures();
const fixturesById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture])
);
const expectedCaptureCount =
  fixtures.length *
  LOCAL_FLOW_DIAGNOSTIC_SURFACES.length *
  LOCAL_FLOW_DIAGNOSTIC_PROFILES.length;

if (expectedCaptureCount !== 192 || plans.length !== 192) {
  throw new Error(
    `Local-flow diagnostic gate must produce 192 captures; configured ${plans.length}`
  );
}

await rm(STAGING_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });
await mkdir(VERIFICATION_ROOT, { recursive: true });

const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});
const browserIdentity = `chromium ${browser.version()}`;
const entrypointPath = path.resolve("dist", "index.html");
const productionIdentity = {
  browser: browserIdentity,
  entrypointSha256: await sha256File(entrypointPath),
  buildSha256: await hashDirectory(path.resolve("dist"))
};
const captures: LocalFlowDiagnosticCaptureRecord[] = [];
const verificationCaptures:
  LocalFlowDiagnosticCaptureRecord[] = [];
const contactSheetInputs:
  LocalFlowDiagnosticContactSheetCapture[] = [];
let contactSheetCount = 0;
let completed = false;

try {
  for (const plan of plans) {
    const fixture = fixturesById.get(plan.fixture.id);
    if (!fixture) {
      throw new Error(
        `${plan.id} has no validated fixture`
      );
    }
    const result = await captureLocalFlowDiagnosticPlan(
      browser,
      origin,
      STAGING_ROOT,
      CAPTURE_ROOT,
      plan,
      fixture,
      productionIdentity,
      LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT
    );
    captures.push(result.record);
    contactSheetInputs.push(result.contactSheetInput);
  }
  assertLocalFlowCaptureGate(captures);

  for (const plan of plans) {
    const fixture = fixturesById.get(plan.fixture.id);
    if (!fixture) {
      throw new Error(
        `${plan.id} has no validated fixture in determinism pass`
      );
    }
    const result = await captureLocalFlowDiagnosticPlan(
      browser,
      origin,
      STAGING_ROOT,
      VERIFICATION_ROOT,
      plan,
      fixture,
      productionIdentity,
      LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT
    );
    verificationCaptures.push(result.record);
  }
  assertLocalFlowCaptureGate(verificationCaptures);
  assertLocalFlowByteDeterminism(
    captures,
    verificationCaptures
  );
  await rm(VERIFICATION_ROOT, {
    recursive: true,
    force: true
  });

  const contactSheets =
    await createLocalFlowDiagnosticContactSheets(
      browser,
      STAGING_ROOT,
      contactSheetInputs
    );
  contactSheetCount = contactSheets.length;
  if (contactSheetCount !== fixtures.length) {
    throw new Error(
      `Local-flow diagnostic gate produced ${contactSheetCount} contact sheets; expected ${fixtures.length}`
    );
  }

  await writeLocalFlowDiagnosticManifest(
    STAGING_ROOT,
    ROUND_ID,
    productionIdentity,
    fixtures,
    plans,
    captures,
    verificationCaptures,
    contactSheets
  );
  await publishStagedDirectory(
    STAGING_ROOT,
    OUTPUT_ROOT
  );
  completed = true;
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
  if (!completed) {
    await rm(STAGING_ROOT, {
      recursive: true,
      force: true
    });
  }
}

console.log(
  JSON.stringify(
    {
      gate: "inspector-local-flow-diagnostic-matrix",
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      states: fixtures.length,
      surfaces: LOCAL_FLOW_DIAGNOSTIC_SURFACES.length,
      profiles: LOCAL_FLOW_DIAGNOSTIC_PROFILES.length,
      captures: captures.length,
      screenshotPasses: 2,
      deterministicCaptures: verificationCaptures.length,
      contactSheets: contactSheetCount,
      entrypointSha256:
        productionIdentity.entrypointSha256,
      buildSha256: productionIdentity.buildSha256
    },
    null,
    2
  )
);
