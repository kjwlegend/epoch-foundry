import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import type {
  RuntimeAchievementCompletionGroup,
  RuntimeAchievementCompletionQueueView
} from "../../application/achievements/achievement-completion-queue";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";

export const V5_ACHIEVEMENT_COMPLETION_MANIFEST_URL =
  "/assets/manifests/v5-achievement-completion-toast-v1.json";
export const V5_ACHIEVEMENT_COMPLETION_HANDOFF_URL =
  "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/ag05-runtime-handoff.json";

type ToastDensity = 1 | 2;
type CssVariables = Readonly<Record<string, string>>;
type Translation = (
  key: string,
  values?: Readonly<Record<string, string | number>>
) => string;

interface ToastLayout {
  readonly fallbackTopPx: number;
  readonly targetHudOffsetPx: number;
  readonly preferredInlineSizePx: number;
  readonly blockSizePx: number;
  readonly viewportInlineMarginPx: number;
  readonly minimumSupportedViewportInlinePx: number;
}

interface AchievementToastAssets {
  readonly density: ToastDensity;
  readonly cssVariables: CssVariables;
  readonly layout: ToastLayout;
  readonly revoke: () => void;
}

type AchievementToastAssetState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly assets: AchievementToastAssets }
  | { readonly status: "error" };

interface ToastPlacement {
  readonly topPx: number;
  readonly allowed: boolean;
}

interface ToastPresentation {
  readonly title: string;
  readonly category: string | null;
  readonly era: string | null;
  readonly summary: string | null;
  readonly count: string | null;
  readonly announcement: string;
  readonly disclosed: boolean;
}

interface HandoffAuthority {
  readonly manifestPath: string;
  readonly manifestSha256: string;
  readonly frameDataPath: string;
  readonly frameDataSha256: string;
}

interface FrameRequest {
  readonly cssVariable: string;
  readonly frameId: string;
  readonly logicalSize: readonly [number, number];
}

interface ParsedManifest {
  readonly frameDataPath: string;
  readonly frameDataSha256: string;
  readonly frameRequests: readonly FrameRequest[];
  readonly shellSliceSourcePx: readonly [number, number, number, number];
  readonly shellWidthLogicalPx: readonly [number, number, number, number];
  readonly cssVariables: CssVariables;
  readonly layout: ToastLayout;
}

interface SelectedFrame {
  readonly cssVariable: string;
  readonly frameId: string;
  readonly path: string;
  readonly sha256: string;
  readonly pixelSize: readonly [number, number];
}

export interface AchievementCompletionToastProps {
  readonly queue: RuntimeAchievementCompletionQueueView;
  readonly suppressed?: boolean;
  readonly onPresent?: (groupId: string) => void;
  readonly onSuppress?: () => void;
}

/**
 * Noninteractive AppShell celebration. Copy comes only from the same public
 * snapshot row that matched the completion envelope; this component never
 * evaluates conditions or turns a stable ID into player-facing text.
 */
export function AchievementCompletionToast({
  queue,
  suppressed = false,
  onPresent,
  onSuppress
}: AchievementCompletionToastProps) {
  const t = useTranslation();
  const locale = useLocale();
  const assetState = useAchievementToastAssets();
  const group = queue.current;
  const readyAssets = assetState.status === "ready"
    ? assetState.assets
    : null;
  const placement = useToastPlacement(readyAssets, group?.id ?? null);

  useEffect(() => {
    if (!group || !onSuppress) return;
    if (
      suppressed ||
      assetState.status === "error" ||
      (placement !== null && !placement.allowed)
    ) {
      onSuppress();
    }
  }, [assetState.status, group?.id, onSuppress, placement?.allowed, suppressed]);

  useEffect(() => {
    if (
      group &&
      readyAssets &&
      placement?.allowed &&
      !suppressed
    ) {
      onPresent?.(group.id);
    }
  }, [group?.id, onPresent, placement?.allowed, readyAssets, suppressed]);

  if (
    suppressed ||
    !group ||
    !readyAssets ||
    !placement?.allowed
  ) {
    return null;
  }

  const projected = presentGroup(group, locale, t);
  const style: Record<string, string> = {
    ...readyAssets.cssVariables,
    "--achievement-toast-safe-top": `${placement.topPx}px`
  };

  return (
    <div class="achievement-completion-toast-stack" style={style}>
      <section
        key={group.id}
        class="achievement-completion-toast-anchor"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="achievement-completion-toast"
        data-completion-group={group.id}
        data-completion-kind={group.kind}
        data-completion-count={group.total}
        data-completion-disclosed={String(projected.disclosed)}
        data-queue-size={queue.groups.length}
        data-density={`${readyAssets.density}x`}
        data-safe-top={placement.topPx}
      >
        <span class="achievement-completion-toast-announcement">
          {projected.announcement}
        </span>
        <div class="achievement-completion-toast-pane" aria-hidden="true">
          <span class="achievement-completion-toast-shell" />
          <span class="achievement-completion-toast-badge-base" />
          <span class="achievement-completion-toast-badge-accent" />
          <span class="achievement-completion-toast-badge-icon">
            <svg viewBox="0 0 40 40" focusable="false">
              <path d="M20 5 35 20 20 35 5 20Z" />
            </svg>
          </span>
          <span class="achievement-completion-toast-halo" />
          <span class="achievement-completion-toast-static" />
          <span class="achievement-completion-toast-halo-accent" />
          <span class="achievement-completion-toast-rail" />
          <span class="achievement-completion-toast-status-mark" />
          <span class="achievement-completion-toast-copy">
            <small>{t("ui.achievement-toast.status")}</small>
            <strong>{projected.title}</strong>
            <span class="achievement-completion-toast-metadata">
              {projected.category ? (
                <span class="achievement-completion-toast-category">
                  {projected.category}
                </span>
              ) : null}
              {projected.era ? (
                <span class="achievement-completion-toast-era">
                  {projected.era}
                </span>
              ) : null}
              {projected.summary ? (
                <span class="achievement-completion-toast-summary">
                  {projected.summary}
                </span>
              ) : null}
              {projected.count ? (
                <span class="achievement-completion-toast-count">
                  {projected.count}
                </span>
              ) : null}
            </span>
          </span>
        </div>
      </section>
    </div>
  );
}

function presentGroup(
  group: RuntimeAchievementCompletionGroup,
  locale: "zh-CN" | "en",
  t: Translation
): ToastPresentation {
  const status = t("ui.achievement-toast.status");
  if (group.kind === "overflow" || group.presentation === "summary") {
    const title = t("ui.achievement-toast.summary", { count: group.total });
    const summary = t("ui.achievement-toast.recorded");
    const count = `×${group.total}`;
    return presentation(status, title, null, null, summary, count, true);
  }

  const item = group.first;
  if (!item?.disclosed) return hiddenPresentation(status, t);
  const title = localizedText(item.label, locale);
  const category = translatedKey(item.categoryLocalizationKey, t);
  const era = translatedKey(item.eraLocalizationKey, t);
  if (!title || !category || !era) return hiddenPresentation(status, t);

  const summary = group.presentation === "single"
    ? localizedText(item.chronicleText, locale)
    : null;
  const count = group.presentation === "multiple"
    ? t("ui.achievement-toast.additional", {
        count: Math.max(0, group.total - 1)
      })
    : null;
  return presentation(
    status,
    title,
    category,
    era,
    summary,
    count,
    true
  );
}

function hiddenPresentation(
  status: string,
  t: Translation
): ToastPresentation {
  return presentation(
    status,
    t("ui.achievement-toast.hidden-title"),
    null,
    null,
    t("ui.achievement-toast.hidden-detail"),
    null,
    false
  );
}

function presentation(
  status: string,
  title: string,
  category: string | null,
  era: string | null,
  summary: string | null,
  count: string | null,
  disclosed: boolean
): ToastPresentation {
  return Object.freeze({
    title,
    category,
    era,
    summary,
    count,
    announcement: [status, title, category, era, summary, count]
      .filter((part): part is string => Boolean(part))
      .join("，"),
    disclosed
  });
}

function localizedText(
  value: { readonly zhCN: string; readonly en: string | null } | null,
  locale: "zh-CN" | "en"
): string | null {
  const localized = locale === "zh-CN" ? value?.zhCN : value?.en;
  return typeof localized === "string" && localized.trim().length > 0
    ? localized
    : null;
}

function translatedKey(key: string | null, t: Translation): string | null {
  if (!key) return null;
  const localized = t(key);
  return localized !== key && localized.trim().length > 0 ? localized : null;
}

function useAchievementToastAssets(): AchievementToastAssetState {
  const [state, setState] = useState<AchievementToastAssetState>({
    status: "loading"
  });
  useEffect(() => {
    let active = true;
    let loaded: AchievementToastAssets | null = null;
    loadAchievementToastAssets()
      .then((assets) => {
        if (!active) {
          assets.revoke();
          return;
        }
        loaded = assets;
        setState({ status: "ready", assets });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
      loaded?.revoke();
    };
  }, []);
  return state;
}

function useToastPlacement(
  assets: AchievementToastAssets | null,
  groupId: string | null
): ToastPlacement | null {
  const [placement, setPlacement] = useState<ToastPlacement | null>(null);
  useLayoutEffect(() => {
    if (!assets || !groupId) {
      setPlacement(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      setPlacement(projectPlacement(assets.layout));
    };
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("resize", schedule);
    const elements = document.querySelectorAll<HTMLElement>(
      SAFE_BLOCK_SELECTORS.concat(COLLISION_SELECTORS).join(",")
    );
    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(schedule);
    elements.forEach((element) => resizeObserver?.observe(element));
    const host = document.querySelector(".game-shell");
    const mutationObserver = host
      ? new MutationObserver(schedule)
      : null;
    mutationObserver?.observe(host as Node, { childList: true, subtree: true });
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [assets, groupId]);
  return placement;
}

function projectPlacement(layout: ToastLayout): ToastPlacement {
  if (window.innerWidth < layout.minimumSupportedViewportInlinePx) {
    return { topPx: layout.fallbackTopPx, allowed: false };
  }
  const safeBlockEnd = elementsFor(SAFE_BLOCK_SELECTORS).reduce(
    (maximum, element) => Math.max(maximum, element.getBoundingClientRect().bottom),
    Number.NEGATIVE_INFINITY
  );
  const topPx = Number.isFinite(safeBlockEnd)
    ? Math.max(layout.fallbackTopPx, Math.ceil(
        safeBlockEnd + layout.targetHudOffsetPx
      ))
    : layout.fallbackTopPx;
  const width = Math.min(
    layout.preferredInlineSizePx,
    window.innerWidth - layout.viewportInlineMarginPx * 2
  );
  const toastRect = {
    left: (window.innerWidth - width) / 2,
    right: (window.innerWidth + width) / 2,
    top: topPx,
    bottom: topPx + layout.blockSizePx
  };
  const blocked = elementsFor(COLLISION_SELECTORS).some((element) =>
    intersects(toastRect, element.getBoundingClientRect())
  );
  return { topPx, allowed: !blocked };
}

function elementsFor(selectors: readonly string[]): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(selectors.join(","))]
    .filter((element) => {
      if (element.hidden || element.getClientRects().length === 0) return false;
      const style = window.getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    });
}

function intersects(
  first: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number },
  second: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
): boolean {
  return first.left < second.right && first.right > second.left &&
    first.top < second.bottom && first.bottom > second.top;
}

export async function loadAchievementToastAssets(
  density: ToastDensity =
    typeof window !== "undefined" && window.devicePixelRatio > 1 ? 2 : 1,
  fetchImpl: typeof fetch = fetch
): Promise<AchievementToastAssets> {
  const handoff = parseHandoff(
    await fetchJson(V5_ACHIEVEMENT_COMPLETION_HANDOFF_URL, fetchImpl)
  );
  const manifestUrl = publicUrl(handoff.manifestPath);
  if (manifestUrl !== V5_ACHIEVEMENT_COMPLETION_MANIFEST_URL) {
    throw new Error("Achievement completion handoff changed the manifest path");
  }
  const manifestBytes = await fetchBytes(manifestUrl, fetchImpl);
  await assertSha256(
    manifestBytes,
    handoff.manifestSha256,
    "Achievement completion manifest"
  );
  const manifest = parseManifest(
    parseJson(manifestBytes, "Achievement completion manifest"),
    handoff,
    density
  );
  const frameDataBytes = await fetchBytes(
    publicUrl(manifest.frameDataPath),
    fetchImpl
  );
  await assertSha256(
    frameDataBytes,
    manifest.frameDataSha256,
    "Achievement completion frame data"
  );
  const selectedFrames = parseFrameData(
    parseJson(frameDataBytes, "Achievement completion frame data"),
    manifest.frameRequests,
    density,
    manifest.shellSliceSourcePx,
    manifest.shellWidthLogicalPx
  );
  const urls = new Map<string, string>();
  const cssVariables: Record<string, string> = {
    ...manifest.cssVariables
  };
  try {
    for (const selected of selectedFrames) {
      let url = urls.get(selected.path);
      if (!url) {
        const bytes = await fetchBytes(publicUrl(selected.path), fetchImpl);
        await assertSha256(bytes, selected.sha256, selected.frameId);
        assertPngSize(bytes, selected.pixelSize, selected.frameId);
        url = URL.createObjectURL(new Blob([
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength
          ) as ArrayBuffer
        ], { type: "image/png" }));
        urls.set(selected.path, url);
      }
      cssVariables[selected.cssVariable] = `url("${url}")`;
    }
  } catch (error) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  }
  return Object.freeze({
    density,
    cssVariables: Object.freeze(cssVariables),
    layout: manifest.layout,
    revoke: () => urls.forEach((url) => URL.revokeObjectURL(url))
  });
}

function parseHandoff(value: unknown): HandoffAuthority {
  const handoff = requiredRecord(value, "handoff");
  const authority = requiredRecord(
    handoff.runtimeLayoutAuthority,
    "handoff runtimeLayoutAuthority"
  );
  const consumerPaths = requiredRecord(
    handoff.consumerPaths,
    "handoff consumerPaths"
  );
  const manifest = requiredRecord(
    consumerPaths.manifest,
    "handoff manifest path"
  );
  const frameData = requiredRecord(
    consumerPaths.frameData,
    "handoff frame-data path"
  );
  if (
    handoff.schemaVersion !== 1 ||
    handoff.familyId !== "v5-achievement-completion-toast-v1" ||
    handoff.status !== "FROZEN_ORIGINAL_FAMILY_JOINT_REPAIRED" ||
    handoff.ag05Consumable !== true ||
    authority.path !== "assets/manifests/v5-achievement-completion-toast-v1.json" ||
    authority.jsonPointer !== "#/runtimeLayoutContract" ||
    authority.manifestWins !== true
  ) {
    throw new Error("Achievement completion handoff is not frozen for AG-05");
  }
  return Object.freeze({
    manifestPath: requiredPath(manifest.path, "handoff manifest"),
    manifestSha256: requiredSha256(manifest.sha256, "handoff manifest"),
    frameDataPath: requiredPath(frameData.path, "handoff frame data"),
    frameDataSha256: requiredSha256(
      frameData.sha256,
      "handoff frame data"
    )
  });
}

function parseManifest(
  value: unknown,
  handoff: HandoffAuthority,
  density: ToastDensity
): ParsedManifest {
  const manifest = requiredRecord(value, "manifest");
  if (
    manifest.schemaVersion !== 1 ||
    manifest.familyId !== "v5-achievement-completion-toast-v1" ||
    manifest.status !== "ag05-consumable-joint-repair-frozen" ||
    manifest.ag05Consumable !== true ||
    manifest.runtimeConsumerMustUseManifest !== true
  ) {
    throw new Error("Achievement completion manifest is not consumable");
  }
  const frameData = requiredRecord(manifest.frameData, "manifest frame data");
  const frameDataPath = requiredPath(frameData.path, "manifest frame data");
  const frameDataSha256 = requiredSha256(
    frameData.sha256,
    "manifest frame data"
  );
  if (
    frameDataPath !== handoff.frameDataPath ||
    frameDataSha256 !== handoff.frameDataSha256
  ) {
    throw new Error("Achievement completion handoff and manifest disagree");
  }

  const layout = requiredRecord(
    manifest.runtimeLayoutContract,
    "runtime layout contract"
  );
  if (
    layout.authority !==
      "assets/manifests/v5-achievement-completion-toast-v1.json#/runtimeLayoutContract"
  ) {
    throw new Error("Achievement completion layout authority is invalid");
  }
  const stack = requiredRecord(layout.stack, "toast stack");
  const anchor = requiredRecord(layout.anchor, "toast anchor");
  const pane = requiredRecord(layout.pane, "toast pane");
  const nineSlice = requiredRecord(layout.nineSlice, "toast nine-slice");
  const copy = requiredRecord(layout.copy, "toast copy");
  const status = requiredRecord(copy.status, "toast status copy");
  const title = requiredRecord(copy.title, "toast title copy");
  const metadata = requiredRecord(copy.metadata, "toast metadata copy");
  const tint = requiredRecord(layout.tint, "toast tint");
  const opacity = requiredRecord(tint.maskOpacity, "toast mask opacity");
  const tokens = requiredRecord(manifest.tokens, "toast tokens");
  const motion = requiredRecord(manifest.motionContract, "toast motion");
  const normal = requiredRecord(motion.normal, "toast normal motion");
  const reduced = requiredRecord(
    motion.reducedMotion,
    "toast reduced motion"
  );
  const layers = requiredArray(layout.layersBackToFront, "toast layers");
  const layer = (role: string) => uniqueLayer(layers, role);
  const shell = layer("shell");
  const badge = layer("badge-base");
  const badgeAccent = layer("badge-accent");
  const badgeIcon = layer("badge-icon");
  const halo = layer("completion-halo");
  const haloAccent = layer("completion-halo-accent");
  const rail = layer("accent-rail");
  const mark = layer("status-mark");
  const copyLayer = layer("code-owned-copy");
  const preferredInlineSizePx = requiredNumber(
    pane.preferredInlineSizePx,
    "pane preferred width"
  );
  const blockSizePx = requiredNumber(pane.blockSizePx, "pane height");
  const fallbackTopPx = requiredNumber(
    anchor.blockStartFallbackPx,
    "anchor fallback top"
  );
  const targetHudOffsetPx = dynamicOffset(
    requiredString(anchor.dynamicBlockStart, "dynamic block start")
  );
  const maxInlineSizeCss = requiredString(
    pane.maxInlineSizeCss,
    "pane max inline size"
  );
  const viewportInlineMarginPx = viewportInlineMargin(maxInlineSizeCss);
  const copyInsets = tuple4(copyLayer.insets, "copy insets");
  const rows = tuple3(copy.gridRowsPx, "copy rows");
  const sliceByDensity = requiredRecord(
    nineSlice.cssBorderImageSliceSourcePxByDensity,
    "nine-slice source pixels by density"
  );
  const slice1x = tuple4(
    sliceByDensity["1x"],
    "nine-slice 1x source pixels"
  );
  const slice2x = tuple4(
    sliceByDensity["2x"],
    "nine-slice 2x source pixels"
  );
  const shellSliceSourcePx = density === 1 ? slice1x : slice2x;
  const shellWidthLogicalPx = tuple4(
    nineSlice.cssBorderImageWidthLogicalPx,
    "nine-slice logical CSS widths"
  );
  const manifestInsets = tuple4(
    nineSlice.manifestInsetsPx,
    "nine-slice logical LTRB insets"
  );
  const normalEnterFrom = requiredRecord(
    normal.enterFrom,
    "normal enter from"
  );
  const normalEnterTo = requiredRecord(normal.enterTo, "normal enter to");
  const normalExitFrom = requiredRecord(normal.exitFrom, "normal exit from");
  const normalExitTo = requiredRecord(normal.exitTo, "normal exit to");
  const frozenValues: readonly (readonly [unknown, unknown, string])[] = [
    [stack.visibleToastCount, 1, "visible toast count"],
    [stack.pointerEvents, "none", "stack pointer events"],
    [pane.pointerEvents, "none", "pane pointer events"],
    [nineSlice.fillCenter, true, "nine-slice center fill"],
    [nineSlice.repeat, "stretch", "nine-slice repeat"],
    [
      nineSlice.densityProjectionRule,
      "Multiply every unitless border-image-slice source-pixel value by the selected source density. Never multiply border-image-width; it remains CSS logical px.",
      "nine-slice density projection"
    ],
    [tint.bodyFramesTinted, false, "body tint policy"],
    [tint.maskMode, "alpha", "mask mode"],
    [tint.blendMode, "normal", "mask blend mode"],
    [
      tint.motesV1RuntimePolicy,
      "disabled; no particle field",
      "motes policy"
    ],
    [
      opacity["ui.achievement-toast.mask.motes-accent"],
      0,
      "motes opacity"
    ],
    [normal.particles, false, "particle motion"],
    [normal.scale, false, "scale motion"],
    [normal.rotation, false, "rotation motion"],
    [normalEnterTo.translateYPx, 0, "normal enter target"],
    [normalExitFrom.translateYPx, 0, "normal exit source"],
    [normalExitTo.translateYPx, 0, "normal exit target"],
    [normal.totalMs, 5_000, "normal total"],
    [reduced.totalMs, 5_000, "reduced total"]
  ];
  for (const [actual, expected, label] of frozenValues) {
    if (actual !== expected) {
      throw new Error(`Achievement completion ${label} is invalid`);
    }
  }
  if (
    !sameTuple(slice2x, slice1x.map((value) => value * 2)) ||
    !sameTuple(shellWidthLogicalPx, [
      manifestInsets[1],
      manifestInsets[2],
      manifestInsets[3],
      manifestInsets[0]
    ])
  ) {
    throw new Error("Achievement completion density-aware nine-slice is invalid");
  }

  const defaultAccentToken = requiredString(
    tint.defaultAccentToken,
    "default accent token"
  );
  const statusTextStart = requiredNumber(
    status.textInlineStartPx,
    "status text start"
  );
  const badgeTopLeft = tuple2(badge.topLeft, "badge top-left");
  const badgeSize = tuple2(badge.size, "badge size");
  const iconTopLeft = tuple2(badgeIcon.topLeft, "badge icon top-left");
  const iconSize = tuple2(badgeIcon.size, "badge icon size");
  const railTopLeft = tuple2(rail.topLeft, "rail top-left");
  const railSize = tuple2(rail.size, "rail size");
  const markTopLeft = tuple2(mark.topLeft, "mark top-left");
  const markSize = tuple2(mark.size, "mark size");
  const cssVariables: Record<string, string> = {
    "--achievement-toast-stack-position": requiredString(
      stack.position,
      "stack position"
    ),
    "--achievement-toast-stack-inset": px(
      requiredNumber(stack.inset, "stack inset")
    ),
    "--achievement-toast-stack-z": String(requiredNumber(
      stack.zIndexWithinHudPresentationPlane,
      "stack z-index"
    )),
    "--achievement-toast-pointer-events": "none",
    "--achievement-toast-anchor-inline-start": requiredString(
      anchor.inlineStart,
      "anchor inline start"
    ),
    "--achievement-toast-anchor-transform": requiredString(
      anchor.transform,
      "anchor transform"
    ),
    "--achievement-toast-pane-preferred": px(preferredInlineSizePx),
    "--achievement-toast-pane-minimum": px(requiredNumber(
      pane.minimumInlineSizePx,
      "pane minimum width"
    )),
    "--achievement-toast-pane-block": px(blockSizePx),
    "--achievement-toast-pane-maximum": maxInlineSizeCss,
    "--achievement-toast-pane-box-sizing": requiredString(
      pane.boxSizing,
      "pane box sizing"
    ),
    "--achievement-toast-pane-overflow": requiredString(
      pane.overflow,
      "pane overflow"
    ),
    "--achievement-toast-font-family": requiredString(
      pane.fontFamily,
      "pane font family"
    ),
    "--achievement-toast-shell-slice": shellSliceSourcePx.join(" "),
    "--achievement-toast-shell-width": tuplePx(shellWidthLogicalPx),
    "--achievement-toast-badge-top": px(badgeTopLeft[1]),
    "--achievement-toast-badge-left": px(badgeTopLeft[0]),
    "--achievement-toast-badge-width": px(badgeSize[0]),
    "--achievement-toast-badge-height": px(badgeSize[1]),
    "--achievement-toast-icon-top": px(iconTopLeft[1]),
    "--achievement-toast-icon-left": px(iconTopLeft[0]),
    "--achievement-toast-icon-width": px(iconSize[0]),
    "--achievement-toast-icon-height": px(iconSize[1]),
    "--achievement-toast-rail-top": px(railTopLeft[1]),
    "--achievement-toast-rail-left": px(railTopLeft[0]),
    "--achievement-toast-rail-width": px(railSize[0]),
    "--achievement-toast-rail-height": px(railSize[1]),
    "--achievement-toast-mark-top": px(markTopLeft[1]),
    "--achievement-toast-mark-left": px(markTopLeft[0]),
    "--achievement-toast-mark-width": px(markSize[0]),
    "--achievement-toast-mark-height": px(markSize[1]),
    "--achievement-toast-copy-insets": tuplePx([
      copyInsets[1], copyInsets[2], copyInsets[3], copyInsets[0]
    ]),
    "--achievement-toast-copy-rows": tuplePx(rows),
    "--achievement-toast-copy-gap": px(requiredNumber(
      copy.rowGapPx,
      "copy row gap"
    )),
    "--achievement-toast-status-relative-start": px(
      statusTextStart - copyInsets[0]
    ),
    "--achievement-toast-status-size": px(requiredNumber(
      status.fontSizePx,
      "status font size"
    )),
    "--achievement-toast-status-line": px(requiredNumber(
      status.lineHeightPx,
      "status line height"
    )),
    "--achievement-toast-status-weight": String(requiredNumber(
      status.fontWeight,
      "status font weight"
    )),
    "--achievement-toast-status-tracking": `${requiredNumber(
      status.letterSpacingEm,
      "status tracking"
    )}em`,
    "--achievement-toast-title-size": px(requiredNumber(
      title.fontSizePx,
      "title font size"
    )),
    "--achievement-toast-title-line": px(requiredNumber(
      title.lineHeightPx,
      "title line height"
    )),
    "--achievement-toast-title-weight": String(requiredNumber(
      title.fontWeight,
      "title font weight"
    )),
    "--achievement-toast-title-lines": String(requiredNumber(
      title.maxLines,
      "title max lines"
    )),
    "--achievement-toast-meta-size": px(requiredNumber(
      metadata.fontSizePx,
      "metadata font size"
    )),
    "--achievement-toast-meta-line": px(requiredNumber(
      metadata.lineHeightPx,
      "metadata line height"
    )),
    "--achievement-toast-meta-weight": String(requiredNumber(
      metadata.fontWeight,
      "metadata font weight"
    )),
    "--achievement-toast-meta-gap": px(requiredNumber(
      metadata.itemGapPx,
      "metadata item gap"
    )),
    "--achievement-toast-category-weight": String(requiredNumber(
      metadata.categoryFontWeight,
      "category font weight"
    )),
    "--achievement-toast-era-weight": String(requiredNumber(
      metadata.eraFontWeight,
      "era font weight"
    )),
    "--achievement-toast-count-weight": String(requiredNumber(
      metadata.countFontWeight,
      "count font weight"
    )),
    "--achievement-toast-count-gap": px(requiredNumber(
      metadata.countInlineStartGapPx,
      "count leading gap"
    )),
    "--achievement-toast-category-max": px(requiredNumber(
      metadata.categoryPreferredMaxInlinePx,
      "category preferred width"
    )),
    "--achievement-toast-era-max": px(requiredNumber(
      metadata.eraPreferredMaxInlinePx,
      "era preferred width"
    )),
    "--achievement-toast-accent": requiredToken(
      tokens,
      defaultAccentToken
    ),
    "--achievement-toast-ivory": requiredToken(tokens, "ivory"),
    "--achievement-toast-ivory-highlight": requiredToken(
      tokens,
      "ivoryHighlight"
    ),
    "--achievement-toast-sand": requiredToken(tokens, "sand"),
    "--achievement-toast-ink": requiredToken(tokens, "graphiteDark"),
    "--achievement-toast-muted": requiredToken(tokens, "graphite"),
    "--achievement-toast-badge-opacity": String(requiredNumber(
      opacity[requiredString(badgeAccent.frameId, "badge accent frame")],
      "badge accent opacity"
    )),
    "--achievement-toast-halo-opacity": String(requiredNumber(
      opacity[requiredString(haloAccent.frameId, "halo accent frame")],
      "halo accent opacity"
    )),
    "--achievement-toast-rail-opacity": String(requiredNumber(
      opacity[requiredString(rail.frameId, "rail frame")],
      "rail accent opacity"
    )),
    "--achievement-toast-enter-ms": ms(requiredNumber(
      normal.enterMs,
      "normal enter duration"
    )),
    "--achievement-toast-enter-easing": requiredString(
      normal.enterEasing,
      "normal enter easing"
    ),
    "--achievement-toast-enter-y": px(requiredNumber(
      normalEnterFrom.translateYPx,
      "normal enter offset"
    )),
    "--achievement-toast-exit-ms": ms(requiredNumber(
      normal.exitMs,
      "normal exit duration"
    )),
    "--achievement-toast-exit-delay": ms(
      requiredNumber(normal.enterMs, "normal enter duration") +
      requiredNumber(normal.holdMs, "normal hold duration")
    ),
    "--achievement-toast-exit-easing": requiredString(
      normal.exitEasing,
      "normal exit easing"
    ),
    "--achievement-toast-reduced-enter-ms": ms(requiredNumber(
      reduced.enterOpacityMs,
      "reduced enter duration"
    )),
    "--achievement-toast-reduced-exit-ms": ms(requiredNumber(
      reduced.exitOpacityMs,
      "reduced exit duration"
    )),
    "--achievement-toast-reduced-exit-delay": ms(
      requiredNumber(reduced.enterOpacityMs, "reduced enter duration") +
      requiredNumber(reduced.holdMs, "reduced hold duration")
    )
  };

  return Object.freeze({
    frameDataPath,
    frameDataSha256,
    shellSliceSourcePx,
    shellWidthLogicalPx,
    frameRequests: Object.freeze([
      frameRequest("--achievement-toast-shell-image", shell, "frameId"),
      frameRequest("--achievement-toast-badge-image", badge, "frameId"),
      frameRequest(
        "--achievement-toast-badge-mask",
        badgeAccent,
        "frameId"
      ),
      frameRequest(
        "--achievement-toast-halo-image",
        halo,
        "normalFrameId"
      ),
      frameRequest(
        "--achievement-toast-static-image",
        halo,
        "reducedMotionFrameId"
      ),
      frameRequest(
        "--achievement-toast-halo-mask",
        haloAccent,
        "frameId"
      ),
      frameRequest("--achievement-toast-rail-mask", rail, "frameId"),
      frameRequest("--achievement-toast-mark-image", mark, "frameId")
    ]),
    cssVariables: Object.freeze(cssVariables),
    layout: Object.freeze({
      fallbackTopPx,
      targetHudOffsetPx,
      preferredInlineSizePx,
      blockSizePx,
      viewportInlineMarginPx,
      minimumSupportedViewportInlinePx: requiredNumber(
        pane.minimumSupportedViewportInlinePx,
        "minimum viewport width"
      )
    })
  });
}

function frameRequest(
  cssVariable: string,
  layer: Record<string, unknown>,
  field: string
): FrameRequest {
  return Object.freeze({
    cssVariable,
    frameId: requiredString(layer[field], `${field} frame ID`),
    logicalSize: tuple2(layer.size, `${field} logical size`)
  });
}

function parseFrameData(
  value: unknown,
  requests: readonly FrameRequest[],
  density: ToastDensity,
  expectedShellSliceSourcePx: readonly [number, number, number, number],
  expectedShellWidthLogicalPx: readonly [number, number, number, number]
): readonly SelectedFrame[] {
  const frameData = requiredRecord(value, "frame data");
  if (
    frameData.schemaVersion !== 1 ||
    frameData.familyId !== "v5-achievement-completion-toast-v1"
  ) {
    throw new Error("Achievement completion frame data is invalid");
  }
  const frames = requiredArray(frameData.frames, "frame-data frames");
  return Object.freeze(requests.map((request) => {
    const matches = frames.filter((candidate) =>
      isRecord(candidate) && candidate.id === request.frameId
    );
    if (matches.length !== 1) {
      throw new Error(`Achievement completion frame is ambiguous: ${request.frameId}`);
    }
    const frame = requiredRecord(matches[0], request.frameId);
    const logicalSize = tuple2(frame.logicalSize, `${request.frameId} logical size`);
    if (
      logicalSize[0] !== request.logicalSize[0] ||
      logicalSize[1] !== request.logicalSize[1]
    ) {
      throw new Error(`Achievement completion frame geometry changed: ${request.frameId}`);
    }
    const densities = requiredRecord(frame.densities, `${request.frameId} densities`);
    const selected = requiredRecord(
      densities[`${density}x`],
      `${request.frameId} ${density}x`
    );
    const pixelSize = tuple2(
      selected.pixelSize,
      `${request.frameId} pixel size`
    );
    if (
      pixelSize[0] !== logicalSize[0] * density ||
      pixelSize[1] !== logicalSize[1] * density
    ) {
      throw new Error(`Achievement completion density changed: ${request.frameId}`);
    }
    if (request.frameId === "ui.achievement-toast.frame.shell") {
      const widthLogicalPx = tuple4(
        frame.cssBorderImageWidthLogicalPxTRBL,
        "shell logical CSS widths"
      );
      const sourceInsetsLTRB = tuple4(
        selected.sourcePixelSliceInsetsLTRB,
        `shell ${density}x source LTRB insets`
      );
      const sourceSliceTRBL = tuple4(
        selected.cssBorderImageSliceSourcePxTRBL,
        `shell ${density}x source TRBL slice`
      );
      if (
        !sameTuple(widthLogicalPx, expectedShellWidthLogicalPx) ||
        !sameTuple(sourceSliceTRBL, expectedShellSliceSourcePx) ||
        !sameTuple(sourceSliceTRBL, [
          sourceInsetsLTRB[1],
          sourceInsetsLTRB[2],
          sourceInsetsLTRB[3],
          sourceInsetsLTRB[0]
        ])
      ) {
        throw new Error(
          `Achievement completion shell ${density}x slice contract changed`
        );
      }
    }
    return Object.freeze({
      cssVariable: request.cssVariable,
      frameId: request.frameId,
      path: requiredPath(selected.path, request.frameId),
      sha256: requiredSha256(selected.sha256, request.frameId),
      pixelSize
    });
  }));
}

async function fetchJson(url: string, fetchImpl: typeof fetch): Promise<unknown> {
  return parseJson(
    await fetchBytes(url, fetchImpl),
    "Achievement completion JSON"
  );
}

async function fetchBytes(
  url: string,
  fetchImpl: typeof fetch
): Promise<Uint8Array> {
  const response = await fetchImpl(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Achievement completion request returned ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

function parseJson(bytes: Uint8Array, label: string): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    throw new Error(`${label} is invalid`, { cause: error });
  }
}

async function assertSha256(
  bytes: Uint8Array,
  expected: string,
  label: string
): Promise<void> {
  if (!globalThis.crypto?.subtle) {
    throw new Error(`${label} cannot be verified`);
  }
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    ) as ArrayBuffer
  );
  const actual = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  if (actual !== expected) throw new Error(`${label} hash mismatch`);
}

function assertPngSize(
  bytes: Uint8Array,
  expected: readonly [number, number],
  label: string
): void {
  if (
    bytes.length < 24 ||
    bytes[0] !== 137 ||
    bytes[1] !== 80 ||
    readU32(bytes, 16) !== expected[0] ||
    readU32(bytes, 20) !== expected[1]
  ) {
    throw new Error(`${label} dimensions are invalid`);
  }
}

function readU32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] ?? 0) * 0x1000000) +
    ((bytes[offset + 1] ?? 0) << 16) +
    ((bytes[offset + 2] ?? 0) << 8) +
    (bytes[offset + 3] ?? 0);
}

function uniqueLayer(
  layers: readonly unknown[],
  role: string
): Record<string, unknown> {
  const matches = layers.filter((candidate) =>
    isRecord(candidate) && candidate.role === role
  );
  if (matches.length !== 1) {
    throw new Error(`Achievement completion layer is ambiguous: ${role}`);
  }
  return requiredRecord(matches[0], role);
}

function requiredRecord(
  value: unknown,
  label: string
): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${label} is invalid`);
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requiredArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} is invalid`);
  return value;
}

function requiredNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label} is invalid`);
  }
  return value;
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is invalid`);
  }
  return value;
}

function requiredPath(value: unknown, label: string): string {
  const path = requiredString(value, `${label} path`).replace(/^\/+/, "");
  if (
    !path.startsWith(
      "assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/"
    ) && path !== "assets/manifests/v5-achievement-completion-toast-v1.json"
  ) {
    throw new Error(`${label} path is outside the published authority`);
  }
  if (path.includes("..")) throw new Error(`${label} path is invalid`);
  return path;
}

function requiredSha256(value: unknown, label: string): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${label} hash is invalid`);
  }
  return value;
}

function requiredToken(
  tokens: Record<string, unknown>,
  token: string
): string {
  const value = requiredString(tokens[token], `token ${token}`);
  if (!/^#[a-fA-F0-9]{6}$/.test(value)) {
    throw new Error(`token ${token} is invalid`);
  }
  return value;
}

function tuple2(value: unknown, label: string): readonly [number, number] {
  const values = numberTuple(value, 2, label);
  return [values[0]!, values[1]!];
}

function tuple3(
  value: unknown,
  label: string
): readonly [number, number, number] {
  const values = numberTuple(value, 3, label);
  return [values[0]!, values[1]!, values[2]!];
}

function tuple4(
  value: unknown,
  label: string
): readonly [number, number, number, number] {
  const values = numberTuple(value, 4, label);
  return [values[0]!, values[1]!, values[2]!, values[3]!];
}

function sameTuple(
  first: readonly number[],
  second: readonly number[]
): boolean {
  return first.length === second.length &&
    first.every((value, index) => value === second[index]);
}

function numberTuple(
  value: unknown,
  length: number,
  label: string
): readonly number[] {
  if (
    !Array.isArray(value) ||
    value.length !== length ||
    !value.every((entry) => typeof entry === "number" && Number.isFinite(entry))
  ) {
    throw new Error(`${label} is invalid`);
  }
  return value;
}

function dynamicOffset(value: string): number {
  const match = /targetHudSafeBlockEndPx \+ (\d+)px/.exec(value);
  if (!match) throw new Error("Achievement completion dynamic offset is invalid");
  return Number(match[1]);
}

function viewportInlineMargin(value: string): number {
  const match = /calc\(100vw - (\d+)px\)/.exec(value);
  if (!match) throw new Error("Achievement completion viewport margin is invalid");
  return Number(match[1]) / 2;
}

function px(value: number): string {
  return `${value}px`;
}

function ms(value: number): string {
  return `${value}ms`;
}

function tuplePx(values: readonly number[]): string {
  return values.map(px).join(" ");
}

function publicUrl(value: string): string {
  return `/${value.replace(/^\/+/, "")}`;
}

const SAFE_BLOCK_SELECTORS = Object.freeze([
  "[data-achievement-toast-safe-block-end]",
  "[data-testid='solar-calendar-hud']"
]);

const COLLISION_SELECTORS = Object.freeze([
  ".v5-production-strip",
  ".v5-top-bar",
  "[data-testid='solar-calendar-hud']",
  "[data-testid='v5-civilization-hud']",
  ".civilization-chronicle-minimap",
  ".v5-build-rail",
  ".runtime-notification-surface"
]);
