import { chromium } from "@playwright/test";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  captureInspectionLocatorPlan
} from "./inspection-locator-browser-capture";
import {
  createInspectionLocatorCapturePlans,
  INSPECTION_LOCATOR_PROFILES,
  INSPECTION_LOCATOR_SCENARIOS,
  INSPECTION_LOCATOR_SURFACES
} from "./inspection-locator-capture-config";
import type {
  InspectionLocatorCaptureRecord
} from "./inspection-locator-capture-record";
import {
  createInspectionLocatorContactSheets,
  type InspectionLocatorContactSheetCapture
} from "./inspection-locator-contact-sheet";
import {
  assertInspectionLocatorByteDeterminism,
  assertInspectionLocatorCaptureGate
} from "./inspection-locator-gate-validation";
import {
  writeInspectionLocatorManifest
} from "./inspection-locator-manifest";
import {
  hashDirectory,
  publishStagedDirectory,
  sha256File
} from "./local-flow-diagnostic-artifacts";
import {
  createLocalFlowDiagnosticFixtures
} from "./local-flow-diagnostic-fixtures";

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ??
  "round-inspection-locator";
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
const plans = createInspectionLocatorCapturePlans();
const wantedIds: ReadonlySet<string> = new Set(
  INSPECTION_LOCATOR_SCENARIOS.map(
    ({ fixture }) => fixture.id
  )
);
const fixtures = createLocalFlowDiagnosticFixtures().filter(
  ({ id }) => wantedIds.has(id)
);
const fixturesById = new Map(
  fixtures.map((fixture) => [fixture.id, fixture])
);
const expectedCaptureCount =
  fixtures.length *
  INSPECTION_LOCATOR_SURFACES.length *
  INSPECTION_LOCATOR_PROFILES.length;

if (
  fixtures.length !== 2 ||
  expectedCaptureCount !== 16 ||
  plans.length !== 16
) {
  throw new Error(
    `Inspection-locator gate must produce 16 captures; configured ${plans.length}`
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
const productionIdentity = {
  browser: `chromium ${browser.version()}`,
  entrypointSha256: await sha256File(
    path.resolve("dist", "index.html")
  ),
  buildSha256: await hashDirectory(path.resolve("dist"))
};
const captures: InspectionLocatorCaptureRecord[] = [];
const verificationCaptures:
  InspectionLocatorCaptureRecord[] = [];
const sheetInputs:
  InspectionLocatorContactSheetCapture[] = [];
let contactSheetCount = 0;
let completed = false;

try {
  for (const plan of plans) {
    const fixture = fixturesById.get(plan.fixture.id);
    if (!fixture) {
      throw new Error(`${plan.id} has no validated fixture`);
    }
    const result = await captureInspectionLocatorPlan(
      browser,
      origin,
      STAGING_ROOT,
      CAPTURE_ROOT,
      plan,
      fixture,
      productionIdentity
    );
    captures.push(result.record);
    sheetInputs.push(result.contactSheetInput);
  }
  assertInspectionLocatorCaptureGate(captures);

  for (const plan of plans) {
    const fixture = fixturesById.get(plan.fixture.id);
    if (!fixture) {
      throw new Error(
        `${plan.id} has no fixture in determinism pass`
      );
    }
    const result = await captureInspectionLocatorPlan(
      browser,
      origin,
      STAGING_ROOT,
      VERIFICATION_ROOT,
      plan,
      fixture,
      productionIdentity
    );
    verificationCaptures.push(result.record);
  }
  assertInspectionLocatorCaptureGate(
    verificationCaptures
  );
  assertInspectionLocatorByteDeterminism(
    captures,
    verificationCaptures
  );
  await rm(VERIFICATION_ROOT, {
    recursive: true,
    force: true
  });

  const contactSheets =
    await createInspectionLocatorContactSheets(
      browser,
      STAGING_ROOT,
      sheetInputs
    );
  contactSheetCount = contactSheets.length;
  if (contactSheetCount !== 2) {
    throw new Error(
      `Inspection-locator gate produced ${contactSheetCount} sheets; expected 2`
    );
  }
  await writeInspectionLocatorManifest(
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
      gate: "inspection-locator-active-matrix",
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      states: fixtures.length,
      surfaces: INSPECTION_LOCATOR_SURFACES.length,
      profiles: INSPECTION_LOCATOR_PROFILES.length,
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
