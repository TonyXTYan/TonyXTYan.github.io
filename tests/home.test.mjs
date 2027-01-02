// The front page: what it takes from the kits, and that its parts fit together.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { files } from "../tools/home_look.mjs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const page = read("index.html"), all = (pattern) => [...page.matchAll(pattern)].map(([, it]) => it);

test("home/ has the kits' styles and menu as labs-shared had them", async (t) => {
  const [, commit] = /labs-shared, commit ([0-9a-f]{40})/.exec(read("home/kits.css"));
  try {
    execFileSync("git", ["-C", fileURLToPath(new URL("..", import.meta.url)), "cat-file", "-e", `${commit}^{commit}`], { stdio: "ignore" });
  } catch {
    return t.skip("that commit isn't fetched (git fetch origin labs-shared)");
  }
  for (const [name, text] of Object.entries(await files(commit))) assert.ok(read(`home/${name}`) === text, `home/${name} differs: node tools/home_look.mjs ${commit}`);
});

test("every link within the page leads somewhere, and no name is there twice", () => {
  const ids = all(/\sid="([^"]+)"/g);
  assert.equal(new Set(ids).size, ids.length);
  for (const to of all(/href="#([^"]+)"/g)) assert.ok(ids.includes(to), `#${to}`);
});

test("a clip costs nothing until it plays, makes no sound, and has a still", () => {
  const clips = page.match(/<video\b[^>]*>/g);
  assert.ok(clips.length);
  for (const clip of clips) for (const it of ["data-auto", "muted", "playsinline", 'preload="none"', 'poster="']) assert.ok(clip.includes(it), `${it} in ${clip}`);
});

test("a picture for the dark has one for the light", () => {
  const of = (mode) => all(new RegExp(`class="when-${mode}"[^>]* src="([^"]+)-${mode}\\.`, "g"));
  assert.ok(of("dark").length);
  assert.deepEqual(of("dark"), of("light"));
});

test("a row's pictures add up", () => {
  for (const [, n, sum, its] of page.matchAll(/<ul class="pics" style="--n:(\d+);--sum:([\d.]+)[^>]*>([\s\S]*?)<\/ul>/g)) {
    const shapes = [...its.matchAll(/<li style="--r:([\d.]+)"/g)].map(([, r]) => Number(r));
    assert.equal(shapes.length, Number(n));
    assert.ok(Math.abs(shapes.reduce((a, b) => a + b, 0) - sum) < 0.01, `${sum} for ${shapes}`);
  }
});
