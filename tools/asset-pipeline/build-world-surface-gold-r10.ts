import { buildGoldR10SourceCandidate } from "./world-surface-gold-r10-build";

buildGoldR10SourceCandidate()
  .then((result) => console.log(JSON.stringify(result, null, 2)))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });

