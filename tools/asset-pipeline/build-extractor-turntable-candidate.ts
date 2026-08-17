import path from "node:path";
import {
  buildMachineCandidateSet
} from "./build-machine-candidate-set";

const sourceSet =
  process.argv[2] ?? "extractor-turntable-v0";
if (!/^extractor-turntable-v[0-9]+$/.test(sourceSet)) {
  throw new Error("Extractor source set name is invalid");
}
const result = await buildMachineCandidateSet({
  sourceRoot: path.resolve(
    "assets/source/machines",
    sourceSet
  ),
  generatedRoot: path.resolve(
    "assets/generated/machines",
    sourceSet
  )
});

console.log(
  JSON.stringify(
    {
      output: result.outputRoot,
      assets: result.assetCount,
      sourceSha256: result.sourceSha256,
      contactSheet: result.contactSheetPath
    },
    null,
    2
  )
);
