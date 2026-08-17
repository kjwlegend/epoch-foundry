import { execFile } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import {
  chromium,
  type Browser
} from "@playwright/test";
import type { AssetAuditRecord } from "./full-asset-audit-schema";

const execFileAsync = promisify(execFile);
const THUMBNAIL_WIDTH = 180;
const THUMBNAIL_HEIGHT = 112;
const PANEL_WIDTH = THUMBNAIL_WIDTH / 2;
const PANEL_HEIGHT = THUMBNAIL_HEIGHT;
const AUDIT_DARK_COLOR = "#18272d";
const AUDIT_LIGHT_COLOR = "#f5f1e6";
const CHECKER_SIZE = 10;
const CHECKER_DRAW = checkerDraw();

export interface AssetAuditRenderFailure {
  readonly relativePath: string;
  readonly message: string;
}

export async function renderFullAssetAuditThumbnails(options: {
  readonly repositoryRoot: string;
  readonly thumbnailRoot: string;
  readonly records: readonly AssetAuditRecord[];
}): Promise<readonly AssetAuditRenderFailure[]> {
  await execFileAsync("magick", ["-version"]);
  await mkdir(options.thumbnailRoot, { recursive: true });
  const workingRoot = await mkdtemp(
    path.join(options.thumbnailRoot, ".working-")
  );
  const uniqueRecords = [
    ...new Map(options.records.map((record) => [record.sha256, record])).values()
  ];
  const failures: AssetAuditRenderFailure[] = [];
  const concurrency = thumbnailConcurrency();
  const browser = uniqueRecords.some((record) => record.extension === ".svg")
    ? await chromium.launch()
    : null;
  let cursor = 0;
  try {
    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        while (cursor < uniqueRecords.length) {
          const index = cursor;
          cursor += 1;
          const record = uniqueRecords[index];
          if (!record) continue;
          const output = thumbnailPath(options.thumbnailRoot, record.sha256);
          try {
            await renderAuditThumbnail({
              absoluteSource: path.join(
                options.repositoryRoot,
                record.relativePath
              ),
              output,
              record,
              workingRoot,
              browser
            });
          } catch (error) {
            failures.push({
              relativePath: record.relativePath,
              message: error instanceof Error ? error.message : String(error)
            });
            await renderFailurePlaceholder(output);
          }
        }
      })
    );
  } finally {
    await browser?.close();
    await rm(workingRoot, { recursive: true, force: true });
  }
  return failures.sort((first, second) =>
    first.relativePath.localeCompare(second.relativePath)
  );
}

export function replaceSvgCurrentColor(
  source: string,
  color: string
): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new Error(`Invalid audit SVG color: ${color}`);
  }
  return source.replace(/currentColor/gi, color);
}

async function renderAuditThumbnail(options: {
  readonly absoluteSource: string;
  readonly output: string;
  readonly record: AssetAuditRecord;
  readonly workingRoot: string;
  readonly browser: Browser | null;
}): Promise<void> {
  const stem = path.join(options.workingRoot, options.record.sha256);
  const leftPanel = `${stem}.left.png`;
  const rightPanel = `${stem}.right.png`;
  const temporaryFiles = [leftPanel, rightPanel];
  try {
    if (options.record.thumbnailTreatment === "current-color-dual-contrast") {
      const source = await readFile(options.absoluteSource, "utf8");
      if (!options.browser) throw new Error("SVG audit renderer is unavailable");
      await Promise.all([
        renderSvgForeground(
          options.browser,
          replaceSvgCurrentColor(source, AUDIT_DARK_COLOR),
          leftPanel
        ),
        renderSvgForeground(
          options.browser,
          replaceSvgCurrentColor(source, AUDIT_LIGHT_COLOR),
          rightPanel
        )
      ]);
    } else if (options.record.extension === ".svg") {
      if (!options.browser) throw new Error("SVG audit renderer is unavailable");
      await renderSvgForeground(
        options.browser,
        await readFile(options.absoluteSource, "utf8"),
        leftPanel
      );
      await writeFile(rightPanel, await readFile(leftPanel));
    } else {
      await renderRasterForeground(`${options.absoluteSource}[0]`, leftPanel);
      await writeFile(rightPanel, await readFile(leftPanel));
    }
    await Promise.all([
      assertForegroundVisible(leftPanel),
      assertForegroundVisible(rightPanel)
    ]);
    await composeDualBackgroundThumbnail(
      leftPanel,
      rightPanel,
      options.output
    );
  } finally {
    await Promise.all(
      temporaryFiles.map((file) => rm(file, { force: true }))
    );
  }
}

async function renderRasterForeground(
  input: string,
  output: string
): Promise<void> {
  await execFileAsync(
    "magick",
    [
      "-background", "none",
      input,
      "-auto-orient",
      "-thumbnail", "78x96>",
      "-gravity", "center",
      "-extent", `${PANEL_WIDTH}x${PANEL_HEIGHT}`,
      "-strip",
      output
    ],
    { maxBuffer: 4 * 1024 * 1024 }
  );
}

async function renderSvgForeground(
  browser: Browser,
  source: string,
  output: string
): Promise<void> {
  const page = await browser.newPage({
    viewport: { width: PANEL_WIDTH, height: PANEL_HEIGHT },
    deviceScaleFactor: 1
  });
  try {
    const sourceUrl = `data:image/svg+xml;base64,${Buffer.from(source).toString("base64")}`;
    await page.setContent(`<!doctype html><html><head><style>
      html,body{margin:0;width:${PANEL_WIDTH}px;height:${PANEL_HEIGHT}px;overflow:hidden;background:transparent}
      body{display:grid;place-items:center}
      img{display:block;width:78px;height:96px;object-fit:contain}
    </style></head><body><img alt="" src="${sourceUrl}"></body></html>`);
    await page.waitForFunction(() => {
      const image = document.querySelector("img");
      return Boolean(image?.complete && image.naturalWidth > 0);
    });
    await page.screenshot({
      path: output,
      omitBackground: true,
      animations: "disabled"
    });
  } finally {
    await page.close();
  }
}

async function assertForegroundVisible(file: string): Promise<void> {
  const { stdout } = await execFileAsync(
    "magick",
    [file, "-alpha", "extract", "-format", "%[fx:mean]", "info:"],
    { maxBuffer: 1024 * 1024 }
  );
  const alphaMean = Number(stdout.trim());
  if (!Number.isFinite(alphaMean) || alphaMean <= 0.000001) {
    throw new Error("Rendered foreground is fully transparent");
  }
}

async function composeDualBackgroundThumbnail(
  leftPanel: string,
  rightPanel: string,
  output: string
): Promise<void> {
  await execFileAsync(
    "magick",
    [
      "(",
      "-size", `${PANEL_WIDTH}x${PANEL_HEIGHT}`,
      "xc:#f1eee5",
      "-fill", "#d2cec3",
      "-draw", CHECKER_DRAW,
      leftPanel,
      "-compose", "over",
      "-composite",
      ")",
      "(",
      "-size", `${PANEL_WIDTH}x${PANEL_HEIGHT}`,
      "xc:#1e282d",
      "-fill", "#46545a",
      "-draw", CHECKER_DRAW,
      rightPanel,
      "-compose", "over",
      "-composite",
      ")",
      "+append",
      "-strip",
      output
    ],
    { maxBuffer: 4 * 1024 * 1024 }
  );
}

async function renderFailurePlaceholder(output: string): Promise<void> {
  await execFileAsync("magick", [
    "-size", `${THUMBNAIL_WIDTH}x${THUMBNAIL_HEIGHT}`,
    "xc:#5b2028",
    output
  ]);
}

function checkerDraw(): string {
  const rectangles: string[] = [];
  for (let y = 0; y < PANEL_HEIGHT; y += CHECKER_SIZE) {
    for (let x = 0; x < PANEL_WIDTH; x += CHECKER_SIZE) {
      if ((x / CHECKER_SIZE + y / CHECKER_SIZE) % 2 !== 0) continue;
      rectangles.push(
        `rectangle ${x},${y} ${Math.min(x + CHECKER_SIZE - 1, PANEL_WIDTH - 1)},${Math.min(y + CHECKER_SIZE - 1, PANEL_HEIGHT - 1)}`
      );
    }
  }
  return rectangles.join(" ");
}

function thumbnailConcurrency(): number {
  const parsed = Number.parseInt(
    process.env.FLUXLOOM_AUDIT_THUMBNAIL_CONCURRENCY ?? "2",
    10
  );
  return Number.isFinite(parsed) ? Math.max(1, Math.min(parsed, 4)) : 2;
}

function thumbnailPath(root: string, hash: string): string {
  return path.join(root, `${hash}.png`);
}
