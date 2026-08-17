import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import type {
  UiShellR71AbActionJournalEntry,
  UiShellR71AbContextId,
  UiShellR71AbDefinition,
  UiShellR71AbFinalState,
  UiShellR71AbMode
} from "./ui-shell-r71-ab-capture-config";
import type { UiShellR71AbRealizedBrowserLaunchPolicy } from
  "./ui-shell-r71-ab-capture-environment";
import type { UiShellR71AbContextStabilityEvidence } from
  "./ui-shell-r71-ab-stability-observations";

export const UI_SHELL_R711_TRIGGER_ROUND_ID =
  "r-ui-shell-atlas-u4-r711-hard-corner-trigger-20260802";
export const UI_SHELL_R711_PROCESS_IDS = [
  "process-01",
  "process-02"
] as const;

export type UiShellR711ProcessId =
  (typeof UI_SHELL_R711_PROCESS_IDS)[number];
export type UiShellR711EmissionPhase = "warm" | "final";

export function resolveUiShellR71xTriggerRoundId(
  value: string | undefined
): string {
  const roundId = value?.trim() || UI_SHELL_R711_TRIGGER_ROUND_ID;
  invariant(
    /^r-ui-shell-atlas-u4-r7[0-9a-z-]+-trigger-[0-9]{8}$/u.test(roundId),
    `invalid R7.1.x trigger round id ${roundId}`
  );
  return roundId;
}

export interface UiShellR711EmissionInput {
  readonly phase: UiShellR711EmissionPhase;
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
}

export interface UiShellR711EmissionProof extends
  UiShellR711EmissionInput {
  readonly width: 1440;
  readonly height: 900;
  readonly decodedDifferingPixels: 0;
  readonly decodedMaxChannelDelta: 0;
}

export interface UiShellR711ContextInput {
  readonly contextId: UiShellR71AbContextId;
  readonly actionJournal: readonly UiShellR71AbActionJournalEntry[];
  readonly finalState: UiShellR71AbFinalState;
  readonly stability: UiShellR71AbContextStabilityEvidence;
  readonly emissions: readonly [
    UiShellR711EmissionInput,
    UiShellR711EmissionInput
  ];
}

export interface UiShellR711ContextProof extends
  Omit<UiShellR711ContextInput, "emissions"> {
  readonly emissions: readonly [
    UiShellR711EmissionProof,
    UiShellR711EmissionProof
  ];
}

export interface UiShellR711ProcessInput {
  readonly processId: UiShellR711ProcessId;
  readonly launchOrdinal: 1 | 2;
  readonly freshChromiumProcess: true;
  readonly browserLaunchPolicy: UiShellR71AbRealizedBrowserLaunchPolicy;
  readonly contexts: readonly UiShellR711ContextInput[];
}

export interface UiShellR711ProcessProof extends
  Omit<UiShellR711ProcessInput, "contexts"> {
  readonly contexts: readonly UiShellR711ContextProof[];
}

export interface UiShellR711SourceProof {
  readonly mode: UiShellR71AbMode;
  readonly query: string;
  readonly processCount: 2;
  readonly freshContextCount: 8;
  readonly rawEmissionCount: 16;
  readonly singleRawSha256: string;
  readonly uniqueRawHashes: readonly [string];
  readonly decodedReference: "first-emission-precommitted";
  readonly decodedDifferingPixelsAcrossAllEmissions: 0;
  readonly decodedMaxChannelDeltaAcrossAllEmissions: 0;
  readonly processes: readonly UiShellR711ProcessProof[];
}

export function uiShellR711LongCatalogDefinition(
  definitions: readonly UiShellR71AbDefinition[]
): UiShellR71AbDefinition {
  const matches = definitions.filter((definition) =>
    definition.viewport.width === 1440 &&
    definition.viewport.height === 900 &&
    definition.intent === "long-catalog" &&
    definition.stratum === "matched-state" &&
    !definition.inspectorAction &&
    definition.catalogAction === "long"
  );
  invariant(matches.length === 1, "R7.1.1 long-catalog scene is ambiguous");
  return matches[0]!;
}

export async function verifyUiShellR711SourceProof(
  stagingRoot: string,
  mode: UiShellR71AbMode,
  query: string,
  inputs: readonly UiShellR711ProcessInput[]
): Promise<UiShellR711SourceProof> {
  invariant(inputs.length === 2, `${mode}: requires two browser processes`);
  invariant(
    JSON.stringify(inputs.map(({ processId }) => processId)) ===
      JSON.stringify(UI_SHELL_R711_PROCESS_IDS),
    `${mode}: browser process identities/order differ`
  );
  const contexts = inputs.flatMap(({ contexts }) => contexts);
  invariant(contexts.length === 8, `${mode}: requires eight fresh contexts`);
  for (const process of inputs) {
    invariant(
      process.contexts.length === 4 &&
        new Set(process.contexts.map(({ contextId }) => contextId)).size === 4,
      `${mode}/${process.processId}: four distinct contexts required`
    );
  }
  const emissions = contexts.flatMap(({ emissions }) => emissions);
  invariant(emissions.length === 16, `${mode}: requires 16 raw emissions`);
  const uniqueRawHashes = new Set(emissions.map(({ sha256 }) => sha256));
  invariant(uniqueRawHashes.size === 1, `${mode}: raw emission hashes differ`);
  const reference = PNG.sync.read(await readFile(
    path.join(stagingRoot, emissions[0]!.file)
  ), { checkCRC: true });
  invariant(
    reference.width === 1440 && reference.height === 900,
    `${mode}: trigger reference dimensions differ`
  );
  const verifiedProcesses: UiShellR711ProcessProof[] = [];
  for (const process of inputs) {
    const verifiedContexts: UiShellR711ContextProof[] = [];
    for (const context of process.contexts) {
      assertContextContract(mode, context);
      const verified = [] as UiShellR711EmissionProof[];
      for (const emission of context.emissions) {
        const bytes = await readFile(path.join(stagingRoot, emission.file));
        invariant(sha256(bytes) === emission.sha256, `${emission.file}: hash differs`);
        const decoded = PNG.sync.read(bytes, { checkCRC: true });
        const difference = decodedDifference(reference, decoded);
        invariant(
          difference.pixels === 0 && difference.maxChannelDelta === 0,
          `${mode}/${process.processId}/${context.contextId}/${emission.phase}: decoded pixels differ`
        );
        verified.push({
          ...emission,
          width: 1440,
          height: 900,
          decodedDifferingPixels: 0,
          decodedMaxChannelDelta: 0
        });
      }
      verifiedContexts.push({
        ...context,
        emissions: asPair(verified)
      });
    }
    verifiedProcesses.push({ ...process, contexts: verifiedContexts });
  }
  return {
    mode,
    query,
    processCount: 2,
    freshContextCount: 8,
    rawEmissionCount: 16,
    singleRawSha256: [...uniqueRawHashes][0]!,
    uniqueRawHashes: [[...uniqueRawHashes][0]!],
    decodedReference: "first-emission-precommitted",
    decodedDifferingPixelsAcrossAllEmissions: 0,
    decodedMaxChannelDeltaAcrossAllEmissions: 0,
    processes: verifiedProcesses
  };
}

function assertContextContract(
  mode: UiShellR71AbMode,
  context: UiShellR711ContextInput
): void {
  invariant(
    JSON.stringify(context.actionJournal.map(({ action }) => action)) ===
      JSON.stringify(["resume-production-fixture", "open-build-catalog"]),
    `${mode}/${context.contextId}: real long-catalog actions differ`
  );
  invariant(
    context.finalState.catalogOpen &&
      context.finalState.catalogLevel === "categories" &&
      !context.finalState.inspectorOpen,
    `${mode}/${context.contextId}: long-catalog final state differs`
  );
  invariant(
    context.emissions[0].phase === "warm" &&
      context.emissions[1].phase === "final" &&
      context.emissions[0].sha256 === context.emissions[1].sha256,
    `${mode}/${context.contextId}: warm/final raw identity differs`
  );
  invariant(
    context.stability.renderObservations.every((observation) =>
      observation.toolDockDescendantHoverCount === 0 &&
      observation.transforms.catalogToggle === "none" &&
      observation.transforms.rotateButton === "none" &&
      Object.values(observation.hardCornerBorderRadii).every(
        (radius) => radius === "0px"
      )
    ),
    `${mode}/${context.contextId}: hard-corner trigger evidence differs`
  );
}

function decodedDifference(first: PNG, second: PNG): {
  readonly pixels: number;
  readonly maxChannelDelta: number;
} {
  invariant(
    first.width === second.width && first.height === second.height,
    "decoded PNG dimensions differ"
  );
  let pixels = 0;
  let maxChannelDelta = 0;
  for (let offset = 0; offset < first.data.length; offset += 4) {
    let pixelDiffers = false;
    for (let channel = 0; channel < 4; channel += 1) {
      const delta = Math.abs(
        first.data[offset + channel]! - second.data[offset + channel]!
      );
      pixelDiffers ||= delta > 0;
      maxChannelDelta = Math.max(maxChannelDelta, delta);
    }
    if (pixelDiffers) pixels += 1;
  }
  return { pixels, maxChannelDelta };
}

function asPair<T>(values: readonly T[]): readonly [T, T] {
  invariant(values.length === 2, "emission pair required");
  return [values[0]!, values[1]!];
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
