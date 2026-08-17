import { describe, expect, it } from "vitest";
import {
  capturePresentationFromEnvironment,
  captureVariantsForPresentation,
  machineArtQuery
} from "../visual-capture-config";

describe("visual capture art query", () => {
  it("can request the specialist candidate without switching the other machine art", () => {
    expect(
      machineArtQuery(
        "procedural",
        "rotated-v0",
        "volumetric-v1"
      )
    ).toBe("&specialist-art=volumetric-v1");
  });

  it("composes the independent machine, extractor, and specialist candidates", () => {
    expect(
      machineArtQuery(
        "candidate-v0",
        "turntable-v2",
        "volumetric-v1"
      )
    ).toBe(
      "&machine-art=candidate-v0&extractor-art=turntable-v2&specialist-art=volumetric-v1"
    );
    expect(
      machineArtQuery(
        "procedural",
        "turntable-v2",
        "rotated-v0"
      )
    ).toBe("");
  });
});

describe("visual capture presentation", () => {
  it("preserves the historical world matrix by default", () => {
    expect(capturePresentationFromEnvironment()).toBe(
      "world-capture"
    );
    expect(
      captureVariantsForPresentation("world-capture").map(
        ({ id }) => id
      )
    ).toEqual([
      "desktop-zoom-050",
      "desktop-zoom-100",
      "desktop-zoom-180",
      "narrow-default"
    ]);
  });

  it("uses one canonical fullscreen frame for the current workshop", () => {
    expect(
      capturePresentationFromEnvironment(
        "living-workshop-capture"
      )
    ).toBe("living-workshop-capture");
    expect(
      captureVariantsForPresentation(
        "living-workshop-capture"
      )
    ).toEqual([
      {
        id: "desktop-canonical",
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        zoom: "default"
      }
    ]);
  });

  it("rejects unknown capture presentations", () => {
    expect(() =>
      capturePresentationFromEnvironment("dashboard-capture")
    ).toThrow(/FLUXLOOM_VISUAL_PRESENTATION/);
  });
});
