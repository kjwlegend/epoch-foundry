import { createHash } from "node:crypto";
import { UI_SHELL_R71_AB_CAPTURE_STABILITY } from
  "./ui-shell-r71-ab-capture-environment";
import { validateUiShellR71AbRenderEvidence } from
  "./ui-shell-r71-ab-render-evidence-validation";

const CHECKPOINT_STAGES = [
  "afterActions",
  "beforeWarm",
  "afterWarm",
  "afterFinal"
] as const;

export function validateUiShellR71AbContextStability(
  value: unknown,
  finalState: Record<string, unknown>,
  label: string
): string {
  const stability = exactRecord(value, [
    "pointer",
    "styleInstall",
    "barriers",
    "checkpoints",
    "renderObservations",
    "threeStageFinalStateDigestSha256"
  ], `${label}: stability evidence`);
  const expectedFinalStateDigest = digest(finalState);
  const expectedGeometryDigest = digest(
    exactRecord(finalState.geometry, [
      "status",
      "technology",
      "catalog",
      "inspector",
      "tutorial",
      "hint",
      "dock"
    ], `${label}: final-state geometry`)
  );
  const expectedActiveElement = text(
    finalState,
    "activeElement",
    `${label}: final state`
  );
  const expectedSemanticStateDigest = semanticDigest(finalState);

  const pointer = validatePointer(
    stability.pointer,
    expectedSemanticStateDigest,
    label
  );
  const style = validateStyleInstall(
    stability.styleInstall,
    expectedFinalStateDigest,
    expectedGeometryDigest,
    label
  );
  validateBarriers(stability.barriers, label);
  const checkpoints = validateCheckpoints(
    stability.checkpoints,
    expectedActiveElement,
    expectedFinalStateDigest,
    expectedGeometryDigest,
    label
  );
  validateUiShellR71AbRenderEvidence(
    stability.renderObservations,
    label
  );

  invariant(
    pointer.activeElementBefore === expectedActiveElement &&
      pointer.activeElementAfter === expectedActiveElement &&
      style.activeElementBefore === expectedActiveElement &&
      style.activeElementAfter === expectedActiveElement &&
      checkpoints.every(({ activeElement }) =>
        activeElement === expectedActiveElement
      ),
    `${label}: pointer, style, checkpoint, or final-state focus differs`
  );
  invariant(
    stability.threeStageFinalStateDigestSha256 ===
      expectedFinalStateDigest,
    `${label}: three-stage final-state digest differs`
  );
  return canonical(stability);
}

function validatePointer(
  value: unknown,
  semanticStateDigest: string,
  label: string
): { readonly activeElementBefore: string; readonly activeElementAfter: string } {
  const pointer = exactRecord(value, [
    "x",
    "y",
    "activeElementBefore",
    "activeElementAfter",
    "semanticStateDigestBefore",
    "semanticStateDigestAfter",
    "hitTarget"
  ], `${label}: neutral pointer`);
  const before = text(pointer, "activeElementBefore", label);
  const after = text(pointer, "activeElementAfter", label);
  invariant(
    pointer.x === 0 && pointer.y === 0 && before === after &&
      pointer.semanticStateDigestBefore === semanticStateDigest &&
      pointer.semanticStateDigestAfter === semanticStateDigest,
    `${label}: neutral pointer position, focus, or semantic state differs`
  );
  const target = exactRecord(pointer.hitTarget, [
    "descriptor",
    "tagName",
    "id",
    "className",
    "role"
  ], `${label}: neutral pointer hit target`);
  invariant(
    nonEmpty(target.descriptor) && nonEmpty(target.tagName) &&
      typeof target.id === "string" &&
      typeof target.className === "string" &&
      (target.role === null || typeof target.role === "string"),
    `${label}: neutral pointer hit target differs`
  );
  return { activeElementBefore: before, activeElementAfter: after };
}

function validateStyleInstall(
  value: unknown,
  finalStateDigest: string,
  geometryDigest: string,
  label: string
): { readonly activeElementBefore: string; readonly activeElementAfter: string } {
  const style = exactRecord(value, [
    "timing",
    "installedStyleCount",
    "installedStylesheetSha256",
    "activeElementBefore",
    "activeElementAfter",
    "finalStateDigestBefore",
    "finalStateDigestAfter",
    "geometryDigestBefore",
    "geometryDigestAfter"
  ], `${label}: stability stylesheet`);
  const before = text(style, "activeElementBefore", label);
  const after = text(style, "activeElementAfter", label);
  invariant(
    style.timing === "after-actions-and-neutral-pointer" &&
      style.installedStyleCount === 1 &&
      style.installedStylesheetSha256 ===
        UI_SHELL_R71_AB_CAPTURE_STABILITY.stylesheet.sha256 &&
      before === after &&
      style.finalStateDigestBefore === finalStateDigest &&
      style.finalStateDigestAfter === finalStateDigest &&
      style.geometryDigestBefore === geometryDigest &&
      style.geometryDigestAfter === geometryDigest,
    `${label}: stability stylesheet changed state, geometry, focus, or bytes`
  );
  return { activeElementBefore: before, activeElementAfter: after };
}

function validateBarriers(value: unknown, label: string): void {
  invariant(
    Array.isArray(value) && value.length === 2,
    `${label}: fixed barrier evidence differs`
  );
  const expected = ["beforeWarm", "betweenWarmFinal"] as const;
  value.forEach((entry, index) => {
    const barrier = exactRecord(entry, [
      "barrierId",
      "animationFrames",
      "fontsStatusBefore",
      "fontsStatusAfter"
    ], `${label}: barrier ${index + 1}`);
    invariant(
      barrier.barrierId === expected[index] &&
        barrier.animationFrames === 2 &&
        fontStatus(barrier.fontsStatusBefore) &&
        barrier.fontsStatusAfter === "loaded",
      `${label}: fixed barrier ${index + 1} differs`
    );
  });
}

function validateCheckpoints(
  value: unknown,
  activeElement: string,
  finalStateDigest: string,
  geometryDigest: string,
  label: string
): readonly Record<string, unknown>[] {
  invariant(
    Array.isArray(value) && value.length === CHECKPOINT_STAGES.length,
    `${label}: checkpoint evidence differs`
  );
  const checkpoints = value.map((entry, index) => {
    const checkpoint = exactRecord(entry, [
      "stage",
      "activeElement",
      "fontsStatus",
      "finalStateDigestSha256",
      "geometryDigestSha256"
    ], `${label}: checkpoint ${index + 1}`);
    invariant(
      checkpoint.stage === CHECKPOINT_STAGES[index] &&
        checkpoint.activeElement === activeElement &&
        fontStatus(checkpoint.fontsStatus) &&
        checkpoint.finalStateDigestSha256 === finalStateDigest &&
        checkpoint.geometryDigestSha256 === geometryDigest,
      `${label}: checkpoint ${CHECKPOINT_STAGES[index]} differs`
    );
    if (index > 0) {
      invariant(
        checkpoint.fontsStatus === "loaded",
        `${label}: three-stage fonts are not loaded`
      );
    }
    return checkpoint;
  });
  invariant(
    new Set(checkpoints.slice(1).map((checkpoint) =>
      `${checkpoint.activeElement}:${checkpoint.finalStateDigestSha256}`
    )).size === 1,
    `${label}: beforeWarm/afterWarm/afterFinal focus or state differs`
  );
  return checkpoints;
}

function exactRecord(
  value: unknown,
  keys: readonly string[],
  label: string
): Record<string, unknown> {
  invariant(isRecord(value), `${label} must be an object`);
  invariant(
    canonical(Object.keys(value).sort()) === canonical([...keys].sort()),
    `${label} fields differ`
  );
  return value;
}

function text(
  value: Record<string, unknown>,
  key: string,
  label: string
): string {
  const result = value[key];
  invariant(nonEmpty(result), `${label}: ${key} must be text`);
  return result;
}

function digest(value: unknown): string {
  return createHash("sha256")
    .update(Buffer.from(JSON.stringify(value)))
    .digest("hex");
}

function semanticDigest(state: Record<string, unknown>): string {
  const {
    geometry: _geometry,
    toolDockCenterErrorPx: _toolDockCenterErrorPx,
    ...semanticState
  } = state;
  return digest(semanticState);
}

function fontStatus(value: unknown): boolean {
  return value === "loading" || value === "loaded";
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) =>
      `${JSON.stringify(key)}:${canonical(value[key])}`
    ).join(",")}}`;
  }
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
