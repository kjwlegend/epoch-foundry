import { buildForestR7SourceCandidate } from "./world-surface-forest-r7-build";

const summary = await buildForestR7SourceCandidate();
console.log(JSON.stringify(summary, null, 2));
