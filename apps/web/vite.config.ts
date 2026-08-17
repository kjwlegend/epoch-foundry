import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { createV5RuntimeVisualPublicationPlugin } from "./vite-v5-runtime-publication";

export default defineConfig({
  plugins: [preact(), createV5RuntimeVisualPublicationPlugin()],
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
    sourcemap: true
  }
});
