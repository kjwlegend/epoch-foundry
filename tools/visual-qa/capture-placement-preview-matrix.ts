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
  capturePlacementPreviewPlan
} from "./placement-preview-browser-capture";
import type {
  PlacementPreviewCaptureRecord
} from "./placement-preview-capture-record";
import {
  PLACEMENT_PREVIEW_PROFILES,
  PLACEMENT_PREVIEW_STATES,
  PLACEMENT_PREVIEW_ZOOMS,
  createPlacementPreviewCaptureEnvironment,
  createPlacementPreviewCapturePlans,
  createPlacementPreviewFixture,
  noOpPlacementPreviewProfiles
} from "./placement-preview-capture-config";
import {
  createPlacementPreviewContactSheets,
  type ContactSheetCapture
} from "./placement-preview-contact-sheet";

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ??
  "round-placement-preview-matrix";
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
const plans = createPlacementPreviewCapturePlans();
const fixture = createPlacementPreviewFixture();
const captureEnvironment =
  createPlacementPreviewCaptureEnvironment();
const expectedCaptureCount =
  PLACEMENT_PREVIEW_STATES.length *
  PLACEMENT_PREVIEW_ZOOMS.length *
  PLACEMENT_PREVIEW_PROFILES.length;

if (plans.length !== expectedCaptureCount) {
  throw new Error(
    `Placement preview gate must produce ${expectedCaptureCount} captures; configured ${plans.length}`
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
const captures: PlacementPreviewCaptureRecord[] = [];
const contactSheetInputs: ContactSheetCapture[] = [];
let contactSheetCount = 0;
let completed = false;

try {
  for (const plan of plans) {
    const result = await capturePlacementPreviewPlan(
      browser,
      origin,
      STAGING_ROOT,
      CAPTURE_ROOT,
      plan,
      fixture,
      {
        browser: browserIdentity,
        entrypointSha256
      },
      captureEnvironment
    );
    captures.push(result.record);
    contactSheetInputs.push(result.contactSheetInput);
  }

  if (captures.length !== expectedCaptureCount) {
    throw new Error(
      `Placement preview gate captured ${captures.length} images, expected ${expectedCaptureCount}`
    );
  }
  const noOpProfiles = noOpPlacementPreviewProfiles(captures);
  if (noOpProfiles.length > 0) {
    throw new Error(
      `Placement preview profiles produced no visual effect: ${noOpProfiles.join(
        ", "
      )}`
    );
  }

  const contactSheets =
    await createPlacementPreviewContactSheets(
      browser,
      STAGING_ROOT,
      contactSheetInputs
    );
  contactSheetCount = contactSheets.length;
  const manifest = {
    schemaVersion: 1,
    gate: "interactive-placement-preview-matrix",
    roundId: ROUND_ID,
    specification:
      "docs/production/34-interactive-placement-preview-matrix-spec.md",
    build: {
      production: true,
      entrypoint: "dist/index.html",
      entrypointSha256,
      browser: browserIdentity,
      operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`,
      locale:
        captureEnvironment.locale,
      colorScheme:
        captureEnvironment.colorScheme,
      reducedMotion:
        captureEnvironment.reducedMotion,
      viewport:
        captureEnvironment.viewport,
      deviceScaleFactor:
        captureEnvironment
          .deviceScaleFactor,
      artMode:
        captureEnvironment.artMode,
      machineArt:
        captureEnvironment.machineArt,
      extractorArt:
        captureEnvironment.extractorArt,
      captureMode: "interactive-deterministic",
      visionEmulation:
        "Chromium CDP Emulation.setEmulatedVisionDeficiency"
    },
    fixture: {
      id: fixture.id,
      seed: fixture.seed,
      tick: fixture.tick
    },
    states: PLACEMENT_PREVIEW_STATES,
    zooms: PLACEMENT_PREVIEW_ZOOMS,
    profiles: PLACEMENT_PREVIEW_PROFILES,
    captures,
    contactSheets
  };
  const manifestPath = path.join(
    STAGING_ROOT,
    "placement-preview-capture-manifest.json"
  );
  await writeFile(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`
  );
  const checksums = [
    ...captures.map(({ sha256, file }) => ({
      file,
      sha256
    })),
    ...contactSheets.map(({ sha256, file }) => ({
      file,
      sha256
    })),
    {
      file: path.relative(STAGING_ROOT, manifestPath),
      sha256: createHash("sha256")
        .update(await readFile(manifestPath))
        .digest("hex")
    }
  ]
    .sort((first, second) =>
      first.file.localeCompare(second.file)
    )
    .map(({ sha256, file }) => `${sha256}  ${file}`)
    .join("\n");
  await writeFile(
    path.join(STAGING_ROOT, "SHA256SUMS.txt"),
    `${checksums}\n`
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
      gate: "interactive-placement-preview-matrix",
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      captures: captures.length,
      contactSheets: contactSheetCount,
      states: PLACEMENT_PREVIEW_STATES.length,
      profiles: PLACEMENT_PREVIEW_PROFILES.length,
      zooms: PLACEMENT_PREVIEW_ZOOMS.length,
      seed: fixture.seed,
      tick: fixture.tick,
      entrypointSha256
    },
    null,
    2
  )
);
