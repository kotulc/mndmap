/** Three builds. `--mode lib`: the library (`src/lib.ts` as ESM and `style.css`), its colormaps alone
 *  (`src/colormap.ts`), its before-and-after picture alone (`src/player/Wipe.tsx`) and the command (`src/cli.ts`) in `dist/lib`; `--mode colormap`: the colormaps
 *  again as CommonJS, for a host's `require` (jest). Dependencies are left for the host's bundler or
 *  Node. Otherwise: the static deck app (`index.html`) in
 *  `dist/app`, with relative paths so it runs from any folder or static host. */
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";


// What the library leaves to the host: React (a peer) and its own dependencies
const EXTERNAL = /^(node:|(react|react-dom|@xyflow\/react|js-yaml|@dagrejs\/dagre|d3-hierarchy|d3-shape|marked)(\/|$))/;

export default defineConfig(({ mode }) => mode === "colormap"
  ? {
    build: {
      outDir: "dist/lib",
      emptyOutDir: false,
      copyPublicDir: false,
      lib: { entry: "src/colormap.ts", formats: ["cjs"], fileName: () => "colormap.cjs" },
    },
  }
  : mode === "lib"
  ? {
    plugins: [react()],
    build: {
      outDir: "dist/lib",
      copyPublicDir: false,
      lib: { entry: { mndmap: "src/lib.ts", colormap: "src/colormap.ts", library: "src/library/index.ts", wipe: "src/player/Wipe.tsx", cli: "src/cli.ts" }, formats: ["es"], fileName: (_, name) => `${name}.js` },
      rollupOptions: {
        external: (id) => EXTERNAL.test(id),
        output: { assetFileNames: "style.css", banner: (chunk) => chunk.name === "cli" ? "#!/usr/bin/env node" : "" },
      },
    },
  }
  : {
    base: "./",
    plugins: [react()],
    // The sample deck finds its picture beside it, by its own name
    build: { outDir: "dist/app", rollupOptions: { output: { assetFileNames: ({ name, names }) => (names?.[0] ?? name)?.endsWith(".png") ? "assets/[name][extname]" : "assets/[name]-[hash][extname]" } } },
  });
