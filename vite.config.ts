import { defineConfig } from "vite";

export default defineConfig(({ command, isPreview }) => ({
  // Prefer the TypeScript sources even when an IDE emitted sibling .js files.
  resolve: {
    extensions: [".ts", ".tsx", ".mts", ".mjs", ".js", ".jsx", ".json"],
  },
  base: command === "build" || isPreview ? "/stimmraum/" : "/",
}));
