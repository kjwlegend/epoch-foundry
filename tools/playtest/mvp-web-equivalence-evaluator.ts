import {
  MVP_EVENT_SEQUENCE,
  MVP_WEB_VARIANTS,
  type MvpGateEvidence,
  type MvpRequirementResult,
  type MvpWebVariantEvidence
} from "./mvp-era-transition-contract";
import { observeEventSequence, sameEvents } from "./mvp-event-evidence";
import { newObservation, requirementResult, sameStringSet } from "./mvp-evidence-assertions";

export function evaluateWeb(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const web = evidence.web;
  const observation = newObservation();
  if (web.coverage === "missing" || !web.browserAvailable) observation.missing.push("valid headed hardware-player browser run");
  if (web.environment === null) observation.missing.push("browser/GPU/viewport/build environment metadata");
  else observeEnvironment(observation, web.environment);
  if ((web.blankCalibrationSamples ?? 0) < 30) observation.missing.push("at least 30 blank calibration samples");
  if ((web.pausedCalibrationSamples ?? 0) < 30) observation.missing.push("at least 30 paused calibration samples");
  const variants = new Map(web.variants.map((variant) => [variant.variant, variant]));
  for (const variantId of MVP_WEB_VARIANTS) {
    const variant = variants.get(variantId);
    if (!variant) {
      observation.missing.push(`Web variant=${variantId}`);
      continue;
    }
    evaluateVariant(observation, variant);
  }
  const measuredVariants = MVP_WEB_VARIANTS.map((id) => variants.get(id)).filter(
    (variant): variant is MvpWebVariantEvidence => variant !== undefined
  );
  if (measuredVariants.length === MVP_WEB_VARIANTS.length) {
    const first = measuredVariants[0];
    if (!first) {
      observation.missing.push("Web variant baseline for equivalence comparison");
      return requirementResult(
        "REQ-V5-MVP-006",
        evidence,
        observation,
        "Web five-variant domain equivalence, visual/accessibility matrix and input latency"
      );
    }
    for (const variant of measuredVariants.slice(1)) {
      if (variant.domainStateHash !== first.domainStateHash) observation.violations.push(`Web domain hash differs for ${variant.variant}`);
      if (!sameEvents(variant.eventSequence, first.eventSequence)) observation.violations.push(`Web event order differs for ${variant.variant}`);
      if (!sameStringSet(variant.capabilityIds, first.capabilityIds)) observation.violations.push(`Web capability result differs for ${variant.variant}`);
      if (!sameStringSet(variant.objectiveIds, first.objectiveIds)) observation.violations.push(`Web objective result differs for ${variant.variant}`);
    }
  }
  evaluateAudio(observation, web.audio);
  return requirementResult(
    "REQ-V5-MVP-006",
    evidence,
    observation,
    "Web five-variant domain equivalence, visual/accessibility matrix and input latency"
  );
}

function evaluateVariant(
  observation: ReturnType<typeof newObservation>,
  variant: MvpWebVariantEvidence
): void {
  if (!variant.available) {
    observation.missing.push(`available Web variant=${variant.variant}`);
    return;
  }
  if (!variant.domainStateHash) observation.missing.push(`${variant.variant} domain state hash`);
  observeEventSequence(observation, variant.eventSequence, `Web ${variant.variant}`);
  if (variant.transitionDurationMs === null) observation.missing.push(`${variant.variant} transition duration`);
  else if (variant.transitionDurationMs > 1_500) observation.violations.push(`${variant.variant} transition exceeds 1.5s`);
  if (variant.transitionIncludedInSave === null) observation.missing.push(`${variant.variant} transition save exclusion`);
  else if (variant.transitionIncludedInSave) observation.violations.push(`${variant.variant} transition progress entered save`);
  for (const scale of [0.5, 1, 1.8]) {
    if (!variant.zoomScales.includes(scale)) observation.missing.push(`${variant.variant} zoom=${scale}`);
  }
  if (variant.colorVisionModes.length === 0) observation.missing.push(`${variant.variant} color-vision checks`);
  if (!variant.keyboardVerified) observation.missing.push(`${variant.variant} keyboard path`);
  if (!variant.narrowScreenVerified) observation.missing.push(`${variant.variant} narrow-screen path`);
  if (!variant.reducedMotionVerified) observation.missing.push(`${variant.variant} reduced-motion path`);
  if (!variant.stableStateAnchor) observation.missing.push(`${variant.variant} stable state anchor`);
  if (!variant.notReadyCannotContinue) observation.missing.push(`${variant.variant} not-ready continue guard`);
  if (!variant.completionShowsAllConditions) observation.missing.push(`${variant.variant} completion conditions summary`);
  if (!variant.insideLowSalience) observation.missing.push(`${variant.variant} inside-world low-salience feedback`);
  if (!variant.outsideAlertHasRecoveryAction) observation.missing.push(`${variant.variant} outside alert recovery action`);
  if (!variant.unknownIdRedacted) observation.missing.push(`${variant.variant} unknown-ID redaction`);
  if (variant.inputFeedbackP95Ms === null) observation.missing.push(`${variant.variant} input p95`);
  else if (variant.inputFeedbackP95Ms > 100) observation.violations.push(`${variant.variant} input p95 exceeds 100ms`);
  if (variant.inputFeedbackMaxMs === null) observation.missing.push(`${variant.variant} input max`);
  else if (variant.inputFeedbackMaxMs > 150) observation.violations.push(`${variant.variant} input exceeds 150ms`);
  if (variant.eventSequence.length !== MVP_EVENT_SEQUENCE.length) observation.missing.push(`${variant.variant} exact event sequence`);
}

function evaluateAudio(
  observation: ReturnType<typeof newObservation>,
  audio: MvpGateEvidence["web"]["audio"]
): void {
  const noThrowFields = [
    [audio.factoryNoThrow, "audio factory"],
    [audio.handleEventsNoThrow, "audio handleEvents"],
    [audio.contextNoThrow, "audio context"],
    [audio.nodeNoThrow, "audio node"],
    [audio.connectNoThrow, "audio connect"],
    [audio.startNoThrow, "audio start"],
    [audio.resumeNoThrow, "audio resume"],
    [audio.closeNoThrow, "audio close"]
  ] as const;
  if (audio.coverage === "missing") observation.missing.push("audio exception-safety probe");
  for (const [value, label] of noThrowFields) {
    if (value === null) observation.missing.push(label);
    else if (!value) observation.violations.push(`${label} threw`);
  }
  const behaviorFields = [
    [audio.mutePreferenceStableOnDeviceFailure, "mute preference under device failure"],
    [audio.frontierDrainPreservesProjection, "Frontier event drain projection"],
    [audio.frontierDrainPreservesTerminalState, "Frontier event drain terminal state"],
    [audio.nextFrameContinues, "next-frame continuation after Frontier drain"]
  ] as const;
  for (const [value, label] of behaviorFields) {
    if (value === null) observation.missing.push(label);
    else if (!value) observation.violations.push(`${label} failed`);
  }
}

function observeEnvironment(
  observation: ReturnType<typeof newObservation>,
  environment: NonNullable<MvpGateEvidence["web"]["environment"]>
): void {
  for (const [value, label] of [
    [environment.browser, "browser"],
    [environment.browserVersion, "browser version"],
    [environment.gpu, "GPU"],
    [environment.angle, "ANGLE"],
    [environment.webgl, "WebGL"],
    [environment.compositing, "compositing"],
    [environment.buildCommit, "build commit"]
  ] as const) {
    if (!value) observation.missing.push(`environment ${label}`);
  }
  if (!environment.headed) observation.missing.push("headed browser");
  if (!environment.viewport || environment.viewport.width <= 0 || environment.viewport.height <= 0) observation.missing.push("viewport");
  if (environment.deviceScaleFactor === null || environment.deviceScaleFactor <= 0) observation.missing.push("device scale factor");
  if (environment.refreshRateHz === null || environment.refreshRateHz <= 0) observation.missing.push("refresh rate");
}
