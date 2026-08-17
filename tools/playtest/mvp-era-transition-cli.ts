import { runMvpEraTransitionPreflight } from "./mvp-era-transition-preflight";

const verdict = await runMvpEraTransitionPreflight();
for (const line of verdict.formattedLines) console.log(line);
process.exitCode = verdict.exitCode;
