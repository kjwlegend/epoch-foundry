import { createHash } from "node:crypto";
import {
  readFile,
  readdir,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import type { Page } from "@playwright/test";

export interface UiShellQaVisualCard {
  readonly title: string;
  readonly detail: string;
  readonly dataUrl: string;
}

export async function writeUiShellQaContactSheet(
  page: Page,
  title: string,
  cards: readonly UiShellQaVisualCard[],
  outputFile: string
): Promise<void> {
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;padding:28px;background:#09110d;color:#f2eee3;font:14px system-ui}
    h1{margin:0 0 22px;color:#e1b95a;font-size:22px;letter-spacing:.05em}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    article{min-width:0;padding:12px;border:1px solid #53675c;background:#101814}.preview{display:grid;min-height:230px;place-items:center;overflow:hidden;background:#07100b}
    img{display:block;max-width:100%;max-height:320px;object-fit:contain;image-rendering:auto}h2{margin:10px 0 3px;font-size:12px}p{margin:0;color:#a8b5ad;font:11px ui-monospace}
  </style><h1></h1><main class="grid"></main>`);
  await page.evaluate(({ heading, entries }) => {
    const titleElement = document.querySelector("h1");
    const grid = document.querySelector("main");
    if (!titleElement || !grid) throw new Error("Contact sheet shell missing");
    titleElement.textContent = heading;
    for (const entry of entries) {
      const card = document.createElement("article");
      const preview = document.createElement("div");
      preview.className = "preview";
      const image = new Image();
      image.src = entry.dataUrl;
      preview.append(image);
      const label = document.createElement("h2");
      label.textContent = entry.title;
      const detail = document.createElement("p");
      detail.textContent = entry.detail;
      card.append(preview, label, detail);
      grid.append(card);
    }
    return Promise.all(
      Array.from(document.images).map(
        (image) => image.decode().catch(() => undefined)
      )
    );
  }, { heading: title, entries: cards });
  await page.screenshot({ path: outputFile, fullPage: true });
}

export async function writeUiShellQaDraftDecision(
  outputRoot: string,
  metrics: {
    readonly sourceParity: readonly { readonly mismatchPixels: number }[];
    readonly renderMetrics: readonly Record<string, unknown>[];
  }
): Promise<void> {
  const sourceParityPassed = metrics.sourceParity.every(
    ({ mismatchPixels }) => mismatchPixels === 0
  );
  const draft = {
    roundId: "r-ui-shell-atlas-u3-20260802",
    overallGate: "awaiting-independent-visual-review",
    automatedGate: sourceParityPassed ? "pass" : "fail",
    runtimeApproved: false,
    note: "Generated evidence is not a visual approval. An independent reviewer must inspect every contact sheet."
  };
  await writeFile(
    path.join(outputRoot, "decisions.json"),
    `${JSON.stringify(draft, null, 2)}\n`
  );
  await writeFile(
    path.join(outputRoot, "qa-report.md"),
    `# Full-screen UI shell atlas U3 — static QA\n\n` +
      `**Decision:** Awaiting independent visual review.\n\n` +
      `The reproducible atlas-derived contact sheets and machine metrics are complete. ` +
      `This draft does not set \`runtimeApproved\` and does not certify AAA quality.\n`
  );
}

export async function writeUiShellQaHashLedger(
  root: string
): Promise<void> {
  const files = await collectFiles(root);
  const lines = [];
  for (const file of files.filter((candidate) => !candidate.endsWith("hashes.sha256"))) {
    lines.push(`${sha256(await readFile(file))}  ${path.relative(root, file)}`);
  }
  await writeFile(path.join(root, "hashes.sha256"), `${lines.sort().join("\n")}\n`);
}

async function collectFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const absolute = path.join(root, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(absolute));
    else files.push(absolute);
  }
  return files;
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
