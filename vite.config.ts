/** Two builds. `--mode lib`: the library (`src/lib.ts` as ESM and `style.css`) in `dist/lib`, its
 *  dependencies left for the host's bundler. Otherwise: the static deck app (`index.html`) in
 *  `dist/app`, with relative paths so it runs from any folder or static host. */
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";


// What the library leaves to the host: React (a peer) and its own dependencies
const EXTERNAL = /^(react|react-dom|@xyflow\/react|js-yaml|@dagrejs\/dagre|d3-shape)(\/|$)/;

export default defineConfig(({ mode }) => mode === "lib"
  ? {
    plugins: [react()],
    build: {
      outDir: "dist/lib",
      copyPublicDir: false,
      lib: { entry: "src/lib.ts", formats: ["es"], fileName: "mndmap" },
      rollupOptions: { external: (id) => EXTERNAL.test(id), output: { assetFileNames: "style.css" } },
    },
  }
  : { base: "./", plugins: [react()], build: { outDir: "dist/app" } });
