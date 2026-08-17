import type { MvpGateEvidence } from "./mvp-era-transition-contract";
import type { RequirementObservation } from "./mvp-evidence-assertions";
import { sameEvents } from "./mvp-event-evidence";

export function evaluatePerformance(
  observation: RequirementObservation,
  evidence: MvpGateEvidence
): void {
  if (evidence.performance.proxyOnly) {
    observation.missing.push("representative MVP performance fixture (proxy-only samples cannot PASS)");
    return;
  }
  evaluateWebEnvironment(observation, evidence.web.environment);
  evaluateSim(observation, evidence.performance.sim);
  evaluateBrowser(observation, evidence.performance.browser);
  evaluatePixi(observation, evidence.performance.pixi);
  evaluateInstrumentationParity(
    observation,
    evidence.performance.instrumentationParity
  );
  evaluateMemory(observation, evidence.performance.memory);
}

function evaluateSim(
  observation: RequirementObservation,
  sim: MvpGateEvidence["performance"]["sim"]
): void {
  if (sim.coverage === "missing") {
    observation.missing.push("20 UPS simulation performance evidence");
    return;
  }
  expectMeasured(observation, [
    [sim.simUps, "sim UPS"],
    [sim.simTickAvgMs, "sim tick avg"],
    [sim.simTickP50Ms, "sim tick p50"],
    [sim.simTickP95Ms, "sim tick p95"],
    [sim.simTickP99Ms, "sim tick p99"],
    [sim.simTickMaxMs, "sim tick max"],
    [sim.simWarmupSamples, "sim warmup samples"],
    [sim.simSamples, "sim samples"],
    [sim.commandCount, "sim command count"],
    [sim.eventCount, "sim event count"]
  ]);
  if (sim.simUps !== null && sim.simUps !== 20) observation.violations.push(`sim UPS=${sim.simUps} expected=20`);
  if (sim.simTickP95Ms !== null && sim.simTickP95Ms >= 50) observation.violations.push(`sim tick p95=${sim.simTickP95Ms}ms exceeds <50ms`);
}

function evaluateBrowser(
  observation: RequirementObservation,
  browser: MvpGateEvidence["performance"]["browser"]
): void {
  if (browser.coverage === "missing") {
    observation.missing.push("headed browser frame/input/Long Task performance evidence");
    return;
  }
  if (browser.frameP95Ms === null) observation.missing.push("frame p95");
  else if (browser.frameP95Ms > 25) observation.violations.push(`frame p95=${browser.frameP95Ms}ms exceeds 25ms`);
  if (browser.repeatedFrameOver50Ms === null) observation.missing.push("repeated >50ms frame count");
  else if (browser.repeatedFrameOver50Ms > 0) observation.violations.push("repeated >50ms frames block the browser gate");
  if (browser.longTaskOver100Ms === null) observation.missing.push(">100ms Long Task count");
  else if (browser.longTaskOver100Ms > 0 && !browser.longTaskCausalLayer) observation.missing.push(">100ms Long Task causal layer");
  else if (
    browser.longTaskOver100Ms > 0 &&
    (browser.longTaskCausalLayer === "sim" ||
      browser.longTaskCausalLayer === "domain" ||
      browser.longTaskCausalLayer === "authoritative-update")
  ) {
    observation.violations.push(">100ms Long Task is caused by authoritative simulation/domain update");
  }
  const input = browser.inputLatencyP95ByPath;
  if (input === null) {
    observation.missing.push("input p95 by out-of-bounds/inspect/confirm/skip/reduced paths");
  } else {
    for (const path of ["out-of-bounds", "inspect", "confirm", "skip", "reduced-motion"]) {
      const latency = input[path];
      if (latency === undefined) observation.missing.push(`input path=${path}`);
      else if (latency > 150) observation.violations.push(`input path=${path} exceeds 150ms`);
      else if (latency > 100) observation.violations.push(`input path=${path} p95 exceeds 100ms`);
    }
  }
  const maxInput = browser.inputLatencyMaxByPath;
  if (maxInput === null) {
    observation.missing.push("input max by out-of-bounds/inspect/confirm/skip/reduced paths");
  } else {
    for (const path of ["out-of-bounds", "inspect", "confirm", "skip", "reduced-motion"]) {
      const latency = maxInput[path];
      if (latency === undefined) observation.missing.push(`input max path=${path}`);
      else if (latency > 150) observation.violations.push(`input max path=${path} exceeds 150ms`);
    }
  }
}

function evaluatePixi(
  observation: RequirementObservation,
  pixi: MvpGateEvidence["performance"]["pixi"]
): void {
  if (pixi.coverage === "missing") {
    observation.missing.push(
      "Pixi presentation update/render, draw calls, visible objects, texture pages/load and GPU memory evidence"
    );
    return;
  }
  if (pixi.sampleCount === null) observation.missing.push("Pixi sample count");
  else if (!Number.isFinite(pixi.sampleCount) || pixi.sampleCount <= 0) {
    observation.violations.push("Pixi sample count must be finite and >0");
  }
  if (!pixi.provenance) observation.missing.push("Pixi measurement provenance");
  expectMeasured(observation, [
    [pixi.updateP95Ms, "Pixi update p95"],
    [pixi.renderP95Ms, "Pixi render p95"],
    [pixi.drawCallsP95, "Pixi draw calls p95"],
    [pixi.visibleObjectsP95, "Pixi visible objects p95"],
    [pixi.texturePagesP95, "Pixi texture pages p95"],
    [pixi.textureLoadTimeP95Ms, "Pixi texture load time p95"],
    [pixi.estimatedGpuMemoryBytesP95, "estimated GPU memory p95"]
  ]);
  for (const [value, label] of [
    [pixi.updateP95Ms, "Pixi update p95"],
    [pixi.renderP95Ms, "Pixi render p95"],
    [pixi.drawCallsP95, "Pixi draw calls p95"],
    [pixi.visibleObjectsP95, "Pixi visible objects p95"],
    [pixi.texturePagesP95, "Pixi texture pages p95"],
    [pixi.textureLoadTimeP95Ms, "Pixi texture load time p95"],
    [pixi.estimatedGpuMemoryBytesP95, "estimated GPU memory p95"]
  ] as const) {
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      observation.violations.push(`${label} must be finite and non-negative`);
    }
  }
}

function evaluateInstrumentationParity(
  observation: RequirementObservation,
  parity: MvpGateEvidence["performance"]["instrumentationParity"]
): void {
  if (parity.coverage === "missing") {
    observation.missing.push(
      "instrumentation on/off same-seed command parity evidence"
    );
    return;
  }
  if (parity.sampleCount === null) observation.missing.push("instrumentation parity sample count");
  else if (!Number.isFinite(parity.sampleCount) || parity.sampleCount <= 0) {
    observation.violations.push("instrumentation parity sample count must be finite and >0");
  }
  if (!parity.provenance) observation.missing.push("instrumentation parity provenance");
  expectMeasured(observation, [
    [parity.seedOn, "instrumentation-on seed"],
    [parity.seedOff, "instrumentation-off seed"]
  ]);
  for (const [value, label] of [
    [parity.commandSequenceOn, "instrumentation-on command sequence"],
    [parity.commandSequenceOff, "instrumentation-off command sequence"],
    [parity.stateHashOn, "instrumentation-on state hash"],
    [parity.stateHashOff, "instrumentation-off state hash"]
  ] as const) {
    if (!value) observation.missing.push(label);
  }
  if (parity.eventsOn === null) observation.missing.push("instrumentation-on domain events");
  if (parity.eventsOff === null) observation.missing.push("instrumentation-off domain events");
  for (const [value, label] of [
    [parity.hashInputScopeOn, "instrumentation-on hash input scope"],
    [parity.hashInputScopeOff, "instrumentation-off hash input scope"],
    [parity.saveInputScopeOn, "instrumentation-on save input scope"],
    [parity.saveInputScopeOff, "instrumentation-off save input scope"]
  ] as const) {
    if (value === null) observation.missing.push(label);
    else if (value !== "authoritative-domain-only") {
      observation.violations.push(`${label} includes presentation/instrumentation data`);
    }
  }
  if (parity.seedOn !== null && parity.seedOff !== null && parity.seedOn !== parity.seedOff) {
    observation.violations.push("instrumentation changed the replay seed");
  }
  if (
    parity.commandSequenceOn !== null &&
    parity.commandSequenceOff !== null &&
    parity.commandSequenceOn !== parity.commandSequenceOff
  ) {
    observation.violations.push("instrumentation changed the command sequence");
  }
  if (
    parity.stateHashOn !== null &&
    parity.stateHashOff !== null &&
    parity.stateHashOn !== parity.stateHashOff
  ) {
    observation.violations.push("instrumentation changed the authoritative state hash");
  }
  if (
    parity.eventsOn !== null &&
    parity.eventsOff !== null &&
    !sameEvents(parity.eventsOn, parity.eventsOff)
  ) {
    observation.violations.push("instrumentation changed authoritative domain events");
  }
}

function evaluateWebEnvironment(
  observation: RequirementObservation,
  environment: MvpGateEvidence["web"]["environment"]
): void {
  if (environment === null) {
    observation.missing.push("browser/GPU/viewport/build environment metadata");
    return;
  }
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

function evaluateMemory(
  observation: RequirementObservation,
  memory: MvpGateEvidence["performance"]["memory"]
): void {
  if (memory.coverage === "missing") {
    observation.missing.push("10-minute heap/GC/Pixi/DOM/listener soak evidence");
    return;
  }
  expectMeasured(observation, [
    [memory.soakDurationMinutes, "memory soak duration"],
    [memory.heapBaselineBytes, "heap baseline"],
    [memory.heapPeakBytes, "heap peak"],
    [memory.heapEndBytes, "heap end"]
  ]);
  if (memory.soakDurationMinutes !== null && memory.soakDurationMinutes < 10) observation.missing.push("10-minute memory soak");
  for (const [value, label] of [
    [memory.gcObserved, "GC observation"],
    [memory.pixiPoolObserved, "Pixi object-pool observation"],
    [memory.textureCountObserved, "texture observation"],
    [memory.domNodeTrendObserved, "DOM trend observation"],
    [memory.listenerTrendObserved, "listener trend observation"],
    [memory.noContinuousLinearGrowth, "no continuous linear memory growth"]
  ] as const) {
    if (value === null) observation.missing.push(label);
    else if (label === "no continuous linear memory growth" && !value) observation.violations.push(label);
  }
}

function expectMeasured(
  observation: RequirementObservation,
  values: readonly (readonly [number | null, string])[]
): void {
  for (const [value, label] of values) {
    if (value === null) observation.missing.push(label);
  }
}
