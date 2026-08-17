import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  verifyMachineCandidateRelease
} from "./machine-candidate-release-verifier";

type OutputWriter = (value: string) => void;

export async function verifyExtractorTurntableV2Release(
  repoRoot: string = process.cwd()
) {
  const resolvedRoot = path.resolve(repoRoot);
  return verifyMachineCandidateRelease({
    sourceSet: "extractor-turntable-v2",
    repoRoot: resolvedRoot,
    sourceRoot: path.join(
      resolvedRoot,
      "assets/source/machines/extractor-turntable-v2"
    ),
    generatedRoot: path.join(
      resolvedRoot,
      "assets/generated/machines/extractor-turntable-v2/runtime-candidate"
    ),
    licensePath: path.join(
      resolvedRoot,
      "assets/licenses/generated/extractor-turntable-candidate-v2.md"
    )
  });
}

export async function main(
  args: readonly string[] = process.argv.slice(2),
  write: OutputWriter = (value) => console.log(value)
): Promise<number> {
  let sourceSet = "extractor-turntable-v2";
  try {
    const repoRoot = parseRepoRoot(args);
    const report = await verifyExtractorTurntableV2Release(repoRoot);
    write(JSON.stringify(report, null, 2));
    return 0;
  } catch (error) {
    write(
      JSON.stringify(
        {
          schemaVersion: 1,
          status: "failed",
          sourceSet,
          error: {
            code: "machine-candidate-release-integrity-failed",
            message:
              error instanceof Error
                ? error.message
                : "Unknown release integrity failure"
          }
        },
        null,
        2
      )
    );
    return 1;
  }
}

function parseRepoRoot(args: readonly string[]): string {
  if (args.length === 0) return process.cwd();
  if (args.length !== 2 || args[0] !== "--repo-root" || !args[1]) {
    throw new Error(
      "Usage: verify-extractor-turntable-v2-release [--repo-root PATH]"
    );
  }
  return args[1];
}

const invokedPath = process.argv[1]
  ? path.resolve(process.argv[1])
  : "";
if (fileURLToPath(import.meta.url) === invokedPath) {
  process.exitCode = await main();
}

