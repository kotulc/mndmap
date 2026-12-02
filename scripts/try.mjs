/** Try mndmap on mndsite's own docs (mndmap's copy in mndsite/): copy them, lay `samples/mndsite/` over the copy, and build.
 *
 *  Usage: npm run try [-- <mndsite folder>]       (run `npm run build` first)
 *  Pages are read in the site's own `nav_order`.
 *  Writes dist/try/content (the docs with the samples) and dist/try/build (mndmap's output).
 *  The site's deck is written for mndsite's cards view (mndsite/components/CardsView).
 *  Open dist/try/build/_assets/mndmap/index.html, or build mndsite with --content dist/try/build. */

import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { dump, load } from "js-yaml";


const site = resolve(process.argv[2] ?? "mndsite");
const content = resolve("dist/try/content");
const exclude = ["updates/plans.md", "updates/roadmap.md"];

rmSync(content, { recursive: true, force: true });
cpSync(join(site, "docs"), content, { recursive: true });
cpSync(resolve("samples/mndsite"), content, { recursive: true });
const { nav_order = {} } = load(readFileSync(join(site, "mndsite.yaml"), "utf8"));
const settings = resolve("dist/try/mndmap.yaml");
writeFileSync(settings, dump({ nav_order }));

execFileSync(process.execPath, ["dist/cli.js", "build", content, "--out", "dist/try/build", "--config", settings, "--title", "MndSite", "--cards", "--view",
  ...exclude.flatMap((path) => ["--exclude", path])], { stdio: "inherit" });
