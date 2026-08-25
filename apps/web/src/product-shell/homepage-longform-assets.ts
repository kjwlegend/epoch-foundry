import automationMaterial1x from "../site-assets/homepage-v0.1.2-longform-v1/material-automation@1x.webp?no-inline";
import automationMaterial2x from "../site-assets/homepage-v0.1.2-longform-v1/material-automation@2x.webp?no-inline";
import electricMaterial1x from "../site-assets/homepage-v0.1.2-longform-v1/material-electric@1x.webp?no-inline";
import electricMaterial2x from "../site-assets/homepage-v0.1.2-longform-v1/material-electric@2x.webp?no-inline";
import frontierMaterial1x from "../site-assets/homepage-v0.1.2-longform-v1/material-frontier@1x.webp?no-inline";
import frontierMaterial2x from "../site-assets/homepage-v0.1.2-longform-v1/material-frontier@2x.webp?no-inline";
import planetaryMaterial1x from "../site-assets/homepage-v0.1.2-longform-v1/material-planetary@1x.webp?no-inline";
import planetaryMaterial2x from "../site-assets/homepage-v0.1.2-longform-v1/material-planetary@2x.webp?no-inline";
import starseedMaterial1x from "../site-assets/homepage-v0.1.2-longform-v1/material-starseed@1x.webp?no-inline";
import starseedMaterial2x from "../site-assets/homepage-v0.1.2-longform-v1/material-starseed@2x.webp?no-inline";
import steamMaterial1x from "../site-assets/homepage-v0.1.2-longform-v1/material-steam@1x.webp?no-inline";
import steamMaterial2x from "../site-assets/homepage-v0.1.2-longform-v1/material-steam@2x.webp?no-inline";
import coreForest1x from "../site-assets/homepage-v0.1.2-longform-v1/core-source-forest@1x.webp?no-inline";
import coreForest2x from "../site-assets/homepage-v0.1.2-longform-v1/core-source-forest@2x.webp?no-inline";
import automationEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-05-automation@1x.webp?no-inline";
import automationEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-05-automation@2x.webp?no-inline";
import electricEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-04-electric@1x.webp?no-inline";
import electricEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-04-electric@2x.webp?no-inline";
import fireseedEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-01-fireseed@1x.webp?no-inline";
import fireseedEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-01-fireseed@2x.webp?no-inline";
import frontierEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-02-frontier@1x.webp?no-inline";
import frontierEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-02-frontier@2x.webp?no-inline";
import planetaryEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-06-planetary@1x.webp?no-inline";
import planetaryEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-06-planetary@2x.webp?no-inline";
import starseedEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-07-starseed@1x.webp?no-inline";
import starseedEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-07-starseed@2x.webp?no-inline";
import steamEra1x from "../site-assets/homepage-v0.1.2-longform-v1/era-03-steam@1x.webp?no-inline";
import steamEra2x from "../site-assets/homepage-v0.1.2-longform-v1/era-03-steam@2x.webp?no-inline";
import automationResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-automation@1x.webp?no-inline";
import automationResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-automation@2x.webp?no-inline";
import electricResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-electric@1x.webp?no-inline";
import electricResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-electric@2x.webp?no-inline";
import fireseedResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-fireseed@1x.webp?no-inline";
import fireseedResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-fireseed@2x.webp?no-inline";
import frontierResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-frontier@1x.webp?no-inline";
import frontierResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-frontier@2x.webp?no-inline";
import planetaryResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-planetary@1x.webp?no-inline";
import planetaryResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-planetary@2x.webp?no-inline";
import starseedResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-starseed@1x.webp?no-inline";
import starseedResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-starseed@2x.webp?no-inline";
import steamResource1x from "../site-assets/homepage-v0.1.2-longform-v1/resource-steam@1x.webp?no-inline";
import steamResource2x from "../site-assets/homepage-v0.1.2-longform-v1/resource-steam@2x.webp?no-inline";

export type HomepageSiteAssetSlot =
  | "core.source-forest"
  | "era.01-fireseed"
  | "era.02-frontier"
  | "era.03-steam"
  | "era.04-electric"
  | "era.05-automation"
  | "era.06-planetary"
  | "era.07-starseed"
  | `resource.${"fireseed" | "frontier" | "steam" | "electric" | "automation" | "planetary" | "starseed"}`
  | `material.${"frontier" | "steam" | "electric" | "automation" | "planetary" | "starseed"}`;

export interface HomepageSiteAsset {
  readonly src: string;
  readonly srcSet: string;
}

const assets: Record<HomepageSiteAssetSlot, HomepageSiteAsset> = {
  "core.source-forest": image(coreForest1x, coreForest2x),
  "era.01-fireseed": image(fireseedEra1x, fireseedEra2x),
  "era.02-frontier": image(frontierEra1x, frontierEra2x),
  "era.03-steam": image(steamEra1x, steamEra2x),
  "era.04-electric": image(electricEra1x, electricEra2x),
  "era.05-automation": image(automationEra1x, automationEra2x),
  "era.06-planetary": image(planetaryEra1x, planetaryEra2x),
  "era.07-starseed": image(starseedEra1x, starseedEra2x),
  "resource.fireseed": image(fireseedResource1x, fireseedResource2x),
  "resource.frontier": image(frontierResource1x, frontierResource2x),
  "resource.steam": image(steamResource1x, steamResource2x),
  "resource.electric": image(electricResource1x, electricResource2x),
  "resource.automation": image(automationResource1x, automationResource2x),
  "resource.planetary": image(planetaryResource1x, planetaryResource2x),
  "resource.starseed": image(starseedResource1x, starseedResource2x),
  "material.frontier": image(frontierMaterial1x, frontierMaterial2x),
  "material.steam": image(steamMaterial1x, steamMaterial2x),
  "material.electric": image(electricMaterial1x, electricMaterial2x),
  "material.automation": image(automationMaterial1x, automationMaterial2x),
  "material.planetary": image(planetaryMaterial1x, planetaryMaterial2x),
  "material.starseed": image(starseedMaterial1x, starseedMaterial2x)
};

export function homepageSiteAsset(slot: HomepageSiteAssetSlot): HomepageSiteAsset {
  return assets[slot];
}

function image(src: string, twoX: string): HomepageSiteAsset {
  return { src, srcSet: `${src} 1x, ${twoX} 2x` };
}
