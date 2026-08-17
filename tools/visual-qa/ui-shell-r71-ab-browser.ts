import type { Browser } from "@playwright/test";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R71_AB_CONTEXT_IDS,
  type UiShellR71AbCaptureRecord,
  type UiShellR71AbDefinition,
  type UiShellR71AbMode
} from "./ui-shell-r71-ab-capture-config";
import {
  captureUiShellR71AbContext,
  type UiShellR71AbContextCapture
} from "./ui-shell-r71-ab-context-capture";

export {
  captureUiShellR71AbContext,
  type UiShellR71AbCaptureCore,
  type UiShellR71AbContextCapture
} from "./ui-shell-r71-ab-context-capture";
export {
  uiShellR71AbFixtureAuthority,
  type UiShellR71AbFixtureAuthority
} from "./ui-shell-r71-ab-fixture-authority";

export async function captureUiShellR71AbStableDefinition(
  browser: Browser,
  origin: string,
  stagingRoot: string,
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition
): Promise<UiShellR71AbCaptureRecord> {
  const samples: UiShellR71AbContextCapture[] = [];
  for (const contextId of UI_SHELL_R71_AB_CONTEXT_IDS) {
    const contextRoot = path.join(
      stagingRoot,
      ".contexts",
      mode,
      definition.pairId,
      contextId
    );
    await mkdir(contextRoot, { recursive: true });
    samples.push(await captureUiShellR71AbContext(
      browser,
      origin,
      contextRoot,
      mode,
      definition,
      contextId
    ));
  }
  const canonical = samples[0];
  invariant(
    canonical?.contextId === "context-01",
    `${mode}/${definition.pairId}: context-01 was not precommitted canonical`
  );
  invariant(
    samples.every((sample) =>
      sample.warmSha256 === canonical.finalSha256 &&
      sample.finalSha256 === canonical.finalSha256
    ),
    `${mode}/${definition.pairId}: four context warm/final raw PNG hashes differ (${samples.map((sample) => `${sample.contextId}:warm=${sample.warmSha256},final=${sample.finalSha256}`).join("; ")})`
  );
  const canonicalState = stableCaptureState(canonical);
  invariant(
    samples.every((sample) => stableCaptureState(sample) === canonicalState),
    `${mode}/${definition.pairId}: context DOM/action evidence differs`
  );
  const canonicalStability = JSON.stringify(canonical.stability);
  invariant(
    samples.every((sample) =>
      JSON.stringify(sample.stability) === canonicalStability
    ),
    `${mode}/${definition.pairId}: four-context focus/font/barrier/hover/edge evidence differs`
  );
  await copyFile(
    canonical.outputPath,
    path.join(stagingRoot, mode, definition.filename)
  );
  return {
    ...canonical.capture,
    file: path.posix.join(mode, definition.filename),
    reproducibility: {
      contexts: 4,
      canonicalContext: "context-01",
      selection: "precommitted-context-01",
      policy: "all-context-warm-final-raw-exact",
      uniqueHashes: [canonical.finalSha256],
      samples: samples.map(
        ({ contextId, warmSha256, finalSha256, stability }) => ({
          contextId,
          warmSha256,
          finalSha256,
          stability
        })
      )
    }
  };
}

function stableCaptureState(sample: UiShellR71AbContextCapture): string {
  const { sha256: _sha256, ...state } = sample.capture;
  return JSON.stringify(state);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
