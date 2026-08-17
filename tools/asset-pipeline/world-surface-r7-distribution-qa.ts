import { createHash } from "node:crypto";
import { caseIdAtCell } from "./world-surface-r7-corner-model";
import type { R7Window } from "./world-surface-r7-mosaic";
import { r7Round6 } from "./world-surface-r7-qa-statistics";

export function measureR7CaseFrequency(windows: readonly R7Window[]) {
  return windows.map((window) => {
    const counts = Array.from({ length: 16 }, () => 0);
    const cases = new Uint8Array(window.widthCells * window.heightCells);
    for (let y = 0; y < window.heightCells; y += 1) {
      for (let x = 0; x < window.widthCells; x += 1) {
        const caseId = caseIdAtCell(
          window.seed,
          window.originCellX + x,
          window.originCellY + y
        );
        counts[caseId] = (counts[caseId] ?? 0) + 1;
        cases[y * window.widthCells + x] = caseId;
      }
    }
    const shares = counts.map((count) => count / cases.length);
    return {
      ...window,
      counts,
      shares: shares.map(r7Round6),
      distinctCases: counts.filter((count) => count > 0).length,
      minimumShare: r7Round6(Math.min(...shares)),
      maximumShare: r7Round6(Math.max(...shares)),
      equalityAtCellLag: {
        x1: r7Round6(caseEquality(cases, window.widthCells, window.heightCells, 1, 0)),
        y1: r7Round6(caseEquality(cases, window.widthCells, window.heightCells, 0, 1)),
        x2: r7Round6(caseEquality(cases, window.widthCells, window.heightCells, 2, 0)),
        y2: r7Round6(caseEquality(cases, window.widthCells, window.heightCells, 0, 2)),
        x4: r7Round6(caseEquality(cases, window.widthCells, window.heightCells, 4, 0)),
        y4: r7Round6(caseEquality(cases, window.widthCells, window.heightCells, 0, 4))
      },
      caseMapSha256: createHash("sha256").update(cases).digest("hex")
    };
  });
}

function caseEquality(
  cases: Uint8Array,
  width: number,
  height: number,
  dx: number,
  dy: number
): number {
  let equal = 0;
  let samples = 0;
  for (let y = 0; y < height - dy; y += 1) {
    for (let x = 0; x < width - dx; x += 1) {
      if (cases[y * width + x] === cases[(y + dy) * width + x + dx]) equal += 1;
      samples += 1;
    }
  }
  return equal / samples;
}
