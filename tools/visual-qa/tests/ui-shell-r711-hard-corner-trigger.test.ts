import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import { afterEach, describe, expect, it } from "vitest";
import {
  UI_SHELL_R71_AB_CONTEXT_IDS,
  UI_SHELL_R71_AB_DEFINITIONS
} from "../ui-shell-r71-ab-capture-config";
import { realizeUiShellR71AbBrowserLaunchPolicy } from
  "../ui-shell-r71-ab-capture-environment";
import {
  UI_SHELL_R711_PROCESS_IDS,
  type UiShellR711ProcessInput,
  resolveUiShellR71xTriggerRoundId,
  uiShellR711LongCatalogDefinition,
  verifyUiShellR711SourceProof
} from "../ui-shell-r711-hard-corner-contract";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) =>
    rm(root, { recursive: true, force: true })
  ));
});

describe("R7.1.1 hard-corner trigger proof", () => {
  it("accepts a fresh R7.1.x output id and rejects path traversal", () => {
    expect(resolveUiShellR71xTriggerRoundId(
      "r-ui-shell-atlas-u4-r712-hard-edge-trigger-20260802"
    )).toBe("r-ui-shell-atlas-u4-r712-hard-edge-trigger-20260802");
    expect(() => resolveUiShellR71xTriggerRoundId("../overwrite"))
      .toThrow(/invalid R7\.1\.x trigger round id/u);
  });

  it("locks the real 1440 long-catalog scene", () => {
    expect(uiShellR711LongCatalogDefinition(
      UI_SHELL_R71_AB_DEFINITIONS
    )).toMatchObject({
      pairId: "1440x900--02--long-catalog",
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      stratum: "matched-state",
      inspectorAction: false,
      catalogAction: "long"
    });
  });

  it("authenticates 16 raw and decoded-exact emissions per source", async () => {
    const root = await temporaryRoot();
    const bytes = PNG.sync.write(new PNG({ width: 1440, height: 900 }));
    const inputs = await writeProcessInputs(root, bytes);
    const proof = await verifyUiShellR711SourceProof(
      root,
      "baseline",
      "/?visual-qa=1&ui-shell=atlas-v2",
      inputs
    );
    expect(proof).toMatchObject({
      processCount: 2,
      freshContextCount: 8,
      rawEmissionCount: 16,
      uniqueRawHashes: [sha256(bytes)],
      decodedDifferingPixelsAcrossAllEmissions: 0,
      decodedMaxChannelDeltaAcrossAllEmissions: 0
    });
  });

  it("fails closed when one emission hash differs", async () => {
    const root = await temporaryRoot();
    const bytes = PNG.sync.write(new PNG({ width: 1440, height: 900 }));
    const inputs = await writeProcessInputs(root, bytes);
    const context = inputs[1]!.contexts[3]!;
    const forged = [
      inputs[0]!,
      {
        ...inputs[1]!,
        contexts: [
          ...inputs[1]!.contexts.slice(0, 3),
          {
            ...context,
            emissions: [
              context.emissions[0],
              { ...context.emissions[1], sha256: "f".repeat(64) }
            ]
          }
        ]
      }
    ] as const;
    await expect(verifyUiShellR711SourceProof(
      root,
      "baseline",
      "/?visual-qa=1&ui-shell=atlas-v2",
      forged
    )).rejects.toThrow(/raw emission hashes differ/u);
  });
});

async function writeProcessInputs(
  root: string,
  bytes: Buffer
): Promise<UiShellR711ProcessInput[]> {
  const hash = sha256(bytes);
  const processes: UiShellR711ProcessInput[] = [];
  for (const [processIndex, processId] of UI_SHELL_R711_PROCESS_IDS.entries()) {
    const contexts = [];
    for (const contextId of UI_SHELL_R71_AB_CONTEXT_IDS) {
      const relative = path.posix.join(
        "emissions",
        "baseline",
        processId,
        contextId
      );
      await mkdir(path.join(root, relative), { recursive: true });
      await Promise.all(["warm", "final"].map((phase) =>
        writeFile(path.join(root, relative, `${phase}.png`), bytes)
      ));
      contexts.push({
        contextId,
        actionJournal: [
          { action: "resume-production-fixture" },
          { action: "open-build-catalog" }
        ],
        finalState: {
          catalogOpen: true,
          catalogLevel: "categories",
          inspectorOpen: false
        },
        stability: fakeStability(),
        emissions: [
          {
            phase: "warm",
            file: `${relative}/warm.png`,
            sha256: hash,
            bytes: bytes.length
          },
          {
            phase: "final",
            file: `${relative}/final.png`,
            sha256: hash,
            bytes: bytes.length
          }
        ]
      });
    }
    processes.push({
      processId,
      launchOrdinal: (processIndex + 1) as 1 | 2,
      freshChromiumProcess: true,
      browserLaunchPolicy: realizeUiShellR71AbBrowserLaunchPolicy(
        "test-browser"
      ),
      contexts
    } as unknown as UiShellR711ProcessInput);
  }
  return processes;
}

function fakeStability() {
  const render = {
    toolDockDescendantHoverCount: 0,
    transforms: { catalogToggle: "none", rotateButton: "none" },
    hardCornerBorderRadii: {
      brandSigil: "0px",
      catalogToggle: "0px",
      toolButton: "0px",
      rotateButton: "0px"
    }
  };
  return { renderObservations: [render, render, render] };
}

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "r711-trigger-"));
  roots.push(root);
  return root;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
