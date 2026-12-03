/** Run mndmap's copy of mndsite (`mndsite/`, copied from its c797ebc, updated to e5a760a) around mndmap's output.
 *
 *  The copy is ours to change; its mndsite.yaml points content at dist/try/build. Its packages
 *  are installed once per lockfile, and Next starts on a fresh cache each time. */

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";


export const shell = resolve("mndsite");
const installed = join(shell, "node_modules/.lock-hash");


/** Install the copy's packages when its lockfile changed, and drop Next's cache. */
export function prepare_shell() {
  const lock = createHash("sha1").update(readFileSync(join(shell, "package-lock.json"))).digest("hex");
  if (!existsSync(installed) || readFileSync(installed, "utf8") !== lock) {
    console.log("[shell] installing mndsite's packages (once per lockfile)");
    execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: shell, stdio: "inherit", shell: true });
    writeFileSync(installed, lock);
  }
  rmSync(join(shell, ".next-dev"), { recursive: true, force: true });
  // Ingest's reading-cards step needs Next to find pages/ before ingest has written it
  mkdirSync(join(shell, "pages"), { recursive: true });
}


/** Ingest the try build into the copy. */
export function ingest_shell() {
  execFileSync(process.execPath, ["scripts/ingest.js"], { cwd: shell, stdio: "inherit" });
}


/** Start `next dev` in the copy; returns the child process. */
export function serve_shell(port) {
  const next = join(shell, "node_modules/next/dist/bin/next");
  return spawn(process.execPath, [next, "dev", "-p", String(port)], { cwd: shell, stdio: "inherit" });
}
