import type { RuntimeStatistics } from "./runtime-statistics";

export const FRAME_P95_BUDGET_MS = 25;
export const INPUT_P95_BUDGET_MS = 100;
export const INPUT_MAX_BUDGET_MS = 150;
export const LONG_TASK_HARD_MS = 100;
export const CALIBRATION_MINIMUM_SAMPLES = 30;

export type RuntimeBenchmarkProfile =
  | "hardware-player"
  | "software-headless-stress";

export type RuntimeBenchmarkStatus =
  | "passed"
  | "failed"
  | "invalid-environment";

export interface RuntimeGraphicsEnvironment {
  readonly browserVersion: string;
  readonly headless: boolean;
  readonly device: string | null;
  readonly vendor: string | null;
  readonly driverVersion: string | null;
  readonly displayType: string | null;
  readonly glRenderer: string | null;
  readonly gpuCompositing: string | null;
  readonly webgl: string | null;
  readonly hardwareAccelerated: boolean;
  readonly softwareRendering: boolean;
}

export interface RuntimeCalibration {
  readonly blank: RuntimeStatistics;
  readonly paused: RuntimeStatistics;
}

export interface RuntimeEnvironmentValidation {
  readonly valid: boolean;
  readonly reasons: readonly string[];
}

export interface RuntimeGateInput {
  readonly environment: RuntimeEnvironmentValidation;
  readonly frame: RuntimeStatistics;
  readonly input: RuntimeStatistics;
  readonly longTask: RuntimeStatistics | null;
  readonly pageErrors: readonly string[];
  readonly integrityPassed: boolean;
}

export function parseRuntimeProfile(
  value: string | undefined
): RuntimeBenchmarkProfile {
  const profile = value ?? "hardware-player";
  if (
    profile !== "hardware-player" &&
    profile !== "software-headless-stress"
  ) {
    throw new Error(
      "FLUXLOOM_RUNTIME_PROFILE must be hardware-player or software-headless-stress"
    );
  }
  return profile;
}

export function runtimeProfileHeadless(
  profile: RuntimeBenchmarkProfile
): boolean {
  return profile === "software-headless-stress";
}

export function validateRuntimeEnvironment(
  profile: RuntimeBenchmarkProfile,
  graphics: RuntimeGraphicsEnvironment,
  calibration: RuntimeCalibration
): RuntimeEnvironmentValidation {
  const reasons: string[] = [];
  if (profile === "hardware-player") {
    if (graphics.headless) {
      reasons.push("hardware-player profile must run headed");
    }
    if (!graphics.hardwareAccelerated) {
      reasons.push(
        "hardware-player profile requires hardware-accelerated WebGL and GPU compositing"
      );
    }
  } else {
    if (!graphics.headless) {
      reasons.push("software-headless-stress profile must run headless");
    }
    if (!graphics.softwareRendering) {
      reasons.push(
        "software-headless-stress profile requires an identified software renderer"
      );
    }
  }
  validateCalibration("blank", calibration.blank, reasons);
  validateCalibration("paused", calibration.paused, reasons);
  return {
    valid: reasons.length === 0,
    reasons
  };
}

export function evaluateRuntimeGate(
  input: RuntimeGateInput
): RuntimeBenchmarkStatus {
  if (!input.environment.valid) return "invalid-environment";
  if (
    input.frame.p95Ms > FRAME_P95_BUDGET_MS ||
    input.input.p95Ms > INPUT_P95_BUDGET_MS ||
    input.input.maxMs > INPUT_MAX_BUDGET_MS ||
    (input.longTask?.maxMs ?? 0) > LONG_TASK_HARD_MS ||
    input.pageErrors.length > 0 ||
    !input.integrityPassed
  ) {
    return "failed";
  }
  return "passed";
}

function validateCalibration(
  name: "blank" | "paused",
  sample: RuntimeStatistics,
  reasons: string[]
): void {
  if (sample.samples < CALIBRATION_MINIMUM_SAMPLES) {
    reasons.push(
      `${name} calibration produced ${sample.samples} samples; expected at least ${CALIBRATION_MINIMUM_SAMPLES}`
    );
  }
  if (sample.p95Ms > FRAME_P95_BUDGET_MS) {
    reasons.push(
      `${name} calibration frame p95 ${sample.p95Ms} ms exceeds ${FRAME_P95_BUDGET_MS} ms`
    );
  }
}
