import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  createV5RuntimeVisualPublication,
  type V5RuntimePublishedAsset
} from "../../apps/web/vite-v5-runtime-publication";

const publication = createV5RuntimeVisualPublication();
const outputRoot = resolve(process.argv[2] ?? join(publication.repoRoot, "dist"));

for (const asset of publication.assets) {
  const outputPath = join(outputRoot, asset.urlPath.slice(1));
  let outputBytes: Buffer;
  try {
    outputBytes = readFileSync(outputPath);
  } catch (error) {
    throw new Error(`published V5 runtime asset is missing: ${outputPath}`, {
      cause: error
    });
  }
  assertByteIdentical(asset, outputBytes, outputPath);
}

console.log(
  `Verified ${publication.assets.length} V5 runtime visual assets in ${outputRoot}`
);

function assertByteIdentical(
  expected: V5RuntimePublishedAsset,
  actual: Buffer,
  outputPath: string
): void {
  if (!actual.equals(expected.bytes)) {
    throw new Error(`published V5 runtime asset differs from canonical bytes: ${outputPath}`);
  }
}
