import { writeWorldSurfaceEdgeWarpAssets } from "./write-world-surface-edge-warp-assets";

const result = await writeWorldSurfaceEdgeWarpAssets();
console.log(JSON.stringify(result, null, 2));
