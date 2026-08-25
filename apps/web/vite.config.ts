import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { createV5RuntimeVisualPublicationPlugin } from "./vite-v5-runtime-publication";

export default defineConfig({
  plugins: [
    preact({
      // Prefresh retains every rendered VNode in an unbounded module-level Map.
      // Long-running simulation sessions therefore grow continuously in dev and
      // eventually stutter or crash. Full-page Vite reloads remain available.
      prefreshEnabled: false,
    }),
    createV5RuntimeVisualPublicationPlugin(),
  ],
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
    sourcemap: true
  }
});
