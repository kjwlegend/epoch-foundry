import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  captureAccessibilityPlan,
  type AccessibilityCaptureRecord
} from "./accessibility-browser-capture";
import {
  ACCESSIBILITY_CAPTURE_ENVIRONMENT,
  createAccessibilityCapturePlans,
  noOpAccessibilityProfiles
} from "./accessibility-capture-config";
import {
  createAccessibilityContactSheets,
  type ContactSheetCapture
} from "./accessibility-contact-sheet";
import { createVisualSceneFixture } from "./visual-scenarios";

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ??
  "round-extractor-accessibility";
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
const EXPECTED_CAPTURE_COUNT = 18;
const environment = ACCESSIBILITY_CAPTURE_ENVIRONMENT;
const plans = createAccessibilityCapturePlans();

if (plans.length !== EXPECTED_CAPTURE_COUNT) {
  throw new Error(
    `Accessibility gate must produce ${EXPECTED_CAPTURE_COUNT} captures; configured ${plans.length}`
  );
}

await rm(STAGING_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});
const browserIdentity = `chromium ${browser.version()}`;
const entrypointSha256 = createHash("sha256")
  .update(await readFile(path.resolve("dist", "index.html")))
  .digest("hex");
const captures: AccessibilityCaptureRecord[] = [];
const contactSheetInputs: ContactSheetCapture[] = [];
let contactSheetCount = 0;
let completed = false;

try {
  for (const plan of plans) {
    const result = await captureAccessibilityPlan(
      browser,
      origin,
      STAGING_ROOT,
      CAPTURE_ROOT,
      plan,
      { browser: browserIdentity, entrypointSha256 }
    );
    captures.push(result.record);
    contactSheetInputs.push(result.contactSheetInput);
  }

  if (captures.length !== EXPECTED_CAPTURE_COUNT) {
    throw new Error(
      `Accessibility gate captured ${captures.length} images, expected ${EXPECTED_CAPTURE_COUNT}`
    );
  }
  const noOpProfiles = noOpAccessibilityProfiles(captures);
  if (noOpProfiles.length > 0) {
    throw new Error(
      `Accessibility profiles produced no visual effect: ${noOpProfiles.join(
        ", "
      )}`
    );
  }

  const contactSheets = await createAccessibilityContactSheets(
    browser,
    STAGING_ROOT,
    contactSheetInputs
  );
  contactSheetCount = contactSheets.length;
  const manifest = {
    schemaVersion: 1,
    gate: "extractor-release-candidate-accessibility",
    roundId: ROUND_ID,
    build: {
      production: true,
      entrypoint: "dist/index.html",
      entrypointSha256,
      browser: browserIdentity,
      operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`,
      locale: environment.locale,
      colorScheme: environment.colorScheme,
      reducedMotion: environment.reducedMotion,
      viewport: environment.viewport,
      deviceScaleFactor: environment.deviceScaleFactor,
      machineArt: environment.machineArt,
      extractorArt: environment.extractorArt,
      captureMode: "static-deterministic",
      visionEmulation:
        "Chromium CDP Emulation.setEmulatedVisionDeficiency"
    },
    scenes: [
      ...new Set(plans.map(({ sceneVariant }) => sceneVariant.sceneId))
    ].map((sceneId) => {
      const fixture = createVisualSceneFixture(sceneId);
      return {
        id: fixture.id,
        title: fixture.title,
        purpose: fixture.purpose,
        seed: fixture.seed,
        tick: fixture.tick,
        focusPosition: fixture.focusPosition
      };
    }),
    captures,
    contactSheets
  };
  await writeFile(
    path.join(STAGING_ROOT, "accessibility-capture-manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`
  );
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await rename(STAGING_ROOT, OUTPUT_ROOT);
  completed = true;
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
  if (!completed) {
    await rm(STAGING_ROOT, { recursive: true, force: true });
  }
}

console.log(
  JSON.stringify(
    {
      gate: "extractor-release-candidate-accessibility",
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      captures: captures.length,
      contactSheets: contactSheetCount,
      uniqueTicks: [...new Set(captures.map(({ tick }) => tick))],
      entrypointSha256
    },
    null,
    2
  )
);
