import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  TOOL_SOURCE_BASELINE_COMMIT,
  readBenchmarkEnvironment,
  readWorkspaceProductionManifestLockDiff
} from "../mvp-domain-benchmark-environment";

const temporaryRepositories: string[] = [];

afterEach(() => {
  for (const repository of temporaryRepositories) {
    rmSync(repository, { recursive: true, force: true });
  }
  temporaryRepositories.length = 0;
});

describe("MVP benchmark environment provenance and workspace audit", () => {
  it("reports staged production and lock paths relative to the current HEAD", () => {
    const repository = createRepository();
    writeRepositoryFile(repository, "apps/web/src/staged.ts", "staged\n");
    writeRepositoryFile(repository, "package-lock.json", "{\"staged\":true}\n");
    runGit(repository, ["add", "--", "apps/web/src/staged.ts", "package-lock.json"]);

    expect(readWorkspaceProductionManifestLockDiff(repository)).toEqual({
      status: "present",
      paths: ["apps/web/src/staged.ts", "package-lock.json"]
    });
  });

  it("reports unstaged production and manifest paths in sorted order", () => {
    const repository = createRepository();
    writeRepositoryFile(repository, "packages/sim/src/tracked.ts", "changed\n");
    writeRepositoryFile(
      repository,
      "assets/manifests/runtime.json",
      "{\"changed\":true}\n"
    );

    writeRepositoryFile(repository, "README.md", "seeded\n");
    runGit(repository, [
      "add",
      "--",
      "packages/sim/src/tracked.ts",
      "assets/manifests/runtime.json",
      "README.md"
    ]);
    runGit(repository, ["commit", "--quiet", "-m", "seed unstaged paths"]);
    writeRepositoryFile(repository, "packages/sim/src/tracked.ts", "changed again\n");
    writeRepositoryFile(
      repository,
      "assets/manifests/runtime.json",
      "{\"changed\":true,\"unstaged\":true}\n"
    );

    expect(readWorkspaceProductionManifestLockDiff(repository)).toEqual({
      status: "present",
      paths: ["assets/manifests/runtime.json", "packages/sim/src/tracked.ts"]
    });
  });

  it("reports untracked production paths but excludes tools-only edits", () => {
    const repository = createRepository();
    writeRepositoryFile(
      repository,
      "assets/generated/untracked.txt",
      "untracked\n"
    );
    writeRepositoryFile(
      repository,
      "tools/runtime-benchmark/local-note.txt",
      "tools-only\n"
    );

    expect(readWorkspaceProductionManifestLockDiff(repository)).toEqual({
      status: "present",
      paths: ["assets/generated/untracked.txt"]
    });
  });

  it("keeps a non-ancestor relation diagnostic when the workspace is clean", () => {
    const repository = createNonAncestorRepository();
    const environment = readBenchmarkEnvironment(repository);

    expect(environment.toolSourceBaselineRelation).toBe("not-ancestor");
    expect(environment.toolSourceBaselineProductionManifestLockScope).toBe(
      "tool-source-baseline-to-candidate-head-tree-diff"
    );
    expect(environment.workspaceProductionManifestLockDiff).toBe("zero");
    expect(environment.workspaceProductionManifestLockDiffPaths).toEqual([]);
  });

  it("keeps committed integrated provenance separate from a clean current workspace", () => {
    const environment = readBenchmarkEnvironment();

    expect(environment.toolSourceBaselineRelation).toBe("aee806c-ancestor");
    expect(
      environment.toolSourceBaselineProductionManifestLockPaths.length
    ).toBeGreaterThan(0);
    expect(environment.workspaceProductionManifestLockDiff).toBe("zero");
    expect(environment.workspaceProductionManifestLockDiffPaths).toEqual([]);
  });
});

function createRepository(): string {
  const repository = mkdtempSync(join(tmpdir(), "mvp-benchmark-environment-"));
  temporaryRepositories.push(repository);
  runGit(repository, ["init", "--quiet", "--initial-branch=main"]);
  runGit(repository, ["config", "user.name", "benchmark fixture"]);
  runGit(repository, ["config", "user.email", "benchmark@example.invalid"]);
  writeRepositoryFile(repository, "README.md", "fixture\n");
  runGit(repository, ["add", "README.md"]);
  runGit(repository, ["commit", "--quiet", "-m", "fixture baseline"]);
  return repository;
}

function createNonAncestorRepository(): string {
  const repository = mkdtempSync(join(tmpdir(), "mvp-benchmark-non-ancestor-"));
  temporaryRepositories.push(repository);
  runGit(repository, ["init", "--quiet", "--initial-branch=main"]);
  runGit(repository, ["config", "user.name", "benchmark fixture"]);
  runGit(repository, ["config", "user.email", "benchmark@example.invalid"]);
  const sourceRepository = runGit(
    process.cwd(),
    ["rev-parse", "--show-toplevel"]
  );
  runGit(repository, [
    "fetch",
    "--quiet",
    "--no-tags",
    sourceRepository,
    TOOL_SOURCE_BASELINE_COMMIT
  ]);
  runGit(repository, ["checkout", "--quiet", "--orphan", "non-ancestor"]);
  writeRepositoryFile(repository, "README.md", "non-ancestor fixture\n");
  runGit(repository, ["add", "README.md"]);
  runGit(repository, ["commit", "--quiet", "-m", "non-ancestor fixture"]);
  return repository;
}

function writeRepositoryFile(
  repository: string,
  relativePath: string,
  contents: string
): void {
  const absolutePath = join(repository, relativePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, contents, "utf8");
}

function runGit(repository: string, args: readonly string[]): string {
  return execFileSync("git", args, {
    cwd: repository,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  }).trim();
}
