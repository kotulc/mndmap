/** Serve `npm run try`'s output inside mndmap's copy of mndsite; rebuild on every edit.
 *
 *  Usage: npm run dev
 *  Watches src/, samples/ and the copy's docs/ and site/; the site (see scripts/shell.mjs) is at
 *  http://localhost:7350, and reloads itself as ingest rewrites its pages. */

import { execFileSync } from "node:child_process";
import { existsSync, watch } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { ingest_shell, prepare_shell, serve_shell, shell } from "./shell.mjs";


const PORT = 7350;
let timer = null;


/** Bundle and compile mndmap, build the site's docs with the samples, and ingest them. */
function rebuild() {
  try {
    execFileSync("npm", ["run", "build", "--silent"], { stdio: "inherit", shell: true });
    execFileSync(process.execPath, ["scripts/try.mjs"], { stdio: "inherit" });
    ingest_shell();
  } catch {
    console.log("[dev] build failed; waiting for the next edit");
  }
}

// One dev at a time: a second would rebuild and clear the copy under the first
const busy = await new Promise((done) => {
  const probe = createServer().once("error", () => done(true));
  probe.listen(PORT, () => probe.close(() => done(false)));
});
if (busy) {
  console.log(`[dev] :${PORT} is in use (another npm run dev?); stop it first`);
  process.exit(1);
}

prepare_shell();
rebuild();
const next = serve_shell(PORT);
process.on("exit", () => next.kill());

// Any edit: rebuild once things settle (not the copy's pages/, which ingest writes)
for (const dir of ["src", "samples", join(shell, "docs"), join(shell, "site")].filter(existsSync)) {
  watch(dir, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 200);
  });
}
