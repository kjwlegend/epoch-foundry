import { readFile } from "node:fs/promises";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  decodeSave,
  encodeSave
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { assertM33F5InitialFacts } from "../m33-f5-fixture-facts";
import {
  createM33F5FixturePack,
  sha256Text
} from "../m33-f5-fixture-pack";
import {
  M33_F5_TASK_IDS,
  type M33F5TaskId
} from "../m33-f5-fixture-model";

describe("M3.3 F5 PREP-02 canonical fixture pack", () => {
  it("contains all five fixed-version task saves and honest qualification", () => {
    const pack = createM33F5FixturePack();

    expect(pack.manifest).toMatchObject({
      format: "fluxloom-m33-f5-fixture-manifest",
      manifestVersion: 1,
      packId: "m3-3-f5-prep-02",
      seed: 0x4f1a2b3c,
      schemaVersion: 7,
      contentVersion: "materials.1.3.0",
      rulesetVersion: "materials.1.3.0",
      distributionVersion: 4,
      artifactCount: 5,
      executableFixtureCount: 4,
      capabilityGapEvidenceCount: 1,
      allFixturesQualified: false
    });
    expect(pack.manifest.fixtures.map(({ id }) => id)).toEqual(
      M33_F5_TASK_IDS
    );
    expect(
      pack.manifest.fixtures.slice(0, 4).map(
        ({ qualification }) => qualification.status
      )
    ).toEqual(["ready", "ready", "ready", "ready"]);
    expect(
      pack.manifest.fixtures.at(-1)?.qualification
    ).toMatchObject({
      status: "blocked",
      capabilityGaps: [
        {
          id: "T6_NO_POSITIVE_REPAIRABLE_SURFACE_BOTTLENECK",
          measuredFacts: {
            surfaceTheoreticalPerMinute: 133.33333333333334,
            stableActualPerMinute: 133,
            beltCapacityPerMinute: 171.42857142857142
          },
          missingCapabilities: [
            "split-routing",
            "parallel-processor-routing"
          ]
        }
      ]
    });
    expect(
      pack.manifest.fixtures.filter(
        ({ artifactRole }) =>
          artifactRole === "executable-task-start"
      )
    ).toHaveLength(4);
    expect(pack.manifest.fixtures.at(-1)?.artifactRole).toBe(
      "capability-gap-evidence"
    );
  });

  it("round-trips every checked-in save byte-for-byte through V7", async () => {
    const pack = createM33F5FixturePack();

    for (const artifact of pack.artifacts) {
      const checkedIn = await readFixture(artifact.filename);
      expect(checkedIn).toBe(artifact.serialized);
      expect(sha256Text(checkedIn)).toBe(artifact.sha256);

      const decoded = decodeSave(checkedIn, SIMULATION_CONTENT);
      expect(decoded).toMatchObject({
        schemaVersion: 7,
        contentVersion: "materials.1.3.0",
        rulesetVersion: "materials.1.3.0",
        seed: 0x4f1a2b3c
      });
      expect(encodeSave(decoded)).toBe(checkedIn);

      const restored = Simulation.fromSave(
        decoded,
        SIMULATION_CONTENT
      );
      expect(restored.serializeSave()).toBe(checkedIn);
      assertM33F5InitialFacts(artifact.id, restored);

      const entry = requiredEntry(pack, artifact.id);
      expect(entry.saveSha256).toBe(artifact.sha256);
      expect(entry.saveBytes).toBe(
        Buffer.byteLength(checkedIn, "utf8")
      );
      expect(entry.publicAssertions.length).toBeGreaterThan(0);
      expect(entry.initialFacts.length).toBeGreaterThan(0);
      expect(entry.camera.zoom).toBeGreaterThan(0);
    }
  });

  it("keeps the generated manifest and sidecar hash deterministic", async () => {
    const first = createM33F5FixturePack();
    const second = createM33F5FixturePack();
    const checkedInManifest = await readFixture("manifest.json");
    const checkedInSidecar = await readFixture("manifest.sha256");

    expect(second.manifestJson).toBe(first.manifestJson);
    expect(second.manifestSha256).toBe(first.manifestSha256);
    expect(
      second.artifacts.map(({ id, sha256 }) => ({ id, sha256 }))
    ).toEqual(
      first.artifacts.map(({ id, sha256 }) => ({ id, sha256 }))
    );
    expect(checkedInManifest).toBe(first.manifestJson);
    expect(sha256Text(checkedInManifest)).toBe(
      first.manifestSha256
    );
    expect(checkedInSidecar).toBe(
      `${first.manifestSha256}  manifest.json\n`
    );
  });
});

function requiredEntry(
  pack: ReturnType<typeof createM33F5FixturePack>,
  id: M33F5TaskId
) {
  const entry = pack.manifest.fixtures.find(
    (candidate) => candidate.id === id
  );
  if (!entry) throw new Error(`Missing fixture entry ${id}`);
  return entry;
}

async function readFixture(filename: string): Promise<string> {
  return readFile(
    new URL(`../fixtures/m3-3-f5/${filename}`, import.meta.url),
    "utf8"
  );
}
