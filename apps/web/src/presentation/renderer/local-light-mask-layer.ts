import "pixi.js/advanced-blend-modes";
import { Container, Graphics, Sprite } from "pixi.js";
import { CELL_SIZE, type VisibleCells } from "../camera/world-camera";
import type {
  RuntimeLightingPresentation
} from "../../application/lighting-presentation-model";
import { solarAmbientRenderStyle } from "./solar-ambient-curve";
import type {
  V5FireseedLightingEffectsAssetSet
} from "./v5-fireseed-lighting-effects-manifest";

const AMBIENT_OVERSCAN_CELLS = 3;

/**
 * Ground lighting and flame intentionally live in separate fixed containers.
 * The local mask is composited above terrain but below every contact shadow;
 * the flame is mounted after the published emissive pass and before function.
 */
export class LocalLightMaskLayer {
  readonly groundContainer = new Container({ label: "solar-ground-lighting" });
  readonly flameContainer = new Container({ label: "solar-flame" });
  readonly ambient = new Graphics({ label: "solar-ambient" });
  readonly localClarity = new Container({ label: "solar-local-clarity-max" });
  private lastKey: string | null = null;

  constructor(
    private readonly assets: V5FireseedLightingEffectsAssetSet | null
  ) {
    this.groundContainer.eventMode = "none";
    this.flameContainer.eventMode = "none";
    this.ambient.eventMode = "none";
    this.localClarity.eventMode = "none";
    this.groundContainer.addChild(this.ambient, this.localClarity);
  }

  draw(
    visible: VisibleCells,
    lighting: RuntimeLightingPresentation,
    presentationTimeSeconds: number,
    reducedMotion: boolean
  ): boolean {
    const animationFrame = lightingEffectAnimationFrame(
      presentationTimeSeconds,
      reducedMotion
    );
    const key = `${lightingKey(visible, lighting, animationFrame)}:${
      this.assets ? "assets-ready" : "assets-unavailable"
    }`;
    if (key === this.lastKey) return false;
    this.lastKey = key;
    this.ambient.clear();
    for (const child of this.localClarity.removeChildren()) {
      child.destroy();
    }
    for (const child of this.flameContainer.removeChildren()) {
      child.destroy();
    }

    if (lighting.status !== "available" || !this.assets) {
      return true;
    }
    const style = solarAmbientRenderStyle(
      lighting.ambientClarityPermille,
      lighting.tintProfileId
    );
    if (style.overlayAlpha > 0) {
      const minX = (visible.minX - AMBIENT_OVERSCAN_CELLS) * CELL_SIZE;
      const minY = (visible.minY - AMBIENT_OVERSCAN_CELLS) * CELL_SIZE;
      const width = (
        visible.maxX - visible.minX + 1 + AMBIENT_OVERSCAN_CELLS * 2
      ) * CELL_SIZE;
      const height = (
        visible.maxY - visible.minY + 1 + AMBIENT_OVERSCAN_CELLS * 2
      ) * CELL_SIZE;
      this.ambient
        .rect(minX, minY, width, height)
        .fill({ color: style.overlayColor, alpha: style.overlayAlpha });
    }
    // The presentation model normally omits emitters during daylight. Keep
    // this renderer boundary defensive so stale/malformed emitter input can
    // never paint a daylight-sized glow.
    if (style.overlayAlpha <= 0) return true;

    for (const emitter of lighting.emitters) {
      const profile = this.assets.profiles.get(emitter.profileId);
      if (!profile) continue;
      const groundEffect = new Container({
        label: `solar-emitter:${emitter.carrierKind}:${emitter.carrierId}`
      });
      const flameEffect = new Container({
        label: `solar-flame:${emitter.carrierKind}:${emitter.carrierId}`
      });
      groundEffect.eventMode = "none";
      flameEffect.eventMode = "none";
      const centerX = emitter.position.x * CELL_SIZE;
      const centerY = emitter.position.y * CELL_SIZE;
      const createSprite = (
        texture: NonNullable<typeof profile.identity>,
        label: string,
        geometry: typeof profile.flameGeometry
      ): Sprite => {
        const sprite = new Sprite({ texture, label });
        sprite.anchor.set(geometry.anchor[0], geometry.anchor[1]);
        sprite.position.set(centerX, centerY);
        sprite.width = geometry.logicalSize[0];
        sprite.height = geometry.logicalSize[1];
        sprite.eventMode = "none";
        return sprite;
      };
      const flame = createSprite(
        profile.flameFrames[animationFrame]!,
        `${profile.profileId}:flame:${animationFrame}`,
        profile.flameGeometry
      );
      const localMask = createSprite(
        profile.localLightMask,
        `${profile.profileId}:local-light-mask`,
        profile.localLightMaskGeometry
      );
      localMask.width = emitter.rangeCells * CELL_SIZE * 2;
      localMask.height = emitter.rangeCells * CELL_SIZE * 2;
      // The accepted mask pixels already encode the profile clarity in their
      // alpha channel. Multiplying by clarity again squares the intended
      // contribution (0.55 -> 0.30 for a torch) and makes it disappear below
      // the night ambient. Keep the authored falloff intact and let `lighten`
      // select the strongest overlapping contribution without additive bloom.
      localMask.alpha = 1;
      localMask.blendMode = "lighten";
      groundEffect.addChild(localMask);
      flameEffect.addChild(flame);
      this.localClarity.addChild(groundEffect);
      this.flameContainer.addChild(flameEffect);
    }
    return true;
  }

  diagnostics(): {
    readonly emitterCount: number;
    readonly status: "available" | "unavailable";
  } {
    return {
      emitterCount: this.localClarity.children.length,
      status: this.lastKey?.includes("unavailable")
        ? "unavailable"
        : "available"
    };
  }
}

export function lightingEffectAnimationFrame(
  presentationTimeSeconds: number,
  reducedMotion: boolean
): 0 | 1 | 2 | 3 | 4 | 5 {
  if (reducedMotion) return 2;
  const safeSeconds = Number.isFinite(presentationTimeSeconds)
    ? Math.max(0, presentationTimeSeconds)
    : 0;
  return (Math.floor(safeSeconds * 10) % 6) as 0 | 1 | 2 | 3 | 4 | 5;
}

function lightingKey(
  visible: VisibleCells,
  lighting: RuntimeLightingPresentation,
  animationFrame: number
): string {
  const bounds = `${visible.minX},${visible.maxX},${visible.minY},${visible.maxY}`;
  if (lighting.status !== "available") {
    return `${bounds}:unavailable:${lighting.reason}`;
  }
  return [
    bounds,
    lighting.simulationTick,
    lighting.ambientClarityPermille,
    lighting.tintProfileId,
    animationFrame,
    ...lighting.emitters.map((emitter) => [
      emitter.bindingId,
      emitter.carrierId,
      emitter.position.x,
      emitter.position.y,
      emitter.rangeCells,
      emitter.clarityPermille
    ].join("/"))
  ].join(":");
}
