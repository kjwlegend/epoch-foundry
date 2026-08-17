import { describe, expect, it } from "vitest";
import {
  V5_ACHIEVEMENT_COMPLETION_HANDOFF_URL,
  loadAchievementToastAssets
} from "../src/ui/achievements/AchievementCompletionToast";
import {
  createV5AchievementCompletionRuntimePublication
} from "../vite-v5-runtime-publication";

describe("achievement completion toast asset projection", () => {
  it("projects the frozen handoff, manifest, and selected frames into CSS", async () => {
    const publication = createV5AchievementCompletionRuntimePublication();
    const manifest = JSON.parse(
      publication.manifest.bytes.toString("utf8")
    ) as {
      readonly tokens: { readonly neutralDefault: string };
      readonly runtimeLayoutContract: {
        readonly anchor: { readonly blockStartFallbackPx: number };
        readonly pane: {
          readonly preferredInlineSizePx: number;
          readonly blockSizePx: number;
          readonly minimumSupportedViewportInlinePx: number;
        };
        readonly nineSlice: {
          readonly cssBorderImageSliceSourcePxByDensity: {
            readonly "1x": readonly number[];
            readonly "2x": readonly number[];
          };
          readonly cssBorderImageWidthLogicalPx: readonly number[];
        };
        readonly layersBackToFront: readonly {
          readonly role: string;
          readonly topLeft?: readonly number[];
          readonly insets?: readonly number[];
        }[];
        readonly copy: {
          readonly status: { readonly textInlineStartPx: number };
        };
      };
    };
    const published = new Map(
      publication.assets.map((asset) => [asset.urlPath, asset] as const)
    );
    const requests: string[] = [];
    const fetchPublished = async (input: RequestInfo | URL) => {
      const url = typeof input === "string"
        ? input
        : input instanceof URL ? input.pathname : new URL(input.url).pathname;
      requests.push(url);
      const asset = published.get(url);
      return asset
        ? new Response(new Uint8Array(asset.bytes), {
            status: 200,
            headers: { "content-type": asset.contentType }
          })
        : new Response(null, { status: 404 });
    };

    const assets1x = await loadAchievementToastAssets(
      1,
      fetchPublished as typeof fetch
    );
    const assets2x = await loadAchievementToastAssets(
      2,
      fetchPublished as typeof fetch
    );
    const badge = manifest.runtimeLayoutContract.layersBackToFront.find(
      ({ role }) => role === "badge-base"
    );
    const copy = manifest.runtimeLayoutContract.layersBackToFront.find(
      ({ role }) => role === "code-owned-copy"
    );
    try {
      expect(requests[0]).toBe(V5_ACHIEVEMENT_COMPLETION_HANDOFF_URL);
      expect(assets1x.layout).toMatchObject({
        fallbackTopPx:
          manifest.runtimeLayoutContract.anchor.blockStartFallbackPx,
        preferredInlineSizePx:
          manifest.runtimeLayoutContract.pane.preferredInlineSizePx,
        blockSizePx: manifest.runtimeLayoutContract.pane.blockSizePx,
        minimumSupportedViewportInlinePx:
          manifest.runtimeLayoutContract.pane.minimumSupportedViewportInlinePx
      });
      expect(assets1x.cssVariables["--achievement-toast-shell-image"])
        .toMatch(/^url\("blob:/);
      expect(assets1x.cssVariables["--achievement-toast-accent"])
        .toBe(manifest.tokens.neutralDefault);
      expect(assets1x.cssVariables["--achievement-toast-shell-slice"])
        .toBe(manifest.runtimeLayoutContract.nineSlice
          .cssBorderImageSliceSourcePxByDensity["1x"].join(" "));
      expect(assets2x.cssVariables["--achievement-toast-shell-slice"])
        .toBe(manifest.runtimeLayoutContract.nineSlice
          .cssBorderImageSliceSourcePxByDensity["2x"].join(" "));
      expect(assets1x.cssVariables["--achievement-toast-shell-width"])
        .toBe(manifest.runtimeLayoutContract.nineSlice
          .cssBorderImageWidthLogicalPx.map((value) => `${value}px`).join(" "));
      expect(assets2x.cssVariables["--achievement-toast-shell-width"])
        .toBe(assets1x.cssVariables["--achievement-toast-shell-width"]);
      expect(assets1x.cssVariables["--achievement-toast-badge-left"])
        .toBe(`${badge?.topLeft?.[0]}px`);
      expect(assets1x.cssVariables["--achievement-toast-copy-insets"])
        .toBe(copy?.insets
          ? [copy.insets[1], copy.insets[2], copy.insets[3], copy.insets[0]]
            .map((value) => `${value}px`).join(" ")
          : undefined);
      expect(assets1x.cssVariables["--achievement-toast-status-relative-start"])
        .toBe(copy?.insets
          ? `${manifest.runtimeLayoutContract.copy.status.textInlineStartPx -
              copy.insets[0]!}px`
          : undefined);
      expect(requests.some((url) => url.endsWith(
        "/frames/ui-achievement-toast-frame-shell@1x.png"
      ))).toBe(true);
      expect(requests.some((url) => url.endsWith(
        "/frames/ui-achievement-toast-frame-shell@2x.png"
      ))).toBe(true);
      expect(requests.some((url) => url.includes("completion-motes")))
        .toBe(false);
    } finally {
      assets1x.revoke();
      assets2x.revoke();
    }
  });
});
