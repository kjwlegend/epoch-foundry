import path from "node:path";
import {
  buildMachineCandidateSet
} from "./build-machine-candidate-set";

const sourceRoot = path.resolve(
  "assets/source/machines/premium-2-5d-v0"
);
const generatedRoot = path.resolve(
  "assets/generated/machines/premium-2-5d-v0"
);
const result = await buildMachineCandidateSet({
  sourceRoot,
  generatedRoot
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
