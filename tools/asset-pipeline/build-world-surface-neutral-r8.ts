import { buildNeutralR8SourceCandidate } from "./world-surface-neutral-r8-build";

const result = await buildNeutralR8SourceCandidate();
console.log(JSON.stringify(result, null, 2));
