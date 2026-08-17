import { describe, expect, it } from "vitest";
import type { RuntimeStatistics } from "../runtime-statistics";
import {
  evaluateRuntimeGate,
  parseRuntimeProfile,
  validateRuntimeEnvironment,
  type RuntimeGraphicsEnvironment
} from "../runtime-profile";

const passingStatistics: RuntimeStatistics = {
  samples: 120,
  p50Ms: 8.3,
  p95Ms: 16.7,
  maxMs: 25
};

const hardwareGraphics: RuntimeGraphicsEnvironment = {
  browserVersion: "test",
  headless: false,
  device: "ANGLE Metal Renderer",
  vendor: "Apple",
  driverVersion: "test",
  displayType: "ANGLE_METAL",
  glRenderer: "ANGLE Metal Renderer",
  gpuCompositing: "enabled",
  webgl: "enabled",
  hardwareAccelerated: true,
  softwareRendering: false
};

const softwareGraphics: RuntimeGraphicsEnvironment = {
  ...hardwareGraphics,
  headless: true,
  device: "SwiftShader Device",
  vendor: "Google",
  displayType: "ANGLE_SWIFTSHADER",
  glRenderer: "SwiftShader",
  gpuCompositing: "disabled_software",
  webgl: "unavailable_software",
  hardwareAccelerated: false,
  softwareRendering: true
};

describe("runtime benchmark profile contract", () => {
  it("defaults to the hardware player profile and rejects unknown profiles", () => {
    expect(parseRuntimeProfile(undefined)).toBe("hardware-player");
    expect(parseRuntimeProfile("software-headless-stress")).toBe(
      "software-headless-stress"
    );
    expect(() => parseRuntimeProfile("legacy")).toThrow(
      /hardware-player or software-headless-stress/
    );
  });

  it("accepts only the graphics backend declared by each profile", () => {
    const calibration = {
      blank: passingStatistics,
      paused: passingStatistics
    };
    expect(
      validateRuntimeEnvironment(
        "hardware-player",
        hardwareGraphics,
        calibration
      )
    ).toEqual({ valid: true, reasons: [] });
    expect(
      validateRuntimeEnvironment(
        "software-headless-stress",
        softwareGraphics,
        calibration
      )
    ).toEqual({ valid: true, reasons: [] });
    expect(
      validateRuntimeEnvironment(
        "hardware-player",
        softwareGraphics,
        calibration
      )
    ).toMatchObject({ valid: false });
  });

  it("invalidates a runner whose blank or paused cadence cannot resolve the gate", () => {
    const result = validateRuntimeEnvironment(
      "hardware-player",
      hardwareGraphics,
      {
        blank: { ...passingStatistics, samples: 29 },
        paused: { ...passingStatistics, p95Ms: 25.01 }
      }
    );
    expect(result.valid).toBe(false);
    expect(result.reasons).toEqual([
      "blank calibration produced 29 samples; expected at least 30",
      "paused calibration frame p95 25.01 ms exceeds 25 ms"
    ]);
  });

  it("fails closed on invalid environments before evaluating otherwise passing metrics", () => {
    expect(
      evaluateRuntimeGate({
        environment: {
          valid: false,
          reasons: ["wrong backend"]
        },
        frame: passingStatistics,
        input: passingStatistics,
        longTask: null,
        pageErrors: [],
        integrityPassed: true
      })
    ).toBe("invalid-environment");
  });

  it("preserves the 25 ms frame p95 boundary", () => {
    const base = {
      environment: { valid: true, reasons: [] },
      input: {
        ...passingStatistics,
        p95Ms: 50,
        maxMs: 80
      },
      longTask: null,
      pageErrors: [] as string[],
      integrityPassed: true
    };
    expect(
      evaluateRuntimeGate({
        ...base,
        frame: { ...passingStatistics, p95Ms: 25 }
      })
    ).toBe("passed");
    expect(
      evaluateRuntimeGate({
        ...base,
        frame: { ...passingStatistics, p95Ms: 25.01 }
      })
    ).toBe("failed");
  });
});
