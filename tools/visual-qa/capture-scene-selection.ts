import {
  ALL_VISUAL_SCENE_IDS,
  VISUAL_SCENE_IDS,
  type VisualSceneId
} from "./visual-scenarios";

export function visualSceneIdsFromEnvironment(): readonly VisualSceneId[] {
  const requested = process.env.FLUXLOOM_VISUAL_SCENES;
  if (!requested) return VISUAL_SCENE_IDS;

  const ids = requested
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  if (ids.length === 0) {
    throw new Error(
      "FLUXLOOM_VISUAL_SCENES must contain at least one scene ID"
    );
  }

  const allowed = new Set<string>(ALL_VISUAL_SCENE_IDS);
  const invalid = ids.filter((id) => !allowed.has(id));
  if (invalid.length > 0) {
    throw new Error(
      `Unknown visual scene IDs: ${invalid.join(", ")}`
    );
  }

  return [...new Set(ids)] as VisualSceneId[];
}
