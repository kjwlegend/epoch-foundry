import { chromium, type Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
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
import {
  captureUiShellDefinition
} from "./ui-shell-runtime-capture";
import {
  UI_SHELL_CAPTURE_DEFINITIONS,
  UI_SHELL_CAPTURE_FIXTURE_ID,
  createUiShellCapturePolicy,
  type CaptureRecord
} from "./ui-shell-runtime-capture-config";

const ROUND_ID =
  process.env.FLUXLOOM_UI_SHELL_ROUND ??
  "r-ui-shell-atlas-u4-runtime-candidate";
const CAPTURE_POLICY = createUiShellCapturePolicy(
  process.env.FLUXLOOM_UI_SHELL_VARIANT
);
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const STAGING_ROOT = `${OUTPUT_ROOT}.staging`;
const CAPTURE_ROOT = path.join(STAGING_ROOT, "captures");

await rm(STAGING_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

let server: Server | null = null;
let browser: Browser | null = null;
try {
  const started = await startStaticBuildServer();
  server = started.server;
  browser = await chromium.launch({
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding"
    ]
  });
  const captures: CaptureRecord[] = [];
  for (const definition of UI_SHELL_CAPTURE_DEFINITIONS) {
    console.log(`[ui-shell-capture] composing ${definition.id}`);
    try {
      captures.push(
        await captureUiShellDefinition(
          browser,
          started.origin,
          CAPTURE_ROOT,
          definition,
          CAPTURE_POLICY
        )
      );
    } catch (error) {
      throw new Error(
        `${definition.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
        { cause: error }
      );
    }
  }

  const manifest = {
    schemaVersion: 1,
    roundId: ROUND_ID,
    evidenceStatus: "u4-runtime-candidate-only",
    u4Decision: "not-evaluated",
    runtimeApproved: false,
    aaaCertified: false,
    productionBuild: true,
    browser: `chromium ${browser.version()}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    fixtureSceneId: UI_SHELL_CAPTURE_FIXTURE_ID,
    candidateVariant: CAPTURE_POLICY.variant,
    candidateQuery: CAPTURE_POLICY.candidateQuery,
    loomBeamHeight: CAPTURE_POLICY.loomBeamHeight,
    requiredAssetIds: CAPTURE_POLICY.requiredAssetIds,
    captures
  };
  const manifestPath = path.join(STAGING_ROOT, "capture-manifest.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const reportPath = path.join(STAGING_ROOT, "evidence-report.md");
  await writeFile(
    reportPath,
    renderEvidenceReport(captures, CAPTURE_POLICY)
  );
  const manifestHash = createHash("sha256")
    .update(await readFile(manifestPath))
    .digest("hex");
  const reportHash = createHash("sha256")
    .update(await readFile(reportPath))
    .digest("hex");
  const hashes = [
    ...captures.map(({ sha256, file }) => `${sha256}  ${file}`),
    `${manifestHash}  capture-manifest.json`,
    `${reportHash}  evidence-report.md`
  ].sort();
  await writeFile(
    path.join(STAGING_ROOT, "hashes.sha256"),
    `${hashes.join("\n")}\n`
  );
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await rename(STAGING_ROOT, OUTPUT_ROOT);
  console.log(
    JSON.stringify(
      {
        roundId: ROUND_ID,
        output: OUTPUT_ROOT,
        captures: captures.length,
        candidateVariant: CAPTURE_POLICY.variant,
        u4Decision: "not-evaluated",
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

function renderEvidenceReport(
  captures: readonly CaptureRecord[],
  policy: ReturnType<typeof createUiShellCapturePolicy>
): string {
  const rows = captures.map(
    (capture) =>
      `| ${capture.id} | ${capture.atlasState} | ${capture.loomBeamHeight}px | ${capture.file} |`
  );
  const interactionRows = captures
    .filter((capture) => capture.interactionMetrics)
    .map((capture) => {
      const metrics = capture.interactionMetrics!;
      const catalog = metrics.catalog
        ? `dock gap ${metrics.catalog.safeGap}px; last item inside=${metrics.catalog.lastItemInsideScrollport}`
        : "—";
      const settings = metrics.settings
        ? `${metrics.settings.measuredTargetCount} targets; min ${metrics.settings.minimumTargetWidth}×${metrics.settings.minimumTargetHeight}px`
        : "—";
      return `| ${capture.id} | ${metrics.activeElement.tagName}#${metrics.activeElement.id} | ${metrics.outline.style} ${metrics.outline.width}px | ${catalog} | ${settings} |`;
    });
  return `# Fullscreen UI shell runtime candidate evidence

> Status: evidence capture only. U4 retention is not evaluated; runtime approval remains false; AAA certification remains false.

## Automated coverage

- Production build, deterministic Chinese locale, dark scheme, reduced motion.
- Explicit candidate variant: \`${policy.variant}\`.
- 1440×900 and 1920×1080 pause, catalog, and settings compositions.
- 1920×1080 physical output at a 960×540 / DPR2 200%-equivalent workspace.
- 200%-equivalent catalog end focus, workbench focus, catalog/tool-dock geometry, and current settings target rectangles are fail-closed evidence rather than inferred from standard screenshots.
- High-contrast CSS fallback with no visible atlas surfaces.
- Exact ${policy.loomBeamHeight}px candidate loom beam, required runtime surface IDs (${policy.requiredAssetIds.join(", ")}), atlas load, and zero page/console errors are fail-closed assertions.
- Companion E2E injects a real atlas request failure and verifies CSS fallback, recovery copy, and continued controls; it is intentionally not an extra screenshot.

| Capture | Atlas state | Loom beam | File |
| --- | --- | ---: | --- |
${rows.join("\n")}

## Interaction evidence

| Capture | Active element | Visible outline | Catalog safety | Settings targets |
| --- | --- | --- | --- | --- |
${interactionRows.join("\n")}

## Decision boundary

These files are inputs to U4 review only. They do not establish blind-test preference, performance budgets, long-session comfort, runtime retention, release approval, or AAA quality.
`;
}
