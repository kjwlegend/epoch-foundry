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
  private lastAmbientKey: string | null = null;
  private lastEmitterKey: string | null = null;
  private lastFlameKey: string | null = null;
  private available = false;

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
    const canRender = lighting.status === "available" && !!this.assets;
    this.available = canRender;
    const style = canRender
      ? solarAmbientRenderStyle(
          lighting.ambientClarityPermille,
          lighting.tintProfileId
        )
      : null;
    const emittersActive = !!style && style.overlayAlpha > 0;
    const ambientKey = ambientLightingKey(visible, lighting, style);
    const emitterKey = localEmitterKey(lighting, emittersActive, !!this.assets);
    const flameKey = `${emitterKey}:frame-${animationFrame}`;
    let changed = false;

    if (ambientKey !== this.lastAmbientKey) {
      this.lastAmbientKey = ambientKey;
      this.ambient.clear();
      changed = true;
    }
    if (style && style.overlayAlpha > 0 && changed) {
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

    if (emitterKey !== this.lastEmitterKey) {
      this.lastEmitterKey = emitterKey;
      for (const child of this.localClarity.removeChildren()) child.destroy();
      changed = true;
      if (emittersActive && this.assets) {
        for (const emitter of lighting.emitters) {
          const profile = this.assets.profiles.get(emitter.profileId);
          if (!profile) continue;
          const groundEffect = emitterContainer("solar-emitter", emitter);
          const localMask = emitterSprite(
            profile.localLightMask,
            `${profile.profileId}:local-light-mask`,
            profile.localLightMaskGeometry,
            emitter.position.x,
            emitter.position.y
          );
          localMask.width = emitter.rangeCells * CELL_SIZE * 2;
          localMask.height = emitter.rangeCells * CELL_SIZE * 2;
          // The authored alpha already contains the intended clarity. Let
          // `lighten` choose the strongest overlap without additive bloom.
          localMask.alpha = 1;
          localMask.blendMode = "lighten";
          groundEffect.addChild(localMask);
          this.localClarity.addChild(groundEffect);
        }
      }
    }

    if (flameKey !== this.lastFlameKey) {
      this.lastFlameKey = flameKey;
      for (const child of this.flameContainer.removeChildren()) child.destroy();
      changed = true;
      if (emittersActive && this.assets) {
        for (const emitter of lighting.emitters) {
          const profile = this.assets.profiles.get(emitter.profileId);
          if (!profile) continue;
          const flameEffect = emitterContainer("solar-flame", emitter);
          flameEffect.addChild(emitterSprite(
            profile.flameFrames[animationFrame]!,
            `${profile.profileId}:flame:${animationFrame}`,
            profile.flameGeometry,
            emitter.position.x,
            emitter.position.y
          ));
          this.flameContainer.addChild(flameEffect);
        }
      }
    }
    return changed;
  }

  diagnostics(): {
    readonly emitterCount: number;
    readonly status: "available" | "unavailable";
  } {
    return {
      emitterCount: this.localClarity.children.length,
      status: this.available ? "available" : "unavailable"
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

function ambientLightingKey(
  visible: VisibleCells,
  lighting: RuntimeLightingPresentation,
  style: ReturnType<typeof solarAmbientRenderStyle> | null
): string {
  const bounds = `${visible.minX},${visible.maxX},${visible.minY},${visible.maxY}`;
  if (!style) return `${bounds}:unavailable:${lighting.reason}`;
  return [
    bounds,
    style.overlayColor,
    style.overlayAlpha
  ].join(":");
}

function localEmitterKey(
  lighting: RuntimeLightingPresentation,
  active: boolean,
  assetsReady: boolean
): string {
  if (!active || !assetsReady || lighting.status !== "available") {
    return `inactive:${assetsReady}:${lighting.status}:${lighting.reason}`;
  }
  return [
    "active",
    ...lighting.emitters.map((emitter) => [
      emitter.bindingId,
      emitter.carrierId,
      emitter.profileId,
      emitter.position.x,
      emitter.position.y,
      emitter.rangeCells,
      emitter.clarityPermille
    ].join("/"))
  ].join(":");
}

function emitterContainer(
  label: string,
  emitter: RuntimeLightingPresentation["emitters"][number]
): Container {
  const container = new Container({
    label: `${label}:${emitter.carrierKind}:${emitter.carrierId}`
  });
  container.eventMode = "none";
  return container;
}

function emitterSprite(
  texture: NonNullable<Sprite["texture"]>,
  label: string,
  geometry: { readonly logicalSize: readonly [number, number]; readonly anchor: readonly [number, number] },
  cellX: number,
  cellY: number
): Sprite {
  const sprite = new Sprite({ texture, label });
  sprite.anchor.set(geometry.anchor[0], geometry.anchor[1]);
  sprite.position.set(cellX * CELL_SIZE, cellY * CELL_SIZE);
  sprite.width = geometry.logicalSize[0];
  sprite.height = geometry.logicalSize[1];
  sprite.eventMode = "none";
  return sprite;
}
