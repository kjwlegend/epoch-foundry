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
import { captureUiShellR6CatalogDefinition } from
  "./ui-shell-r6-catalog-browser";
import {
  UI_SHELL_R6_CATALOG_BASELINE_QUERY,
  UI_SHELL_R6_CATALOG_BLIND_VARIANT,
  UI_SHELL_R6_CATALOG_CANDIDATE_QUERY,
  UI_SHELL_R6_CATALOG_DEFINITIONS,
  UI_SHELL_R6_CATALOG_FIXTURE_ID,
  UI_SHELL_R6_CATALOG_PROFILE,
  type UiShellR6CatalogCaptureRecord,
  type UiShellR6CatalogMode
} from "./ui-shell-r6-catalog-capture-config";
import {
  renderUiShellR6CatalogEvidenceReport,
  verifyUiShellR6CatalogCapturePairs,
  writeUiShellR6CatalogHashLedger
} from "./ui-shell-r6-catalog-evidence";
import { loadUiShellR6CatalogGate } from
  "./ui-shell-r6-catalog-gate";
import {
  materializeUiShellR6CatalogImmutableBaseline,
  type UiShellR6CatalogImmutableBaselineEvidence
} from "./ui-shell-r6-catalog-immutable-baseline";
import { createVisualSceneFixture } from "./visual-scenarios";

const ROUND_ID =
  process.env.FLUXLOOM_UI_SHELL_R6_CATALOG_ROUND ??
  "r-ui-shell-atlas-u4-r6-catalog-formal";
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const STAGING_ROOT = `${OUTPUT_ROOT}.staging`;
const IMMUTABLE_BASELINE_ROUND =
  process.env.FLUXLOOM_UI_SHELL_R6_CATALOG_IMMUTABLE_BASELINE_ROUND
    ?.trim() || null;
const MODES: readonly UiShellR6CatalogMode[] =
  process.env.FLUXLOOM_UI_SHELL_R6_CATALOG_CANDIDATE_FIRST === "1"
    ? ["candidate", "baseline"]
    : ["baseline", "candidate"];
const LIVE_CAPTURE_MODES: readonly UiShellR6CatalogMode[] =
  IMMUTABLE_BASELINE_ROUND ? ["candidate"] : MODES;
const STABILITY_SAMPLES = 4 as const;
const gate = await loadUiShellR6CatalogGate(
  process.env.FLUXLOOM_UI_SHELL_R6_CATALOG_GATE_DECISION
);

await rm(STAGING_ROOT, { recursive: true, force: true });
for (const mode of MODES) {
  await mkdir(path.join(STAGING_ROOT, mode), { recursive: true });
}

let server: Server | null = null;
let browser: Browser | null = null;
try {
  const captures: UiShellR6CatalogCaptureRecord[] = [];
  let immutableBaselineSource:
    UiShellR6CatalogImmutableBaselineEvidence | undefined;
  if (IMMUTABLE_BASELINE_ROUND) {
    const immutableBaseline =
      await materializeUiShellR6CatalogImmutableBaseline({
        visualQaRoot: path.resolve("artifacts", "visual-qa"),
        sourceRoundId: IMMUTABLE_BASELINE_ROUND,
        destinationRoot: STAGING_ROOT
      });
    captures.push(...immutableBaseline.captures);
    immutableBaselineSource = immutableBaseline.evidence;
  }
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
  for (const mode of LIVE_CAPTURE_MODES) {
    for (const definition of UI_SHELL_R6_CATALOG_DEFINITIONS) {
      console.log(`[ui-shell-r6-catalog] ${mode}/${definition.id}`);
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

  const pairChecks = await verifyUiShellR6CatalogCapturePairs(
    STAGING_ROOT,
    captures
  );
  const fixture = createVisualSceneFixture(
    UI_SHELL_R6_CATALOG_FIXTURE_ID
  );
  const manifest = {
    schemaVersion: 1,
    roundId: ROUND_ID,
    evidenceStatus: immutableBaselineSource
      ? "u4-r61-catalog-formal-source-capture-with-immutable-r5-baseline"
      : "u4-r6-catalog-formal-source-capture",
    comparisonProfile: UI_SHELL_R6_CATALOG_PROFILE,
    comparisonBoundary: "explicit-r5-vs-r6-atlas-v2-fixture",
    retainedR42SameSceneAvailable: false,
    blindRoundEligible: true,
    anonymousPackageGenerated: false,
    preferenceDecision: "not-collected",
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false,
    gateReference: gate,
    productionBuild: true,
    browser: `chromium ${browser.version()}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    fixtureSceneId: fixture.id,
    fixtureSeed: fixture.seed,
    fixtureTick: fixture.tick,
    fixtureCanonicalSha256: createHash("sha256")
      .update(fixture.serialized)
      .digest("hex"),
    publicBlindVariant: UI_SHELL_R6_CATALOG_BLIND_VARIANT,
    sources: {
      baseline: {
        role: "qa-only-r5-atlas-v2-fixture",
        query: UI_SHELL_R6_CATALOG_BASELINE_QUERY,
        expectedAtlasVariant: "atlas-v2",
        expectedR6Projection: "absent",
        ...(immutableBaselineSource
          ? {
              captureMethod: "immutable-source-byte-copy",
              recapturedThisRound: false,
              sourceRoundId: immutableBaselineSource.sourceRoundId
            }
          : {})
      },
      candidate: {
        role: "r6-atlas-v2-candidate",
        query: UI_SHELL_R6_CATALOG_CANDIDATE_QUERY,
        expectedAtlasVariant: "atlas-v2",
        expectedR6Projection: "ready",
        ...(immutableBaselineSource
          ? {
              captureMethod: "four-independent-contexts-exact",
              recapturedThisRound: true
            }
          : {})
      }
    },
    ...(immutableBaselineSource
      ? {
          captureSamplesThisRound: {
            baseline: 0,
            candidate: STABILITY_SAMPLES
          },
          immutableBaselineSource
        }
      : { stabilitySamplesPerComposition: STABILITY_SAMPLES }),
    pairChecks,
    captures
  };
  const manifestPath = path.join(STAGING_ROOT, "capture-manifest.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const reportPath = path.join(STAGING_ROOT, "evidence-report.md");
  await writeFile(
    reportPath,
    renderUiShellR6CatalogEvidenceReport(
      captures,
      pairChecks,
      gate,
      immutableBaselineSource
    )
  );
  await writeUiShellR6CatalogHashLedger(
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
        comparisonProfile: UI_SHELL_R6_CATALOG_PROFILE,
        pairs: pairChecks.length,
        captures: captures.length,
        immutableBaselineSource:
          immutableBaselineSource?.sourceRoundId ?? null,
        blindRoundEligible: true,
        preferenceDecision: "not-collected",
        runtimeApproved: false,
        humanApproved: false,
        aaaCertified: false
      },
      null,
      2
    )
  );
} catch (error) {
  if (
    process.env.FLUXLOOM_UI_SHELL_R6_CATALOG_KEEP_FAILED_STAGING !== "1"
  ) {
    await rm(STAGING_ROOT, { recursive: true, force: true });
  }
  throw error;
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
}

async function captureStableDefinition(
  browser: Browser,
  origin: string,
  captureRoot: string,
  mode: UiShellR6CatalogMode,
  definition: (typeof UI_SHELL_R6_CATALOG_DEFINITIONS)[number]
): Promise<UiShellR6CatalogCaptureRecord> {
  const samples: Array<{
    readonly capture: UiShellR6CatalogCaptureRecord;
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
    const capture = await captureUiShellR6CatalogDefinition(
      browser,
      origin,
      sampleRoot,
      mode,
      definition
    );
    samples.push({
      capture,
      filename: path.join(sampleRoot, definition.filename)
    });
  }
  const uniqueHashes = [
    ...new Set(samples.map(({ capture }) => capture.sha256))
  ];
  invariant(
    uniqueHashes.length === 1,
    `${mode}/${definition.id}: four contexts produced ${uniqueHashes.length} PNG hashes (${uniqueHashes.join(", ")})`
  );
  const selected = samples[0];
  invariant(selected, `${mode}/${definition.id}: no capture sample`);
  await copyFile(
    selected.filename,
    path.join(captureRoot, definition.filename)
  );
  return {
    ...selected.capture,
    reproducibility: {
      samples: STABILITY_SAMPLES,
      uniqueHashes: [uniqueHashes[0]!],
      selection: "all-samples-exact"
    }
  };
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
