// Takes the look of the front page from the kits: home/kits.css and home/look.js, out of the branch labs-shared, which the kits' own pages use too.
//
//     git fetch origin labs-shared
//     node tools/home_look.mjs [COMMIT]      # the newest of labs-shared, or the commit that is named
//
// Both files say which commit they are from. Nothing is written by hand there: what the front page adds is in home/home.css.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));
const git = (...args) => execFileSync("git", ["-C", repo, ...args], { maxBuffer: 1 << 28 });

/** The two files as they are at `commit`, by name. */
export async function files(commit) {
  const sha = git("rev-parse", "--verify", `${commit}^{commit}`).toString().trim(), dir = mkdtempSync(join(tmpdir(), "labs-shared-"));
  try {
    execFileSync("tar", ["-x", "-C", dir], { input: git("archive", sha, "pages") });
    const { base, css, dressed } = await import(pathToFileURL(join(dir, "pages/parts.mjs")));
    const head = dressed("qmkit-theme", "theme"); // where the kits and the Lean sites keep a visitor's choice of colours, so that it holds here too
    const all = (tag) => [...head.matchAll(new RegExp(`<${tag}>\\n?([\\s\\S]*?)\\n?</${tag}>`, "g"))].map(([, its]) => its);
    const from = `From the branch labs-shared, commit ${sha}, by tools/home_look.mjs. Don't change it here.`;
    return {
      "kits.css": `/* ${from} */\n${[...all("style"), base(), css()].map((it) => it.trim()).join("\n")}\n`,
      "look.js": `// ${from}\n${all("script").map((it) => it.trim()).join("\n")}\n`,
    };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(await files(process.argv[2] ?? "origin/labs-shared"))) writeFileSync(join(repo, "home", name), text);
}
