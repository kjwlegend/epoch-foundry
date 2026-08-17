import type {
  CandidateManifest,
  CandidateManifestAsset,
  CandidateManifestFrame,
  ProvenanceChecks
} from "./machine-candidate-release-model";
import type { MachineExportAssetSpec } from "./machine-candidate-types";

export function parseCandidateManifest(
  bytes: Buffer
): CandidateManifest {
  const value = JSON.parse(bytes.toString("utf8")) as unknown;
  if (!value || typeof value !== "object") {
    throw new Error("Candidate manifest must be an object");
  }
  return value as CandidateManifest;
}

export function verifyCandidateAssetMetadata(
  spec: MachineExportAssetSpec,
  manifest: CandidateManifestAsset,
  frame: CandidateManifestFrame
): void {
  const logicalSize = positivePair(
    manifest.logicalSize,
    `${spec.id} logical size`
  );
  const outputPixels = positivePair(
    manifest.outputPixels,
    `${spec.id} output pixels`,
    true
  );
  const anchor = finitePair(
    manifest.anchor,
    `${spec.id} anchor`
  );
  if (
    !samePair(logicalSize, spec.logicalSize) ||
    !samePair(outputPixels, spec.outputPixels) ||
    !samePair(anchor, spec.anchor)
  ) {
    throw new Error(`${spec.id} metadata differs from export spec`);
  }
  if (
    anchor.some((value) => value < 0 || value > 1) ||
    frame.width !== outputPixels[0] ||
    frame.height !== outputPixels[1]
  ) {
    throw new Error(
      `${spec.id} frame dimensions or anchor are invalid`
    );
  }
}

export function verifyCandidateFrameGeometry(
  frames: readonly CandidateManifestFrame[],
  atlasSize: readonly [number, number],
  padding: number
): void {
  for (const frame of frames) {
    if (
      !Number.isInteger(frame.x) ||
      !Number.isInteger(frame.y) ||
      !Number.isInteger(frame.width) ||
      !Number.isInteger(frame.height) ||
      frame.x < padding ||
      frame.y < padding ||
      frame.width < 1 ||
      frame.height < 1 ||
      frame.x + frame.width > atlasSize[0] - padding ||
      frame.y + frame.height > atlasSize[1] - padding
    ) {
      throw new Error(`Atlas frame ${frame.id} is out of bounds`);
    }
  }
  for (let index = 0; index < frames.length; index += 1) {
    const first = requireValue(
      frames[index],
      "Missing atlas frame"
    );
    for (
      let other = index + 1;
      other < frames.length;
      other += 1
    ) {
      const second = requireValue(
        frames[other],
        "Missing atlas frame"
      );
      const separated =
        first.x + first.width + padding <= second.x ||
        second.x + second.width + padding <= first.x ||
        first.y + first.height + padding <= second.y ||
        second.y + second.height + padding <= first.y;
      if (!separated) {
        throw new Error(
          `Atlas frames ${first.id} and ${second.id} overlap or lack ${padding}px separation`
        );
      }
    }
  }
}

export function verifyCandidateProvenance(
  markdown: string,
  sourceHash: string
): ProvenanceChecks {
  const fields = parseMarkdownFields(markdown);
  const generatedTool = nonempty(fields.get("tool path"));
  const authoringRole = fields.get("authoring role") ?? "";
  const externalAssets =
    fields.get("external game assets used") ?? "";
  const originalBoundary =
    /original/i.test(authoringRole) &&
    /^(none|无)[.\s]*$/i.test(externalAssets);
  const recordedHash = fields.get("source sha-256") ?? "";
  const sourceHashMatches = recordedHash.includes(sourceHash);
  const permittedUse = nonempty(fields.get("permitted use"));
  const modificationNotes = nonempty(fields.get("modification"));
  if (
    !generatedTool ||
    !originalBoundary ||
    !sourceHashMatches ||
    !permittedUse ||
    !modificationNotes
  ) {
    throw new Error(
      "Provenance record is missing tool, originality, source hash, permitted use, or modification notes"
    );
  }
  return {
    generatedTool: true,
    originalBoundary: true,
    sourceHash: true,
    permittedUse: true,
    modificationNotes: true
  };
}

export function positivePair(
  value: readonly number[],
  label: string,
  requireIntegers = false
): readonly [number, number] {
  const pair = finitePair(value, label);
  if (
    pair[0] <= 0 ||
    pair[1] <= 0 ||
    (requireIntegers &&
      (!Number.isInteger(pair[0]) ||
        !Number.isInteger(pair[1])))
  ) {
    throw new Error(`${label} must be a positive pair`);
  }
  return pair;
}

export function candidateUniqueIds(
  ids: readonly string[],
  label: string
): readonly string[] {
  if (
    ids.length === 0 ||
    ids.some((id) => id.length === 0) ||
    new Set(ids).size !== ids.length
  ) {
    throw new Error(`${label} IDs must be non-empty and unique`);
  }
  return [...ids].sort();
}

export function assertCandidateIds(
  expected: readonly string[],
  actual: readonly string[],
  label: string
): void {
  if (
    expected.length !== actual.length ||
    expected.some((id, index) => id !== actual[index])
  ) {
    throw new Error(
      `${label} IDs differ from export specification`
    );
  }
}

export function requireValue<T>(
  value: T | undefined,
  message: string
): T {
  if (value === undefined) throw new Error(message);
  return value;
}

function finitePair(
  value: readonly number[],
  label: string
): readonly [number, number] {
  const first = value[0];
  const second = value[1];
  if (
    value.length !== 2 ||
    first === undefined ||
    second === undefined ||
    !Number.isFinite(first) ||
    !Number.isFinite(second)
  ) {
    throw new Error(`${label} must be a finite pair`);
  }
  return [first, second];
}

function samePair(
  first: readonly number[],
  second: readonly number[]
): boolean {
  return first[0] === second[0] && first[1] === second[1];
}

function parseMarkdownFields(markdown: string): Map<string, string> {
  const fields = new Map<string, string>();
  let activeKey: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const match = /^-\s+([^:]+):\s*(.*)$/.exec(line);
    if (match) {
      const key = requireValue(
        match[1],
        "Missing provenance key"
      )
        .trim()
        .toLowerCase();
      fields.set(key, requireValue(match[2], "").trim());
      activeKey = key;
    } else if (activeKey && /^\s{2,}\S/.test(line)) {
      fields.set(
        activeKey,
        `${fields.get(activeKey) ?? ""} ${line.trim()}`.trim()
      );
    } else if (line.trim() !== "") {
      activeKey = null;
    }
  }
  return fields;
}

function nonempty(value: string | undefined): boolean {
  return Boolean(value?.trim());
}
