import { execFileSync } from "node:child_process";
import { cpus } from "node:os";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SIMULATION_CONTENT
} from "@fluxloom/content";
import type {
  MvpContentVersionEvidence,
  MvpReportEnvironment,
  MvpWebEnvironment
} from "./mvp-domain-benchmark-report-model";

export const TOOL_SOURCE_BASELINE_COMMIT =
  "aee806cab9185920620511b4d14bfb8988aa9e1f";

type CandidateRevision = Pick<
  MvpReportEnvironment,
  | "candidateHead"
  | "toolSourceBaselineCommit"
  | "toolSourceBaselineRelation"
  | "toolSourceBaselineProductionManifestLock"
  | "toolSourceBaselineProductionManifestLockPaths"
  | "toolSourceBaselineProductionManifestLockScope"
  | "workspaceProductionManifestLockDiff"
  | "workspaceProductionManifestLockDiffPaths"
  | "workspaceProductionManifestLockDiffScope"
>;

export interface ProductionManifestLockAudit {
  readonly status: "zero" | "present" | "unavailable";
  readonly paths: readonly string[];
}

export function readBenchmarkEnvironment(
  repositoryCwd = process.cwd()
): MvpReportEnvironment {
  return {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: cpus()[0]?.model ?? null,
    ...readCandidateRevision(repositoryCwd)
  };
}

export function contentVersionEvidence(): MvpContentVersionEvidence {
  const publicContentVersionCompatible =
    MVP_SIMULATION_CONTENT.contentVersion === MVP_CIVILIZATION_DEFINITION.contentVersion;
  const publicRulesetVersionCompatible =
    MVP_SIMULATION_CONTENT.rulesetVersion === MVP_CIVILIZATION_DEFINITION.rulesetVersion;
  return {
    publicSimulationContentVersion: MVP_SIMULATION_CONTENT.contentVersion,
    mvpDefinitionContentVersion: MVP_CIVILIZATION_DEFINITION.contentVersion,
    publicSimulationRulesetVersion: MVP_SIMULATION_CONTENT.rulesetVersion,
    mvpDefinitionRulesetVersion: MVP_CIVILIZATION_DEFINITION.rulesetVersion,
    publicContentVersionCompatible,
    publicRulesetVersionCompatible,
    publicVersionCompatible:
      publicContentVersionCompatible && publicRulesetVersionCompatible,
  };
}

export function unavailableWebEnvironment(): MvpWebEnvironment {
  return {
    status: "unavailable",
    measured: false,
    browser: null,
    headed: null,
    gpu: null,
    webgl: null,
    viewport: null
  };
}

export function readWorkspaceProductionManifestLockDiff(
  repositoryCwd = process.cwd()
): ProductionManifestLockAudit {
  try {
    const changedFiles = new Set([
      ...readGitFileNames(["diff", "--name-only", "HEAD"], repositoryCwd),
      ...readGitFileNames(
        ["ls-files", "--others", "--exclude-standard"],
        repositoryCwd
      )
    ]);
    const productionManifestLockPaths = [...changedFiles]
      .filter(isProductionManifestOrLockPath)
      .sort();
    return {
      status: productionManifestLockPaths.length > 0 ? "present" : "zero",
      paths: productionManifestLockPaths
    };
  } catch {
    return { status: "unavailable", paths: [] };
  }
}

export function readToolSourceBaselineManifestLockProvenance(
  candidateHead: string,
  repositoryCwd = process.cwd()
): ProductionManifestLockAudit {
  try {
    const changedFiles = readGitFileNames(
      [
        "diff",
        "--name-only",
        `${TOOL_SOURCE_BASELINE_COMMIT}..${candidateHead}`
      ],
      repositoryCwd
    );
    const productionManifestLockPaths = changedFiles
      .filter(isProductionManifestOrLockPath)
      .sort();
    return {
      status: productionManifestLockPaths.length > 0 ? "present" : "zero",
      paths: productionManifestLockPaths
    };
  } catch {
    return { status: "unavailable", paths: [] };
  }
}

function readCandidateRevision(repositoryCwd: string): CandidateRevision {
  try {
    const candidateHead = execFileSync(
      "git",
      ["rev-parse", "HEAD"],
      {
        cwd: repositoryCwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
      }
    ).trim();
    const toolSourceBaselineRelation = readToolSourceBaselineRelation(
      candidateHead,
      repositoryCwd
    );
    const toolSourceBaselineProductionManifestLock =
      readToolSourceBaselineManifestLockProvenance(candidateHead, repositoryCwd);
    const workspaceProductionManifestLockDiff =
      readWorkspaceProductionManifestLockDiff(repositoryCwd);
    return {
      candidateHead,
      toolSourceBaselineCommit: TOOL_SOURCE_BASELINE_COMMIT,
      toolSourceBaselineRelation,
      toolSourceBaselineProductionManifestLock:
        toolSourceBaselineProductionManifestLock.status,
      toolSourceBaselineProductionManifestLockPaths:
        toolSourceBaselineProductionManifestLock.paths,
      toolSourceBaselineProductionManifestLockScope:
        toolSourceBaselineProductionManifestLock.status === "unavailable"
          ? "unavailable"
          : "tool-source-baseline-to-candidate-head-tree-diff",
      workspaceProductionManifestLockDiff:
        workspaceProductionManifestLockDiff.status,
      workspaceProductionManifestLockDiffPaths:
        workspaceProductionManifestLockDiff.paths,
      workspaceProductionManifestLockDiffScope:
        workspaceProductionManifestLockDiff.status === "unavailable"
          ? "unavailable"
          : "staged-unstaged-untracked-relative-to-head"
    };
  } catch {
    return {
      candidateHead: null,
      toolSourceBaselineCommit: TOOL_SOURCE_BASELINE_COMMIT,
      toolSourceBaselineRelation: "unavailable",
      toolSourceBaselineProductionManifestLock: "unavailable",
      toolSourceBaselineProductionManifestLockPaths: [],
      toolSourceBaselineProductionManifestLockScope: "unavailable",
      workspaceProductionManifestLockDiff: "unavailable",
      workspaceProductionManifestLockDiffPaths: [],
      workspaceProductionManifestLockDiffScope: "unavailable"
    };
  }
}

function readToolSourceBaselineRelation(
  candidateHead: string,
  repositoryCwd: string
): CandidateRevision["toolSourceBaselineRelation"] {
  try {
    execFileSync(
      "git",
      ["merge-base", "--is-ancestor", TOOL_SOURCE_BASELINE_COMMIT, candidateHead],
      { cwd: repositoryCwd, stdio: "ignore" }
    );
    return "aee806c-ancestor";
  } catch {
    return "not-ancestor";
  }
}

function readGitFileNames(
  args: readonly string[],
  repositoryCwd: string
): readonly string[] {
  return execFileSync("git", args, {
    cwd: repositoryCwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"]
  })
    .trim()
    .split("\n")
    .filter((file) => file.length > 0);
}

function isProductionManifestOrLockPath(file: string): boolean {
  return (
    file.startsWith("apps/") ||
    file.startsWith("packages/") ||
    file.startsWith("assets/") ||
    file === "package.json" ||
    file === "package-lock.json" ||
    file === "pnpm-lock.yaml" ||
    file === "pnpm-workspace.yaml"
  );
}
