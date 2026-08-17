import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  runMvpDomainBenchmark,
  type MvpDomainBenchmarkReport
} from "./mvp-domain-benchmark-report";

export { runMvpDomainBenchmark } from "./mvp-domain-benchmark-report";
export type { MvpDomainBenchmarkReport } from "./mvp-domain-benchmark-report";

async function main(): Promise<void> {
  const report: MvpDomainBenchmarkReport = await runMvpDomainBenchmark();
  const serialized = `${JSON.stringify(report, null, 2)}\n`;
  console.log(serialized);
  const output = process.env.FLUXLOOM_MVP_DOMAIN_OUTPUT;
  if (output) {
    const outputPath = resolve(output);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, serialized, "utf8");
  }
  if (report.status !== "PASS") process.exitCode = 1;
}

const entrypoint = process.argv[1]
  ? pathToFileURL(resolve(process.argv[1])).href
  : null;
if (
  entrypoint === import.meta.url ||
  fileURLToPath(import.meta.url) === process.argv[1]
) {
  await main();
}
