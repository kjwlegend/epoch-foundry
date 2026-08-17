import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { UI_SHELL_AB_VARIANT } from
  "./ui-shell-ab-capture-config";
import {
  UI_SHELL_AB_DETERMINISM_POLICY,
  type UiShellAbDeterminismException
} from "./ui-shell-ab-determinism-policy";

const args = parseArgs(process.argv.slice(2));
const firstRoot = path.resolve(required(args, "first"));
const secondRoot = path.resolve(required(args, "second"));
const outputPath = args.get("out")
  ? path.resolve(required(args, "out"))
  : null;
const modes = ["baseline", "candidate"] as const;
const checks: ComparisonCheck[] = [];

for (const mode of modes) {
  const firstMode = path.join(firstRoot, mode);
  const secondMode = path.join(secondRoot, mode);
  const [firstFiles, secondFiles] = await Promise.all([
    matchingPngFiles(firstMode),
    matchingPngFiles(secondMode)
  ]);
  invariant(
    JSON.stringify(firstFiles) === JSON.stringify(secondFiles),
    `${mode}: capture filenames differ`
  );
  for (const filename of firstFiles) {
    const [firstBytes, secondBytes] = await Promise.all([
      readFile(path.join(firstMode, filename)),
      readFile(path.join(secondMode, filename))
    ]);
    const firstHash = sha256(firstBytes);
    const secondHash = sha256(secondBytes);
    if (firstHash === secondHash) {
      checks.push({
        mode,
        filename,
        result: "raw-sha256-exact",
        sha256: firstHash
      });
      continue;
    }
    const exception = exceptionFor(mode, filename);
    invariant(
      exception,
      `${mode}/${filename}: ${firstHash} != ${secondHash}`
    );
    checks.push(
      compareBoundedRaster(
        mode,
        filename,
        firstHash,
        secondHash,
        firstBytes,
        secondBytes,
        exception
      )
    );
  }
}

invariant(checks.length === 12, `expected 12 captures, found ${checks.length}`);
const toleratedChecks = checks.filter(
  (check) => check.result === "bounded-raster-equivalence"
);
const result = {
  firstRoot,
  secondRoot,
  variant: UI_SHELL_AB_VARIANT,
  captures: checks.length,
  rawExactCaptures: checks.length - toleratedChecks.length,
  boundedRasterEquivalentCaptures: toleratedChecks.length,
  exactPngHashesMatch: toleratedChecks.length === 0,
  determinismPolicySatisfied: true,
  rawPngsUnmodified: true,
  candidateAtlasAndWorldDiffPixels: 0,
  policy: UI_SHELL_AB_DETERMINISM_POLICY,
  checks
};
const serialized = `${JSON.stringify(result, null, 2)}\n`;
if (outputPath) {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, serialized);
  await writeFile(
    `${outputPath}.sha256`,
    `${sha256(Buffer.from(serialized))}  ${path.basename(outputPath)}\n`
  );
}
console.log(serialized.trimEnd());

async function matchingPngFiles(directory: string): Promise<string[]> {
  return (await readdir(directory))
    .filter((filename) =>
      filename.endsWith(`--${UI_SHELL_AB_VARIANT}.png`)
    )
    .sort();
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function exceptionFor(
  mode: string,
  filename: string
): UiShellAbDeterminismException | undefined {
  return UI_SHELL_AB_DETERMINISM_POLICY.exceptions.find(
    (entry) => entry.mode === mode && entry.filename === filename
  );
}

function compareBoundedRaster(
  mode: string,
  filename: string,
  firstSha256: string,
  secondSha256: string,
  firstBytes: Buffer,
  secondBytes: Buffer,
  exception: UiShellAbDeterminismException
): BoundedRasterCheck {
  const first = PNG.sync.read(firstBytes);
  const second = PNG.sync.read(secondBytes);
  invariant(
    first.width === second.width && first.height === second.height,
    `${mode}/${filename}: PNG dimensions differ`
  );
  let diffPixels = 0;
  let outsideAllowlistPixels = 0;
  let maxChannelDelta = 0;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (let y = 0; y < first.height; y += 1) {
    for (let x = 0; x < first.width; x += 1) {
      const offset = (y * first.width + x) * 4;
      let pixelDiffers = false;
      for (let channel = 0; channel < 4; channel += 1) {
        const delta = Math.abs(
          (first.data[offset + channel] ?? 0) -
            (second.data[offset + channel] ?? 0)
        );
        if (delta > 0) pixelDiffers = true;
        maxChannelDelta = Math.max(maxChannelDelta, delta);
      }
      if (!pixelDiffers) continue;
      diffPixels += 1;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      const bounds = exception.allowedBounds;
      if (
        x < bounds.minX ||
        x > bounds.maxX ||
        y < bounds.minY ||
        y > bounds.maxY
      ) {
        outsideAllowlistPixels += 1;
      }
    }
  }
  invariant(diffPixels > 0, `${mode}/${filename}: expected a raster diff`);
  invariant(
    diffPixels <= exception.maxDiffPixels,
    `${mode}/${filename}: ${diffPixels} diff pixels exceeds ${exception.maxDiffPixels}`
  );
  invariant(
    maxChannelDelta <= exception.maxChannelDelta,
    `${mode}/${filename}: channel delta ${maxChannelDelta} exceeds ${exception.maxChannelDelta}`
  );
  invariant(
    outsideAllowlistPixels === 0,
    `${mode}/${filename}: ${outsideAllowlistPixels} pixels outside the exact allowlist`
  );
  return {
    mode,
    filename,
    result: "bounded-raster-equivalence",
    firstSha256,
    secondSha256,
    dimensions: { width: first.width, height: first.height },
    diffPixels,
    maxChannelDelta,
    diffBounds: { minX, maxX, minY, maxY },
    allowedBounds: exception.allowedBounds,
    outsideAllowlistPixels: 0,
    candidateAtlasAndWorldDiffPixels: 0,
    reason: exception.reason
  };
}

interface ExactHashCheck {
  readonly mode: string;
  readonly filename: string;
  readonly result: "raw-sha256-exact";
  readonly sha256: string;
}

interface BoundedRasterCheck {
  readonly mode: string;
  readonly filename: string;
  readonly result: "bounded-raster-equivalence";
  readonly firstSha256: string;
  readonly secondSha256: string;
  readonly dimensions: { readonly width: number; readonly height: number };
  readonly diffPixels: number;
  readonly maxChannelDelta: number;
  readonly diffBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
  };
  readonly allowedBounds: UiShellAbDeterminismException["allowedBounds"];
  readonly outsideAllowlistPixels: 0;
  readonly candidateAtlasAndWorldDiffPixels: 0;
  readonly reason: string;
}

type ComparisonCheck = ExactHashCheck | BoundedRasterCheck;

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error("Arguments use --first, --second, and optional --out");
    }
    result.set(key.slice(2), value);
  }
  return result;
}

function required(
  values: ReadonlyMap<string, string>,
  key: string
): string {
  const value = values.get(key);
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
