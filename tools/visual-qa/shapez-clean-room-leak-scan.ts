import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { PUBLIC_LEAK_MARKERS } from "./shapez-clean-room-blind-contract";

export interface PublicLeakReport {
  readonly passed: boolean;
  readonly scannedFileCount: number;
  readonly findings: readonly {
    readonly file: string;
    readonly marker: string;
  }[];
}

export async function scanAnonymousLeaks(
  anonymousRoot: string,
  dynamicMarkers: readonly string[]
): Promise<PublicLeakReport> {
  const files = await recursiveFiles(anonymousRoot);
  const markers = [...PUBLIC_LEAK_MARKERS, ...dynamicMarkers]
    .map((marker) => marker.trim().toLowerCase())
    .filter((marker) => marker.length >= 4);
  const findings: Array<{ file: string; marker: string }> = [];
  for (const filename of files) {
    const relative = path.relative(anonymousRoot, filename).split(path.sep).join("/");
    const bytes = await readFile(filename);
    const haystacks = [relative.toLowerCase(), bytes.toString("latin1").toLowerCase()];
    for (const marker of markers) {
      if (haystacks.some((value) => value.includes(marker))) {
        findings.push({ file: relative, marker });
      }
    }
  }
  return {
    passed: findings.length === 0,
    scannedFileCount: files.length,
    findings
  };
}

async function recursiveFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const filename = path.join(root, entry.name);
      return entry.isDirectory() ? recursiveFiles(filename) : [filename];
    })
  );
  return nested.flat().sort();
}
