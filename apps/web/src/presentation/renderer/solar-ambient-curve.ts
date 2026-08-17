import type { SolarAmbientTintProfileId } from "@fluxloom/content";

export interface SolarAmbientRenderStyle {
  readonly overlayColor: number;
  readonly overlayAlpha: number;
  readonly localLightColor: string;
}

export function solarAmbientRenderStyle(
  clarityPermille: number,
  tintProfileId: SolarAmbientTintProfileId
): SolarAmbientRenderStyle {
  const safeClarity = Math.max(400, Math.min(1_000, clarityPermille));
  const overlayAlpha = (1_000 - safeClarity) / 1_000;
  switch (tintProfileId) {
    case "solar-tint.dawn-warm":
      return {
        overlayColor: 0x4c_2d_28,
        overlayAlpha,
        localLightColor: "rgba(255, 196, 112, 0.92)"
      };
    case "solar-tint.dusk-amber":
      return {
        overlayColor: 0x43_28_25,
        overlayAlpha,
        localLightColor: "rgba(255, 173, 78, 0.94)"
      };
    case "solar-tint.night-cool":
      return {
        overlayColor: 0x0c_20_3a,
        overlayAlpha,
        localLightColor: "rgba(255, 177, 78, 0.96)"
      };
    case "solar-tint.daylight-neutral":
      return {
        overlayColor: 0xff_ff_ff,
        overlayAlpha: 0,
        localLightColor: "rgba(255, 196, 112, 0.90)"
      };
  }
}
