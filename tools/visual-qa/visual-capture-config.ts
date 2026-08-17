export interface VisualCaptureVariant {
  readonly id: string;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: number;
  readonly zoom: "min" | "default" | "max";
}

export const VISUAL_CAPTURE_VARIANTS = [
  {
    id: "desktop-zoom-050",
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    zoom: "min" as const
  },
  {
    id: "desktop-zoom-100",
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    zoom: "default" as const
  },
  {
    id: "desktop-zoom-180",
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    zoom: "max" as const
  },
  {
    id: "narrow-default",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    zoom: "default" as const
  }
] as const satisfies readonly VisualCaptureVariant[];

export const LIVING_WORKSHOP_CAPTURE_VARIANTS = [
  {
    id: "desktop-canonical",
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    zoom: "default" as const
  }
] as const satisfies readonly VisualCaptureVariant[];

export type VisualCaptureMachineArt =
  | "procedural"
  | "candidate-v0";
export type VisualCaptureExtractorArt =
  | "rotated-v0"
  | "turntable-v1"
  | "turntable-v2";
export type VisualCaptureSpecialistArt =
  | "rotated-v0"
  | "volumetric-v1";
export type VisualCapturePresentation =
  | "world-capture"
  | "living-workshop-capture";

export function capturePresentationFromEnvironment(
  value = process.env.FLUXLOOM_VISUAL_PRESENTATION ??
    "world-capture"
): VisualCapturePresentation {
  if (
    value !== "world-capture" &&
    value !== "living-workshop-capture"
  ) {
    throw new Error(
      "FLUXLOOM_VISUAL_PRESENTATION must be world-capture or living-workshop-capture"
    );
  }
  return value;
}

export function captureVariantsForPresentation(
  presentation: VisualCapturePresentation
): readonly VisualCaptureVariant[] {
  return presentation === "living-workshop-capture"
    ? LIVING_WORKSHOP_CAPTURE_VARIANTS
    : VISUAL_CAPTURE_VARIANTS;
}

export function machineArtFromEnvironment(): VisualCaptureMachineArt {
  const value =
    process.env.FLUXLOOM_MACHINE_ART ?? "procedural";
  if (value !== "procedural" && value !== "candidate-v0") {
    throw new Error(
      "FLUXLOOM_MACHINE_ART must be procedural or candidate-v0"
    );
  }
  return value;
}

export function machineArtQuery(
  machineArt: VisualCaptureMachineArt,
  extractorArt: VisualCaptureExtractorArt =
    extractorArtFromEnvironment(),
  specialistArt: VisualCaptureSpecialistArt =
    specialistArtFromEnvironment()
): string {
  const parameters: string[] = [];
  if (machineArt === "candidate-v0") {
    parameters.push("machine-art=candidate-v0");
    if (extractorArt !== "rotated-v0") {
      parameters.push(`extractor-art=${extractorArt}`);
    }
  }
  if (specialistArt !== "rotated-v0") {
    parameters.push(`specialist-art=${specialistArt}`);
  }
  return parameters.length > 0
    ? `&${parameters.join("&")}`
    : "";
}

export function extractorArtFromEnvironment(): VisualCaptureExtractorArt {
  const value =
    process.env.FLUXLOOM_EXTRACTOR_ART ?? "rotated-v0";
  if (
    value !== "rotated-v0" &&
    value !== "turntable-v1" &&
    value !== "turntable-v2"
  ) {
    throw new Error(
      "FLUXLOOM_EXTRACTOR_ART must be rotated-v0, turntable-v1, or turntable-v2"
    );
  }
  return value;
}

export function specialistArtFromEnvironment(): VisualCaptureSpecialistArt {
  const value =
    process.env.FLUXLOOM_SPECIALIST_ART ?? "rotated-v0";
  if (
    value !== "rotated-v0" &&
    value !== "volumetric-v1"
  ) {
    throw new Error(
      "FLUXLOOM_SPECIALIST_ART must be rotated-v0 or volumetric-v1"
    );
  }
  return value;
}
