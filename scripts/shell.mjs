/** Run mndsite as a read-only shell around mndmap's output, in an exported copy.
 *
 *  `../mndsite` is only read: its HEAD is exported (`git archive`) into dist/shell, its
 *  node_modules are linked, and the copy gets its own mndsite.yaml (content: dist/try/build;
 *  components: the copy's own plus mndmap's site/components). Ingest and `next dev` run there. */

import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";


const shell = resolve("dist/shell");
const stamp = join(shell, ".commit");
const components = resolve("site/components");


/** Export the site's HEAD into dist/shell, unless that commit is already there. */
export function export_shell(site) {
  const commit = execFileSync("git", ["-C", site, "rev-parse", "HEAD"]).toString().trim();
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === commit) return;

  // Drop the node_modules link on its own first, so removing the copy never reaches the site
  rmSync(join(shell, "node_modules"), { force: true });
  rmSync(shell, { recursive: true, force: true });
  mkdirSync(shell, { recursive: true });

  const archive = execFileSync("git", ["-C", site, "archive", "--format=tar", commit], { maxBuffer: 1 << 30 });
  execFileSync("tar", ["-xf", "-"], { cwd: shell, input: archive });
  symlinkSync(join(site, "node_modules"), join(shell, "node_modules"), "junction");
  // Ingest's reading-cards step needs Next to find pages/ before ingest has written it
  mkdirSync(join(shell, "pages"));

  // The copy's config, with content pointed at mndmap's build
  const yaml = readFileSync(join(shell, "mndsite.yaml"), "utf8");
  writeFileSync(join(shell, "mndsite.yaml"), yaml.replace(/^content: .*$/m, "content: ../try/build"));
  writeFileSync(stamp, commit);
  console.log(`[shell] exported mndsite ${commit.slice(0, 7)} into dist/shell`);
}


/** Lay mndmap's components over the copy's own, then ingest the try build. */
export function ingest_shell() {
  if (existsSync(components)) cpSync(components, join(shell, "site/components"), { recursive: true });
  execFileSync(process.execPath, ["scripts/ingest.js"], { cwd: shell, stdio: "inherit" });
}


/** Start `next dev` in the copy; returns the child process. */
export function serve_shell(port) {
  const next = join(shell, "node_modules/next/dist/bin/next");
  return spawn(process.execPath, [next, "dev", "-p", String(port)], { cwd: shell, stdio: "inherit" });
}
