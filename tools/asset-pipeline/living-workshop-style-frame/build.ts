import { chromium } from "@playwright/test";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { renderStyleFrameSvg } from "./render-style-frame";
import { renderStyleFrameContactSheetSvg } from "./render-style-frame-contact-sheet";
import {
  buildHashLedger,
  buildStyleFrameManifest,
  sha256,
  type StyleFrameExport
} from "./style-frame-manifest";
import { renderSvgToPng } from "./style-frame-raster";
import {
  CONTACT_SHEET_HEIGHT,
  CONTACT_SHEET_WIDTH,
  PRODUCTION_BOUNDARY,
  STYLE_FRAME_HEIGHT,
  STYLE_FRAME_WIDTH
} from "./style-frame-spec";
import {
  validateContactSheetSvg,
  validateRasterDimensions,
  validateStyleFrameSvg
} from "./style-frame-validation";

export const DEFAULT_STYLE_FRAME_OUTPUT = path.resolve(
  "artifacts/visual-qa/r-living-workshop-style-frame-20260803"
);

const FILES = {
  frameSvg: "living-material-workshop-style-frame-r1.svg",
  framePng: "living-material-workshop-style-frame-r1.png",
  contactSvg: "living-material-workshop-contact-sheet-r1.svg",
  contactPng: "living-material-workshop-contact-sheet-r1.png",
  manifest: "manifest.json",
  report: "QA-REPORT.md",
  hashes: "hashes.json"
} as const;

export type StyleFrameBuildResult = {
  readonly outputRoot: string;
  readonly chromiumVersion: string;
  readonly files: readonly string[];
  readonly styleFramePngSha256: string;
  readonly contactSheetPngSha256: string;
  readonly runtimeApproved: false;
};

export async function buildLivingWorkshopStyleFrame(input: {
  readonly outputRoot?: string;
} = {}): Promise<StyleFrameBuildResult> {
  const outputRoot = path.resolve(input.outputRoot ?? DEFAULT_STYLE_FRAME_OUTPUT);
  const stagingRoot = `${outputRoot}.staging`;
  const previousRoot = `${outputRoot}.previous`;
  await rm(stagingRoot, { recursive: true, force: true });
  await mkdir(stagingRoot, { recursive: true });

  try {
    const frameSvgText = renderStyleFrameSvg();
    const contactSvgText = renderStyleFrameContactSheetSvg();
    validateStyleFrameSvg(frameSvgText);
    validateContactSheetSvg(contactSvgText);

    const browser = await chromium.launch({ headless: true });
    let chromiumVersion = "";
    let framePng: Buffer;
    let contactPng: Buffer;
    try {
      chromiumVersion = browser.version();
      [framePng, contactPng] = await Promise.all([
        renderSvgToPng(browser, frameSvgText, STYLE_FRAME_WIDTH, STYLE_FRAME_HEIGHT),
        renderSvgToPng(
          browser,
          contactSvgText,
          CONTACT_SHEET_WIDTH,
          CONTACT_SHEET_HEIGHT
        )
      ]);
    } finally {
      await browser.close();
    }
    validateRasterDimensions(framePng, contactPng);

    const exports: readonly StyleFrameExport[] = [
      {
        file: FILES.frameSvg,
        mimeType: "image/svg+xml",
        width: STYLE_FRAME_WIDTH,
        height: STYLE_FRAME_HEIGHT,
        bytes: Buffer.from(frameSvgText)
      },
      {
        file: FILES.framePng,
        mimeType: "image/png",
        width: STYLE_FRAME_WIDTH,
        height: STYLE_FRAME_HEIGHT,
        bytes: framePng
      },
      {
        file: FILES.contactSvg,
        mimeType: "image/svg+xml",
        width: CONTACT_SHEET_WIDTH,
        height: CONTACT_SHEET_HEIGHT,
        bytes: Buffer.from(contactSvgText)
      },
      {
        file: FILES.contactPng,
        mimeType: "image/png",
        width: CONTACT_SHEET_WIDTH,
        height: CONTACT_SHEET_HEIGHT,
        bytes: contactPng
      }
    ];
    const manifest = buildStyleFrameManifest(exports, chromiumVersion);
    const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
    const reportBytes = Buffer.from(renderQaReport(exports, chromiumVersion));
    const ledger = buildHashLedger([
      ...exports,
      { file: FILES.manifest, bytes: manifestBytes },
      { file: FILES.report, bytes: reportBytes }
    ]);
    const ledgerBytes = Buffer.from(`${JSON.stringify(ledger, null, 2)}\n`);

    for (const entry of exports) {
      await writeFile(path.join(stagingRoot, entry.file), entry.bytes);
    }
    await writeFile(path.join(stagingRoot, FILES.manifest), manifestBytes);
    await writeFile(path.join(stagingRoot, FILES.report), reportBytes);
    await writeFile(path.join(stagingRoot, FILES.hashes), ledgerBytes);
    await publishDirectory({ stagingRoot, outputRoot, previousRoot });

    return {
      outputRoot,
      chromiumVersion,
      files: [...exports.map((entry) => entry.file), FILES.manifest, FILES.report, FILES.hashes],
      styleFramePngSha256: sha256(framePng),
      contactSheetPngSha256: sha256(contactPng),
      runtimeApproved: false
    };
  } catch (error) {
    await rm(stagingRoot, { recursive: true, force: true });
    throw error;
  }
}

function renderQaReport(
  exports: readonly StyleFrameExport[],
  chromiumVersion: string
): string {
  const lines = exports.map(
    (entry) =>
      `| \`${entry.file}\` | ${entry.width} x ${entry.height} | ${entry.bytes.byteLength} | \`${sha256(entry.bytes)}\` |`
  );
  return `# Living Material Workshop Style Frame R1\n\n` +
    `This is deterministic, non-runtime visual evidence. It is not motion proof or production approval.\n\n` +
    `- Renderer: Chromium ${chromiumVersion}, DPR 1, sRGB opaque output\n` +
    `- Inputs: repository-owned vector code only; no external or upstream pixels\n` +
    `- Candidate boundary: \`runtimeApproved=${PRODUCTION_BOUNDARY.runtimeApproved}\`, \`productionApproved=${PRODUCTION_BOUNDARY.productionApproved}\`, \`aaaCertified=${PRODUCTION_BOUNDARY.aaaCertified}\`\n` +
    `- Coverage: repeatable terrain beds and two blend boundaries; timber/iron deposits; environment props; two extractors; processor; delivery core; continuous straights/turns; two item silhouettes; active/blocked/selected/placement states; minimal verb HUD\n\n` +
    `| Export | Dimensions | Bytes | SHA-256 |\n| --- | ---: | ---: | --- |\n${lines.join("\n")}\n\n` +
    `## Open gates\n\n` +
    `- Runtime atlas, anchors, full machine states, motion interpolation, audio, performance and accessibility variants are not implemented.\n` +
    `- The still frame cannot prove route phase, carried-item travel, pause freeze, or corner handoff.\n` +
    `- User review, independent source-blind evaluation and shapez.io clean-room comparison remain required before Runtime work.\n`;
}

async function publishDirectory(input: {
  readonly stagingRoot: string;
  readonly outputRoot: string;
  readonly previousRoot: string;
}): Promise<void> {
  await rm(input.previousRoot, { recursive: true, force: true });
  const hadOutput = await pathExists(input.outputRoot);
  if (hadOutput) await rename(input.outputRoot, input.previousRoot);
  try {
    await rename(input.stagingRoot, input.outputRoot);
    await rm(input.previousRoot, { recursive: true, force: true });
  } catch (error) {
    if (hadOutput && !(await pathExists(input.outputRoot))) {
      await rename(input.previousRoot, input.outputRoot);
    }
    throw error;
  }
}

async function pathExists(candidate: string): Promise<boolean> {
  try {
    await stat(candidate);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  const result = await buildLivingWorkshopStyleFrame();
  console.log(JSON.stringify(result, null, 2));
}
