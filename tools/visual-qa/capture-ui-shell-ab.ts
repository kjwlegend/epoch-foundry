import { chromium, type Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import type { Server } from "node:http";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import { captureUiShellAbDefinition } from "./ui-shell-ab-browser";
import {
  UI_SHELL_AB_BASELINE_QUERY,
  UI_SHELL_AB_DEFINITIONS,
  UI_SHELL_AB_FIXTURE_ID,
  UI_SHELL_AB_ROUND,
  UI_SHELL_AB_VARIANT,
  type UiShellAbCaptureRecord,
  type UiShellAbMode
} from "./ui-shell-ab-capture-config";
import { createUiShellCapturePolicy } from
  "./ui-shell-runtime-capture-config";
import {
  renderUiShellAbEvidenceReport,
  verifyUiShellAbCapturePairs,
  writeUiShellAbHashLedger
} from "./ui-shell-ab-evidence";
import { loadUiShellAbEvidenceContext } from "./ui-shell-ab-gate";
import { UI_SHELL_AB_DETERMINISM_POLICY } from
  "./ui-shell-ab-determinism-policy";
import { createVisualSceneFixture } from "./visual-scenarios";

const ROUND_ID =
  process.env.FLUXLOOM_UI_SHELL_AB_ROUND ?? UI_SHELL_AB_ROUND;
const CAPTURE_POLICY = createUiShellCapturePolicy(
  process.env.FLUXLOOM_UI_SHELL_VARIANT
);
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const STAGING_ROOT = `${OUTPUT_ROOT}.staging`;
const MODES: readonly UiShellAbMode[] = ["baseline", "candidate"];
const STABILITY_SAMPLES = 4;
const evidence = await loadUiShellAbEvidenceContext(
  process.env.FLUXLOOM_UI_SHELL_AB_GATE_DECISION
);

await rm(STAGING_ROOT, { recursive: true, force: true });
for (const mode of MODES) {
  await mkdir(path.join(STAGING_ROOT, mode), { recursive: true });
}

let server: Server | null = null;
let browser: Browser | null = null;
try {
  const started = await startStaticBuildServer();
  server = started.server;
  browser = await chromium.launch({
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--disable-font-subpixel-positioning",
      "--disable-gpu-compositing",
      "--disable-skia-runtime-opts",
      "--force-color-profile=srgb",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader"
    ]
  });
  const captures: UiShellAbCaptureRecord[] = [];
  for (const mode of MODES) {
    for (const definition of UI_SHELL_AB_DEFINITIONS) {
      console.log(`[ui-shell-ab] stabilizing ${mode}/${definition.id}`);
      captures.push(
        await captureStableDefinition(
          browser,
          started.origin,
          path.join(STAGING_ROOT, mode),
          mode,
          definition
        )
      );
    }
  }
  await rm(path.join(STAGING_ROOT, ".stability"), {
    recursive: true,
    force: true
  });

  const pairChecks = await verifyUiShellAbCapturePairs(
    STAGING_ROOT,
    captures
  );
  const fixture = createVisualSceneFixture(UI_SHELL_AB_FIXTURE_ID);
  const manifest = {
    schemaVersion: 1,
    roundId: ROUND_ID,
    evidenceStatus: evidence.evidenceStatus,
    preferenceDecision: "not-collected",
    blindRoundEligible: evidence.blindRoundEligible,
    anonymousPackageGenerated: false,
    runtimeApproved: false,
    aaaCertified: false,
    blockingFindings: evidence.blockingFindings,
    gateReference: evidence.gateReference,
    productionBuild: true,
    browser: `chromium ${browser.version()}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    deviceScaleFactor: 1,
    fixtureSceneId: fixture.id,
    fixtureSeed: fixture.seed,
    fixtureTick: fixture.tick,
    fixtureCanonicalSha256: createHash("sha256")
      .update(fixture.serialized)
      .digest("hex"),
    variant: UI_SHELL_AB_VARIANT,
    candidateVariant: CAPTURE_POLICY.variant,
    determinismPolicy: UI_SHELL_AB_DETERMINISM_POLICY,
    sources: {
      baseline: {
        query: UI_SHELL_AB_BASELINE_QUERY,
        expectedAtlasState: "absent"
      },
      candidate: {
        query: CAPTURE_POLICY.candidateQuery,
        expectedAtlasState: "ready"
      }
    },
    pairChecks,
    captures
  };
  const manifestPath = path.join(STAGING_ROOT, "capture-manifest.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const reportPath = path.join(STAGING_ROOT, "evidence-report.md");
  await writeFile(
    reportPath,
    renderUiShellAbEvidenceReport(
      captures,
      pairChecks,
      evidence,
      CAPTURE_POLICY
    )
  );
  await writeUiShellAbHashLedger(
    STAGING_ROOT,
    captures,
    manifestPath,
    reportPath
  );

  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await rename(STAGING_ROOT, OUTPUT_ROOT);
  console.log(
    JSON.stringify(
      {
        roundId: ROUND_ID,
        output: OUTPUT_ROOT,
        candidateVariant: CAPTURE_POLICY.variant,
        pairs: pairChecks.length,
        captures: captures.length,
        preferenceDecision: "not-collected",
        blindRoundEligible: evidence.blindRoundEligible,
        anonymousPackageGenerated: false,
        runtimeApproved: false,
        aaaCertified: false
      },
      null,
      2
    )
  );
} catch (error) {
  await rm(STAGING_ROOT, { recursive: true, force: true });
  throw error;
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
}

async function captureStableDefinition(
  browser: Browser,
  origin: string,
  captureRoot: string,
  mode: UiShellAbMode,
  definition: (typeof UI_SHELL_AB_DEFINITIONS)[number]
): Promise<UiShellAbCaptureRecord> {
  const samples: Array<{
    readonly capture: UiShellAbCaptureRecord;
    readonly filename: string;
  }> = [];
  const definitionRoot = path.join(
    STAGING_ROOT,
    ".stability",
    mode,
    definition.id
  );
  for (let sample = 1; sample <= STABILITY_SAMPLES; sample += 1) {
    const sampleRoot = path.join(definitionRoot, `sample-${sample}`);
    await mkdir(sampleRoot, { recursive: true });
    const capture = await captureUiShellAbDefinition(
      browser,
      origin,
      sampleRoot,
      mode,
      definition,
      CAPTURE_POLICY
    );
    samples.push({
      capture,
      filename: path.join(sampleRoot, definition.filename)
    });
  }
  const ordered = [...samples].sort((left, right) =>
    left.capture.sha256.localeCompare(right.capture.sha256)
  );
  const selected = ordered[0];
  if (!selected) throw new Error(`${mode}/${definition.id}: no samples`);
  const uniqueHashes = [
    ...new Set(samples.map(({ capture }) => capture.sha256))
  ].sort();
  await copyFile(
    selected.filename,
    path.join(captureRoot, definition.filename)
  );
  return {
    ...selected.capture,
    reproducibility: {
      samples: STABILITY_SAMPLES,
      uniqueHashes,
      selection: "lowest-sha256"
    }
  };
}
