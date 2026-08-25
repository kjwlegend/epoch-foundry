import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const WEB_ROOT = fileURLToPath(new URL("../", import.meta.url));
const REPOSITORY_ROOT = path.resolve(WEB_ROOT, "../..");
const FAMILY_ROOT = path.join(
  WEB_ROOT,
  "src/site-assets/homepage-v0.1.2-longform-v1"
);
const manifest = JSON.parse(
  readFileSync(path.join(FAMILY_ROOT, "site-manifest.json"), "utf8")
) as SiteManifest;

describe("homepage v0.1.2 site-only publication", () => {
  it("publishes only the 21 approved slots and fails closed on wood plank", () => {
    expect(manifest.manifestId).toBe("site.homepage-v0.1.2-longform-v1");
    expect(manifest.mediaStatus).toBe("site-only-runtime-independent");
    expect(manifest.records).toHaveLength(21);
    expect(manifest.policies).toEqual({
      gameplayAtlasLoadedByHomepage: false,
      firstScreenModified: false,
      belowFoldLoading: "lazy",
      reviewOnlyInputsPublished: false,
      woodPlankConflict: "fail-closed"
    });
    expect(manifest.excluded).toEqual([
      expect.objectContaining({
        slot: "material.fireseed",
        stableAssetId: "asset.item.wood-plank.icon"
      })
    ]);
    expect(manifest.records.map((record) => record.slot)).not.toContain(
      "material.fireseed"
    );
  });

  it("keeps every derivative traceable to exact source and output hashes", () => {
    for (const record of manifest.records) {
      expect(sha256(path.join(REPOSITORY_ROOT, record.source.manifest))).toBe(
        record.source.manifestSha256
      );
      for (const output of [record.outputs.oneX, record.outputs.twoX]) {
        expect(sha256(path.join(FAMILY_ROOT, output.file))).toBe(output.sha256);
      }
      expect(record.alt.zhCN.length).toBeGreaterThan(0);
      expect(record.alt.en.length).toBeGreaterThan(0);
      expect(record.mediaStatus).toBe(
        "site-published-from-current-runtime-publication"
      );
      expect(record.provenance).toContain("site-only derivative");
    }
  });

  it("loads homepage media only from the isolated site family", () => {
    const component = readFileSync(
      path.join(WEB_ROOT, "src/product-shell/HomepageLongform.tsx"),
      "utf8"
    );
    const assets = readFileSync(
      path.join(WEB_ROOT, "src/product-shell/homepage-longform-assets.ts"),
      "utf8"
    );
    const combined = `${component}\n${assets}`;

    expect(assets).toContain("../site-assets/homepage-v0.1.2-longform-v1/");
    expect(component).toContain('loading="lazy"');
    expect(combined).not.toContain("assets/generated/atlases");
    expect(combined).not.toContain("review-only-crops");
    expect(combined).not.toContain("pixi.js");
    expect(combined).not.toContain("@fluxloom/sim");
    expect(combined).not.toContain("@fluxloom/content");
  });
});

interface SiteManifest {
  readonly manifestId: string;
  readonly mediaStatus: string;
  readonly policies: {
    readonly gameplayAtlasLoadedByHomepage: boolean;
    readonly firstScreenModified: boolean;
    readonly belowFoldLoading: string;
    readonly reviewOnlyInputsPublished: boolean;
    readonly woodPlankConflict: string;
  };
  readonly excluded: readonly {
    readonly slot: string;
    readonly stableAssetId: string;
  }[];
  readonly records: readonly SiteRecord[];
}

interface SiteRecord {
  readonly slot: string;
  readonly source: {
    readonly manifest: string;
    readonly manifestSha256: string;
  };
  readonly outputs: {
    readonly oneX: { readonly file: string; readonly sha256: string };
    readonly twoX: { readonly file: string; readonly sha256: string };
  };
  readonly alt: { readonly zhCN: string; readonly en: string };
  readonly mediaStatus: string;
  readonly provenance: string;
}

function sha256(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}
