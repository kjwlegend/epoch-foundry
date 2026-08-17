import { buildNeutralR7SourceCandidate } from "./world-surface-neutral-r7-build";

const summary = await buildNeutralR7SourceCandidate();
console.log(JSON.stringify(summary, null, 2));
