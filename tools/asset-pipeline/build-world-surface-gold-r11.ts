import { buildGoldR11SourceCandidate } from "./world-surface-gold-r11-build";

const result = await buildGoldR11SourceCandidate();
console.log(JSON.stringify(result, null, 2));
