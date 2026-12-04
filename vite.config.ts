/** The static deck app (`index.html`, `src/app/`), built with relative paths so it runs from any
 *  folder or static host. */
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";


export default defineConfig({
  base: "./",
  plugins: [react()],
});
