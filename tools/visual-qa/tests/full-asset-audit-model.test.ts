import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  collectFullAssetAudit,
  classifyAssetArea,
  classifyAssetFamily,
  classifyAssetRole
} from "../full-asset-audit-model";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("full asset audit classification", () => {
  it("keeps runtime atlases distinct from concepts and QA derivatives", () => {
    expect(
      classifyAssetRole(
        "assets/generated/atlases/world-surface-completion-v1/world-surface-materials@1x.png"
      )
    ).toBe("runtime-generated");
    expect(
      classifyAssetRole(
        "assets/source/sprites/world/world-surface-v1/materials/qa-source/r9/qa/mosaic.png"
      )
    ).toBe("qa-derivative");
    expect(
      classifyAssetRole(
        "assets/generated/machines/extractor-turntable-v2/runtime-candidate/edge-check-sheet.png"
      )
    ).toBe("qa-derivative");
    expect(
      classifyAssetRole("docs/art/export/UI-01 — Natural Industrial Workshop.png")
    ).toBe("concept");
  });

  it("routes world, item, machine, icon, and HUD families by gameplay role", () => {
    expect(classifyAssetArea("assets/source/sprites/world/world-surface-v1/materials/bed.png"))
      .toBe("01-world-terrain-environment");
    expect(classifyAssetArea("assets/source/sprites/items/material-items-v1/item.wood.svg"))
      .toBe("02-resources-items");
    expect(classifyAssetArea("assets/source/sprites/buildings/material-machines-v1/basic.png"))
      .toBe("03-machines-buildings");
    expect(classifyAssetArea(
      "assets/generated/atlases/material-machines-completion-v1/material-machines-completion-v1@1x.png"
    )).toBe("03-machines-buildings");
    expect(classifyAssetArea(
      "assets/generated/atlases/material-machines-completion-v1/material-machines-completion-v1@2x.png"
    )).toBe("03-machines-buildings");
    expect(classifyAssetArea("assets/source/ui/material-symbols-v1/catalog-actions-tech/build.svg"))
      .toBe("06-icons-catalog-tech");
    expect(classifyAssetArea("assets/source/ui/fullscreen-shell-v1/frames/modal.svg"))
      .toBe("07-hud-menu-shell");
  });

  it("inherits provenance only for byte-exact export-to-concept aliases", async () => {
    const root = await temporaryRoot();
    const conceptRoot = path.join(
      root,
      "assets/source/concepts/ui-directions-2026-07-27"
    );
    const exportRoot = path.join(root, "docs/art/export");
    await mkdir(conceptRoot, { recursive: true });
    await mkdir(exportRoot, { recursive: true });
    const bytes = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24z"/></svg>';
    await writeFile(path.join(conceptRoot, "source-manifest.md"), "source intake\n");
    await writeFile(path.join(conceptRoot, "ui-01.png"), bytes);
    await writeFile(path.join(exportRoot, "UI-01.png"), bytes);

    const records = await collectFullAssetAudit(root);
    const exported = records.find(
      (record) => record.relativePath === "docs/art/export/UI-01.png"
    );

    expect(exported?.provenanceAliasOf).toBe(
      "assets/source/concepts/ui-directions-2026-07-27/ui-01.png"
    );
    expect(exported?.provenanceFiles).toEqual([
      "assets/source/concepts/ui-directions-2026-07-27/source-manifest.md"
    ]);
  });

  it("does not infer provenance when the duplicate lacks a declared concept source", async () => {
    const root = await temporaryRoot();
    const sourceRoot = path.join(root, "assets/source/icons");
    const exportRoot = path.join(root, "docs/art/export");
    await mkdir(sourceRoot, { recursive: true });
    await mkdir(exportRoot, { recursive: true });
    const bytes = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24z"/></svg>';
    await writeFile(path.join(sourceRoot, "source-manifest.md"), "source\n");
    await writeFile(path.join(sourceRoot, "unrelated.svg"), bytes);
    await writeFile(path.join(exportRoot, "UI-01.svg"), bytes);

    const records = await collectFullAssetAudit(root);
    const exported = records.find(
      (record) => record.relativePath === "docs/art/export/UI-01.svg"
    );

    expect(exported?.provenanceAliasOf).toBeNull();
    expect(exported?.provenanceFiles).toEqual([]);
  });

  it("associates provenance from the same directory or a true ancestor", async () => {
    const root = await temporaryRoot();
    const familyRoot = path.join(root, "assets/source/family-a");
    const nestedRoot = path.join(familyRoot, "sprites/nested");
    await mkdir(nestedRoot, { recursive: true });
    await writeFile(path.join(familyRoot, "source-manifest.md"), "source\n");
    await writeFile(
      path.join(nestedRoot, "asset.svg"),
      '<svg viewBox="0 0 24 24"><path d="M0 0h24v24z"/></svg>'
    );

    const records = await collectFullAssetAudit(root);

    expect(records[0]?.provenanceFiles).toEqual([
      "assets/source/family-a/source-manifest.md"
    ]);
  });

  it("does not associate a sibling family's manifest", async () => {
    const root = await temporaryRoot();
    const firstRoot = path.join(root, "assets/source/family-a");
    const siblingRoot = path.join(root, "assets/source/family-b");
    await mkdir(firstRoot, { recursive: true });
    await mkdir(siblingRoot, { recursive: true });
    await writeFile(path.join(firstRoot, "source-manifest.md"), "source\n");
    await writeFile(
      path.join(siblingRoot, "asset.svg"),
      '<svg viewBox="0 0 24 24"><path d="M0 0h24v24z"/></svg>'
    );

    const records = await collectFullAssetAudit(root);

    expect(records[0]?.relativePath).toBe(
      "assets/source/family-b/asset.svg"
    );
    expect(records[0]?.provenanceFiles).toEqual([]);
  });

  it("uses stable named families before directory fallbacks", () => {
    expect(
      classifyAssetFamily(
        "assets/generated/symbols/material-symbols-completion-v1/svg/items/item.wood.svg"
      )
    ).toBe("material-symbols-completion-v1");
  });

  it("includes only the named W3 public packet as QA-only evidence", async () => {
    const root = await temporaryRoot();
    const included = path.join(
      root,
      "artifacts/visual-qa/r-style-frame-gate-w3-20260804/public"
    );
    const excludedPrivate = path.join(
      root,
      "artifacts/visual-qa/r-style-frame-gate-w3-20260804/private"
    );
    const excludedEvaluation = path.join(
      root,
      "artifacts/visual-qa/r-style-frame-gate-w3-20260804/evaluations"
    );
    const excludedOtherPacket = path.join(
      root,
      "artifacts/visual-qa/r-style-frame-gate-x9-20260804/public"
    );
    await Promise.all([
      mkdir(included, { recursive: true }),
      mkdir(excludedPrivate, { recursive: true }),
      mkdir(excludedEvaluation, { recursive: true }),
      mkdir(excludedOtherPacket, { recursive: true })
    ]);
    const image = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24z"/></svg>';
    await Promise.all([
      writeFile(path.join(included, "W3-public.svg"), image),
      writeFile(path.join(excludedPrivate, "source-map.svg"), image),
      writeFile(path.join(excludedEvaluation, "evaluator-027.svg"), image),
      writeFile(path.join(excludedOtherPacket, "X9-public.svg"), image),
      writeFile(
        path.join(root, "artifacts/visual-qa/r-style-frame-gate-w3-20260804/aggregate.svg"),
        image
      )
    ]);

    const records = await collectFullAssetAudit(root);

    expect(records.map((record) => record.relativePath)).toEqual([
      "artifacts/visual-qa/r-style-frame-gate-w3-20260804/public/W3-public.svg"
    ]);
    expect(records[0]).toMatchObject({
      role: "qa-derivative",
      area: "09-bulk-qa-derivatives",
      runtimeConsumers: [],
      runtimeStatus: "qa-only",
      auditVerdict: "unused"
    });
  });
});

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "epoch-foundry-asset-model-"));
  temporaryRoots.push(root);
  return root;
}
