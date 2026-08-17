import { createHash } from "node:crypto";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  decodeSave,
  encodeSave
} from "@fluxloom/sim";
import { requiredM33F5FixtureDefinition } from "./m33-f5-fixture-definitions";
import { assertM33F5InitialFacts } from "./m33-f5-fixture-facts";
import {
  M33_F5_CONTENT_VERSION,
  M33_F5_DISTRIBUTION_VERSION,
  M33_F5_FIXTURE_SEED,
  M33_F5_RULESET_VERSION,
  M33_F5_SCHEMA_VERSION,
  type M33F5FixtureManifest,
  type M33F5FixtureManifestEntry,
  type M33F5Qualification,
  type M33F5TaskId
} from "./m33-f5-fixture-model";
import {
  buildM33F5TaskFixtures,
  type M33F5BuiltFixture
} from "./m33-f5-task-builders";
import { probeT6Throughput } from "./m33-f5-t6-probe";

export interface M33F5FixtureArtifact {
  readonly id: M33F5TaskId;
  readonly filename: string;
  readonly serialized: string;
  readonly sha256: string;
}

export interface M33F5FixturePack {
  readonly manifest: M33F5FixtureManifest;
  readonly manifestJson: string;
  readonly manifestSha256: string;
  readonly artifacts: readonly M33F5FixtureArtifact[];
}

export function createM33F5FixturePack(): M33F5FixturePack {
  const built = buildM33F5TaskFixtures();
  const artifacts: M33F5FixtureArtifact[] = [];
  const fixtures: M33F5FixtureManifestEntry[] = [];

  for (const candidate of built) {
    const definition = requiredM33F5FixtureDefinition(
      candidate.id
    );
    const restored = canonicalRestore(
      candidate.id,
      candidate.simulation
    );
    assertM33F5InitialFacts(candidate.id, restored);
    const serialized = restored.serializeSave();
    const sha256 = sha256Text(serialized);
    const save = restored.toSave();
    const qualification = qualificationFor(
      candidate,
      restored
    );

    artifacts.push({
      id: candidate.id,
      filename: definition.filename,
      serialized,
      sha256
    });
    fixtures.push({
      ...definition,
      schemaVersion: save.schemaVersion,
      contentVersion: save.contentVersion,
      rulesetVersion: save.rulesetVersion,
      distributionVersion:
        SIMULATION_CONTENT.resourceDistribution.version,
      seed: save.seed,
      tick: save.tick,
      saveBytes: Buffer.byteLength(serialized, "utf8"),
      saveSha256: sha256,
      artifactRole: candidate.artifactRole,
      qualification
    });
  }

  const executableFixtureCount = fixtures.filter(
    ({ artifactRole }) =>
      artifactRole === "executable-task-start"
  ).length;
  const capabilityGapEvidenceCount = fixtures.filter(
    ({ artifactRole }) =>
      artifactRole === "capability-gap-evidence"
  ).length;
  if (
    fixtures.length !== 5 ||
    executableFixtureCount !== 4 ||
    capabilityGapEvidenceCount !== 1
  ) {
    throw new Error(
      "M3.3 F5 pack must contain four executable starts and one gap artifact"
    );
  }

  const manifest: M33F5FixtureManifest = {
    format: "fluxloom-m33-f5-fixture-manifest",
    manifestVersion: 1,
    protocol:
      "docs/production/44-five-resource-extraction-f5-human-playtest-protocol.md",
    packId: "m3-3-f5-prep-02",
    seed: M33_F5_FIXTURE_SEED,
    schemaVersion: M33_F5_SCHEMA_VERSION,
    contentVersion: M33_F5_CONTENT_VERSION,
    rulesetVersion: M33_F5_RULESET_VERSION,
    distributionVersion: M33_F5_DISTRIBUTION_VERSION,
    artifactCount: 5,
    executableFixtureCount: 4,
    capabilityGapEvidenceCount: 1,
    allFixturesQualified: fixtures.every(
      ({ qualification }) =>
        qualification.status === "ready"
    ),
    fixtures
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;

  return {
    manifest,
    manifestJson,
    manifestSha256: sha256Text(manifestJson),
    artifacts
  };
}

function qualificationFor(
  candidate: M33F5BuiltFixture,
  simulation: Simulation
): M33F5Qualification {
  if (candidate.artifactRole === "executable-task-start") {
    return { status: "ready", capabilityGaps: [] };
  }
  if (candidate.id !== "m33-f5-t6-throughput") {
    throw new Error(
      `${candidate.id} is an unexpected capability-gap artifact`
    );
  }
  const measured = probeT6Throughput(simulation);
  return {
    status: "blocked",
    capabilityGaps: [
      {
        id: "T6_NO_POSITIVE_REPAIRABLE_SURFACE_BOTTLENECK",
        measuredFacts: {
          surfaceTheoreticalPerMinute:
            measured.theoreticalPerMinute,
          stableActualPerMinute: measured.actualPerMinute,
          beltCapacityPerMinute:
            measured.beltCapacityPerMinute
        },
        missingCapabilities: [
          "split-routing",
          "parallel-processor-routing"
        ],
        protocolConsequence:
          "稳定实际值已达到理论上限 99% 以上，无法形成正基线、可观察首瓶颈与下游改造后至少 20% 提升",
        resolutionGate:
          "待独立规划轨批准并实现可读、确定的分流或并行处理路由后，重新生成并验证 T6 可执行起始 fixture"
      }
    ]
  };
}

export function sha256Text(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function canonicalRestore(
  id: M33F5TaskId,
  simulation: Simulation
): Simulation {
  const serialized = simulation.serializeSave();
  const decoded = decodeSave(serialized, SIMULATION_CONTENT);
  if (encodeSave(decoded) !== serialized) {
    throw new Error(
      `${id} encode/decode did not preserve canonical bytes`
    );
  }
  const restored = Simulation.fromSave(
    decoded,
    SIMULATION_CONTENT
  );
  if (restored.serializeSave() !== serialized) {
    throw new Error(
      `${id} fromSave did not preserve canonical bytes`
    );
  }
  return restored;
}
