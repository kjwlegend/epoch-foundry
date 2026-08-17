import { useV5ResourceTopbarIcons } from "./v5-resource-topbar-icons";

export type MaterialResourceTone =
  | "wood"
  | "coal"
  | "iron"
  | "copper"
  | "gold"
  | "fiber"
  | "clay"
  | "flint"
  | "moss"
  | "salt"
  | "plank"
  | "limestone"
  | "quartz"
  | "sulfur"
  | "hardwood"
  | "mineral-fiber"
  | "tar-sand"
  | "graphite"
  | "sulfur-crystal"
  | "hot-spring-brine"
  | "iron-rich-clay"
  | "electric"
  | "automation"
  | "frontier";

const PUBLISHED_ICON_TONES: Readonly<Record<string, MaterialResourceTone>> = {
  "asset.item.wood.icon": "wood",
  "asset.item.coal.icon": "coal",
  "asset.item.iron-ore.icon": "iron",
  "asset.item.copper-ore.icon": "copper",
  "asset.item.gold-ore.icon": "gold",
  "asset.item.wood-plank.icon": "plank",
  "asset.item.fireseed.fiber-grass.icon": "fiber",
  "asset.item.fireseed.river-clay.icon": "clay",
  "asset.item.fireseed.flint.icon": "flint",
  "asset.item.fireseed.moss-gel.icon": "moss",
  "asset.item.fireseed.salt-crystal.icon": "salt",
  "asset.item.frontier.limestone.icon": "limestone",
  "asset.item.frontier.quartz-sand.icon": "quartz",
  "asset.item.frontier.sulfur-clay.icon": "sulfur",
  "asset.item.frontier.hardwood.icon": "hardwood",
  "asset.item.frontier.mineral-fiber.icon": "mineral-fiber",
  "asset.item.steam.tar-sand.icon": "tar-sand",
  "asset.item.steam.graphite.icon": "graphite",
  "asset.item.steam.sulfur-crystal.icon": "sulfur-crystal",
  "asset.item.steam.hot-spring-brine.icon": "hot-spring-brine",
  "asset.item.steam.iron-rich-clay.icon": "iron-rich-clay"
};

export function materialResourceToneForIcon(
  iconAssetId: string | null
): MaterialResourceTone {
  if (!iconAssetId) return "frontier";
  if (iconAssetId.startsWith("asset.item.automation.")) return "automation";
  if (iconAssetId.startsWith("asset.item.electric.")) return "electric";
  return PUBLISHED_ICON_TONES[iconAssetId] ?? "frontier";
}

interface MaterialResourceIconProps {
  readonly tone: MaterialResourceTone;
  readonly iconAssetId: string | null;
  readonly label?: string;
  readonly displaySize?: number;
}

/**
 * AG-06's dedicated resource-topbar frame for one canonical Content icon ID.
 * Loading or an unavailable frame intentionally renders no invented glyph.
 */
export function MaterialResourceIcon({
  tone,
  iconAssetId,
  label = iconAssetId ?? "published icon unavailable",
  displaySize = 28
}: MaterialResourceIconProps) {
  const state = useV5ResourceTopbarIcons();
  const frame = state.status === "ready" && iconAssetId
    ? state.assets.frames.get(iconAssetId)
    : undefined;
  const sprite = state.status === "ready" && frame
    ? (() => {
        const rect = frame.rectByDensity[state.assets.density];
        const scale = displaySize / rect[2];
        return (
          <span
            class="v5-resource-topbar-icon-sprite"
            data-resource-icon-density={`${state.assets.density}x`}
            data-visual-asset-id={iconAssetId}
            style={{
              width: `${displaySize}px`,
              height: `${displaySize}px`,
              backgroundImage: `url("${frame.atlasUrl}")`,
              backgroundPosition: `${-rect[0] * scale}px ${-rect[1] * scale}px`,
              backgroundSize: `${frame.atlasSize[0] * scale}px ${frame.atlasSize[1] * scale}px`
            }}
          />
        );
      })()
    : null;
  return (
    <span
      class={`v5-material-icon is-${tone}`}
      data-asset-set-id={iconAssetId ?? undefined}
      data-published-icon-asset-id={iconAssetId ?? undefined}
      data-resource-icon-status={iconAssetId ? state.status : "unavailable"}
      data-resource-icon-display-size={displaySize}
      data-resource-icon-diagnostic={!iconAssetId
        ? "content-icon-unavailable"
        : state.status === "error"
          ? "published-icon-unavailable"
          : undefined}
      role="img"
      aria-label={label}
    >
      {sprite ?? (!iconAssetId || state.status === "error" ? (
        <span class="v5-resource-icon-unavailable" aria-hidden="true">!</span>
      ) : null)}
    </span>
  );
}
