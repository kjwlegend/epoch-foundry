import { buildNeutralR9SourceCandidate } from "./world-surface-neutral-r9-build";

const result = await buildNeutralR9SourceCandidate();
console.log(JSON.stringify(result, null, 2));
