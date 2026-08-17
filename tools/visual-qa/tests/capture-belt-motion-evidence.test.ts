import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import { afterEach, describe, expect, it } from "vitest";
import {
  comparePngFrames,
  createBeltMotionStagingRoot,
  publishBeltMotionStaging,
  tickWindowEvidence
} from "../capture-belt-motion-evidence-model";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("belt motion frame evidence", () => {
  it("records exact RGBA pixel deltas and their bounding box", () => {
    const before = image(3, 2);
    const after = image(3, 2);
    setPixel(after, 1, 0, [10, 20, 30, 255]);
    setPixel(after, 2, 1, [0, 0, 80, 255]);

    const difference = comparePngFrames(
      PNG.sync.write(before),
      PNG.sync.write(after)
    );

    expect(difference.changedPixels).toBe(2);
    expect(difference.changedChannels).toBe(4);
    expect(difference.totalAbsoluteChannelDelta).toBe(140);
    expect(difference.maxChannelDelta).toBe(80);
    expect(difference.boundingBox).toEqual({
      x: 1,
      y: 0,
      width: 2,
      height: 2
    });
  });

  it("keeps unchanged paused frames distinct from a motion claim", () => {
    const frame = PNG.sync.write(image(2, 2));
    const difference = comparePngFrames(frame, frame);

    expect(difference.changedPixels).toBe(0);
    expect(difference.boundingBox).toBeNull();
  });
});

describe("belt motion tick windows", () => {
  it("accepts the fixed 20 UPS rate and rejects drift", () => {
    expect(tickWindowEvidence(2_400, 2_560, 8_000)).toMatchObject({
      tickDelta: 160,
      observedUpdatesPerSecond: 20,
      withinTolerance: true
    });
    expect(
      tickWindowEvidence(2_400, 2_520, 8_000).withinTolerance
    ).toBe(false);
  });
});

describe("belt motion atomic publication", () => {
  it("publishes a complete staging directory without overwriting", async () => {
    const root = await temporaryRoot();
    const output = path.join(root, "evidence");
    const staging = await createBeltMotionStagingRoot(output);
    await writeFile(path.join(staging, "manifest.json"), "complete");

    await publishBeltMotionStaging(staging, output);
    expect(await readFile(path.join(output, "manifest.json"), "utf8"))
      .toBe("complete");

    const second = await createBeltMotionStagingRoot(output);
    await writeFile(path.join(second, "manifest.json"), "replacement");
    await expect(publishBeltMotionStaging(second, output)).rejects.toThrow(
      "will not be overwritten"
    );
    expect(await readFile(path.join(output, "manifest.json"), "utf8"))
      .toBe("complete");
  });
});

function image(width: number, height: number): PNG {
  const value = new PNG({ width, height, colorType: 6 });
  for (let offset = 3; offset < value.data.length; offset += 4) {
    value.data[offset] = 255;
  }
  return value;
}

function setPixel(
  imageValue: PNG,
  x: number,
  y: number,
  rgba: readonly [number, number, number, number]
): void {
  const offset = (y * imageValue.width + x) * 4;
  for (let channel = 0; channel < rgba.length; channel += 1) {
    const value = rgba[channel];
    if (value === undefined) throw new Error("RGBA channel is missing");
    imageValue.data[offset + channel] = value;
  }
}

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "fluxloom-belt-motion-"));
  temporaryRoots.push(root);
  await mkdir(root, { recursive: true });
  return root;
}
