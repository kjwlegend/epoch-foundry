import { writeWorldSurfaceTransitionMaskAssets } from "./write-world-surface-transition-mask-assets";

const result = await writeWorldSurfaceTransitionMaskAssets();
console.log(
  JSON.stringify(
    {
      sourceRoot: result.sourceRoot,
      generatedRoot: result.generatedRoot,
      frameCount: result.frameCount,
      masterPixelSha256: result.masterPixelSha256,
      generatedTreeSha256: result.generatedTreeSha256,
      runtimeApproved: false
    },
    null,
    2
  )
);
