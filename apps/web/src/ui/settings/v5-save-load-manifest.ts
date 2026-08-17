const MANIFEST_URL = "/assets/manifests/v5-save-load-ui-v1.json";
const MANIFEST_SHA256 =
  "695134a4a216be05bc7ebc604289444f1e14174a4b365b5e8829fbf6de795098";
const FRAME_DATA_SHA256 =
  "bd51de3a54908a44c0422259a37765e165ac1bc0fb82774b87585436e51de1ea";

const REQUIRED_FRAME_IDS = [
  "ui.save-load.frame.dialog",
  "ui.save-load.frame.primary-button",
  "ui.save-load.ornament.header-divider"
] as const;

type RequiredFrameId = (typeof REQUIRED_FRAME_IDS)[number];

export interface SaveLoadUiAssets {
  readonly density: 1 | 2;
  readonly dialogFrameUrl: string;
  readonly primaryButtonFrameUrl: string;
  readonly headerOrnamentUrl: string;
}

interface FrameDensityRecord {
  readonly path: string;
  readonly sha256: string;
}

interface FrameRecord {
  readonly id: RequiredFrameId;
  readonly densities: Readonly<Record<"1x" | "2x", FrameDensityRecord>>;
}

let assetPromise: Promise<SaveLoadUiAssets | null> | null = null;

export function loadSaveLoadUiAssets(): Promise<SaveLoadUiAssets | null> {
  assetPromise ??= loadAssets().catch(() => null);
  return assetPromise;
}

async function loadAssets(): Promise<SaveLoadUiAssets> {
  const manifestBytes = await fetchBytes(MANIFEST_URL);
  await assertHash(manifestBytes, MANIFEST_SHA256, "save-load manifest");
  const manifest = parseObject(manifestBytes, "save-load manifest");
  if (
    manifest.familyId !== "v5-save-load-ui-v1" ||
    manifest.ag05Consumable !== true ||
    manifest.runtimeConsumerMustUseManifest !== true
  ) {
    throw new Error("save-load manifest is not consumable");
  }
  const frameReference = parseObjectValue(
    manifest.frameData,
    "save-load frame-data reference"
  );
  if (
    typeof frameReference.path !== "string" ||
    frameReference.sha256 !== FRAME_DATA_SHA256
  ) {
    throw new Error("save-load frame-data reference is invalid");
  }
  const frameDataUrl = toPublicUrl(frameReference.path);
  const frameBytes = await fetchBytes(frameDataUrl);
  await assertHash(frameBytes, FRAME_DATA_SHA256, "save-load frame data");
  const frameData = parseObject(frameBytes, "save-load frame data");
  if (
    frameData.familyId !== "v5-save-load-ui-v1" ||
    !Array.isArray(frameData.localFrames)
  ) {
    throw new Error("save-load frame data is invalid");
  }
  const frames = new Map<RequiredFrameId, FrameRecord>();
  for (const value of frameData.localFrames) {
    const frame = parseFrame(value);
    if (REQUIRED_FRAME_IDS.includes(frame.id)) frames.set(frame.id, frame);
  }
  if (frames.size !== REQUIRED_FRAME_IDS.length) {
    throw new Error("save-load frame data is incomplete");
  }
  const density: 1 | 2 = window.devicePixelRatio >= 1.5 ? 2 : 1;
  const densityKey = `${density}x` as const;
  const urls = await Promise.all(
    REQUIRED_FRAME_IDS.map(async (id) => {
      const source = frames.get(id)?.densities[densityKey];
      if (!source) throw new Error(`save-load frame ${id} is missing`);
      const bytes = await fetchBytes(toPublicUrl(source.path));
      await assertHash(bytes, source.sha256, id);
      return URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
    })
  );
  return {
    density,
    dialogFrameUrl: urls[0]!,
    primaryButtonFrameUrl: urls[1]!,
    headerOrnamentUrl: urls[2]!
  };
}

function parseFrame(value: unknown): FrameRecord {
  const frame = parseObjectValue(value, "save-load frame");
  if (
    typeof frame.id !== "string" ||
    !REQUIRED_FRAME_IDS.includes(frame.id as RequiredFrameId)
  ) {
    throw new Error("save-load frame id is invalid");
  }
  const densities = parseObjectValue(frame.densities, `${frame.id} densities`);
  return {
    id: frame.id as RequiredFrameId,
    densities: {
      "1x": parseDensity(densities["1x"], frame.id, "1x"),
      "2x": parseDensity(densities["2x"], frame.id, "2x")
    }
  };
}

function parseDensity(
  value: unknown,
  frameId: string,
  density: string
): FrameDensityRecord {
  const record = parseObjectValue(value, `${frameId} ${density}`);
  if (
    typeof record.path !== "string" ||
    typeof record.sha256 !== "string" ||
    !/^[a-f0-9]{64}$/i.test(record.sha256)
  ) {
    throw new Error(`${frameId} ${density} is invalid`);
  }
  return { path: record.path, sha256: record.sha256.toLowerCase() };
}

async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`failed to load ${url}`);
  return response.arrayBuffer();
}

async function assertHash(
  bytes: ArrayBuffer,
  expected: string,
  label: string
): Promise<void> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const actual = Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, "0")
  ).join("");
  if (actual !== expected) throw new Error(`${label} hash mismatch`);
}

function parseObject(bytes: ArrayBuffer, label: string): Record<string, unknown> {
  try {
    return parseObjectValue(
      JSON.parse(new TextDecoder().decode(bytes)),
      label
    );
  } catch (error) {
    throw new Error(`${label} is not valid JSON`, { cause: error });
  }
}

function parseObjectValue(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function toPublicUrl(path: string): string {
  const normalized = path.replace(/^\/+/, "");
  if (
    !normalized.startsWith(
      "assets/generated/atlases/atlas.ui.v5-save-load-ui-v1/"
    ) ||
    normalized.includes("..")
  ) {
    throw new Error("save-load asset path escapes its generated family");
  }
  return `/${normalized}`;
}
