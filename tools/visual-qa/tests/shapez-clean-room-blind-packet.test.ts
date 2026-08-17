import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import { afterEach, describe, expect, it } from "vitest";
import {
  CLEAN_ROOM_SCENES,
  scoreDimensions,
  type CleanRoomMediaType
} from "../shapez-clean-room-blind-contract";
import type {
  CleanRoomMediaSource,
  CleanRoomRoundInput
} from "../shapez-clean-room-blind-model";
import { buildShapezCleanRoomBlindPacket } from "../shapez-clean-room-blind-packet";
import { scanAnonymousLeaks } from "../shapez-clean-room-leak-scan";
import { verifyShapezCleanRoomBlindPacket } from "../verify-shapez-clean-room-blind-packet";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("shapez clean-room blind packet", () => {
  it("creates deterministic opaque static tracks and three independent raw slots", async () => {
    const fixture = await makeFixture();
    const input = roundInput(fixture.first, fixture.second, true);
    const key = new TextEncoder().encode(
      "a-private-test-key-with-more-than-thirty-two-bytes"
    );
    const firstOutput = path.join(fixture.root, "r-1111aaa1");
    const secondOutput = path.join(fixture.root, "repeat", "r-1111aaa1");
    const options = {
      roundId: "r-1111aaa1",
      seed: "locked-seed-v1",
      evaluatorCount: 3,
      shuffleSides: true,
      hmacKey: key
    } as const;

    const first = await buildShapezCleanRoomBlindPacket(input, {
      ...options,
      outputRoot: firstOutput
    });
    const second = await buildShapezCleanRoomBlindPacket(input, {
      ...options,
      outputRoot: secondOutput
    });

    expect(first).toMatchObject({
      status: "partial-diagnostic",
      evaluatorCount: 3,
      eligiblePairCount: 6,
      requiredPairCount: 12,
      formalBenchmarkEligible: false,
      publicLeakFree: true
    });
    expect(second.hashedFileCount).toBe(first.hashedFileCount);
    expect(await treeDigests(firstOutput, "anonymous")).toEqual(
      await treeDigests(secondOutput, "anonymous")
    );

    const verified = await verifyShapezCleanRoomBlindPacket(firstOutput);
    expect(verified).toMatchObject({
      evaluatorSlots: 3,
      pairAssignments: 18,
      pristineRawResponses: true,
      publicLeakFree: true,
      formalBenchmarkEligible: false
    });
    const mapping = JSON.parse(
      await readFile(
        path.join(firstOutput, "private", "pair-mapping.json"),
        "utf8"
      )
    ) as {
      assignments: Array<{
        evaluatorCode: string;
        mediaType: string;
        leftOriginal: string;
      }>;
    };
    for (const evaluatorCode of new Set(
      mapping.assignments.map((entry) => entry.evaluatorCode)
    )) {
      const assignments = mapping.assignments.filter(
        (entry) =>
          entry.evaluatorCode === evaluatorCode && entry.mediaType === "static"
      );
      expect(assignments).toHaveLength(6);
      expect(
        assignments.filter((entry) => entry.leftOriginal === "second-source")
      ).toHaveLength(3);
    }

    const anonymousBytes = (
      await Promise.all(
        (await recursiveFiles(path.join(firstOutput, "anonymous"))).map(
          (filename) => readFile(filename)
        )
      )
    )
      .map((bytes) => bytes.toString("latin1").toLowerCase())
      .join("\n");
    expect(anonymousBytes).not.toContain("first private source");
    expect(anonymousBytes).not.toContain("second private source");
    expect(anonymousBytes).not.toContain(path.basename(fixture.first));
    expect(anonymousBytes).not.toContain("hmac-key");
  });

  it("fails closed with pristine empty slots when no pair passes", async () => {
    const fixture = await makeFixture(320, 180);
    const input = roundInput(fixture.first, fixture.second, false);
    const output = path.join(fixture.root, "r-2222bbb2");
    const result = await buildShapezCleanRoomBlindPacket(input, {
      roundId: "r-2222bbb2",
      seed: "blocked-seed-v1",
      evaluatorCount: 3,
      shuffleSides: true,
      outputRoot: output,
      hmacKey: null
    });

    expect(result).toMatchObject({
      status: "blocked-preflight",
      eligiblePairCount: 0,
      formalBenchmarkEligible: false
    });
    const verified = await verifyShapezCleanRoomBlindPacket(output);
    expect(verified.pairAssignments).toBe(0);
    const responseFiles = (await recursiveFiles(path.join(output, "anonymous"))).filter(
      (filename) => filename.endsWith("raw-response.json")
    );
    expect(responseFiles).toHaveLength(6);
    for (const filename of responseFiles) {
      const response = JSON.parse(await readFile(filename, "utf8")) as {
        status: string;
        entries: unknown[];
      };
      expect(response.status).toBe("not-open-no-eligible-pairs");
      expect(response.entries).toEqual([]);
    }
  });

  it("does not publish eligible media without an isolated HMAC key", async () => {
    const fixture = await makeFixture();
    const output = path.join(fixture.root, "r-3333ccc3");
    await expect(
      buildShapezCleanRoomBlindPacket(roundInput(fixture.first, fixture.second, true), {
        roundId: "r-3333ccc3",
        seed: "missing-key-v1",
        evaluatorCount: 3,
        shuffleSides: true,
        outputRoot: output,
        hmacKey: null
      })
    ).rejects.toThrow("PACKET_KEY");
    await expect(readFile(path.join(output, "private", "pair-mapping.json"))).rejects.toThrow();
  });

  it("detects textual identity leakage in an anonymous directory", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "clean-room-leak-"));
    temporaryRoots.push(root);
    await writeFile(path.join(root, "manifest.json"), '{"label":"shapez"}\n');
    const report = await scanAnonymousLeaks(root, []);
    expect(report.passed).toBe(false);
    expect(report.findings).toContainEqual({
      file: "manifest.json",
      marker: "shapez"
    });
  });
});

async function makeFixture(width = 1440, height = 900): Promise<{
  root: string;
  first: string;
  second: string;
}> {
  const root = await mkdtemp(path.join(os.tmpdir(), "clean-room-packet-"));
  temporaryRoots.push(root);
  const mediaRoot = path.join(root, "private-media");
  await mkdir(mediaRoot);
  const first = path.join(mediaRoot, "private-first-frame.png");
  const second = path.join(mediaRoot, "private-second-frame.png");
  await writeSolidPng(first, width, height, [50, 80, 110, 255]);
  await writeSolidPng(second, width, height, [120, 70, 40, 255]);
  return { root, first, second };
}

function roundInput(
  firstPath: string,
  secondPath: string,
  staticEligible: boolean
): CleanRoomRoundInput {
  return {
    protocolVersion: "test-clean-room-v1",
    pairs: CLEAN_ROOM_SCENES.flatMap((scene) =>
      (["static", "motion"] as readonly CleanRoomMediaType[]).map(
        (mediaType) => ({
          sceneId: scene.sceneId,
          matchGrade: scene.matchGrade,
          playerTask: scene.playerTask,
          mediaType,
          first:
            mediaType === "static"
              ? mediaSource("first private source", firstPath, staticEligible)
              : missingSource("first private source"),
          second:
            mediaType === "static"
              ? mediaSource("second private source", secondPath, staticEligible)
              : missingSource("second private source"),
          applicableDimensions: scoreDimensions(mediaType),
          notApplicable: {}
        })
      )
    ),
    supportingEvidence: []
  };
}

function mediaSource(
  meaning: string,
  mediaPath: string,
  eligible: boolean
): CleanRoomMediaSource {
  return {
    meaning,
    mediaPath,
    sceneContractMatched: eligible,
    captureContractPassed: eligible,
    normalized: true,
    pixelLeakReview: eligible ? "pass" : "fail",
    blockers: eligible ? [] : ["synthetic blocked fixture"]
  };
}

function missingSource(meaning: string): CleanRoomMediaSource {
  return {
    meaning,
    mediaPath: null,
    sceneContractMatched: false,
    captureContractPassed: false,
    normalized: false,
    pixelLeakReview: "missing",
    blockers: ["synthetic motion fixture missing"]
  };
}

async function writeSolidPng(
  filename: string,
  width: number,
  height: number,
  rgba: readonly [number, number, number, number]
): Promise<void> {
  const png = new PNG({ width, height });
  for (let offset = 0; offset < png.data.length; offset += 4) {
    png.data[offset] = rgba[0];
    png.data[offset + 1] = rgba[1];
    png.data[offset + 2] = rgba[2];
    png.data[offset + 3] = rgba[3];
  }
  await writeFile(filename, PNG.sync.write(png));
}

async function treeDigests(root: string, relative: string) {
  const base = path.join(root, relative);
  return Object.fromEntries(
    await Promise.all(
      (await recursiveFiles(base)).map(async (filename) => [
        path.relative(base, filename).split(path.sep).join("/"),
        createHash("sha256").update(await readFile(filename)).digest("hex")
      ])
    )
  );
}

async function recursiveFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const filename = path.join(root, entry.name);
      return entry.isDirectory() ? recursiveFiles(filename) : [filename];
    })
  );
  return nested.flat().sort();
}
