import { buildGoldR12SourceCandidate } from "./world-surface-gold-r12-build";

const result = await buildGoldR12SourceCandidate();
console.log(JSON.stringify(result, null, 2));
