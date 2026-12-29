// The page of all kits: tools/physics_kits.mjs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { address, kits, known } from "../tools/pages/parts.mjs";
import { changed } from "../tools/pages/take.mjs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const page = read("PhysicsKits/index.html");
const links = [...page.matchAll(/href="([^"]+)"/g)].map((it) => it[1]);

test("the page is what the tool writes, from the shared pages as they were taken", () => {
  execFileSync(process.execPath, ["tools/physics_kits.mjs", "--check"], { cwd: new URL("..", import.meta.url) });
  assert.deepEqual(changed(), []);
});

test("every lab of every kit is in the list once", () => {
  const list = page.slice(page.indexOf('<details class="every"'), page.indexOf("</details>"));
  const its = [...list.matchAll(/<a href="([^"]+)"/g)].map((it) => it[1]).sort();
  const all = kits.flatMap((kit) => known(kit.name).map((name) => address(kit.name, name).replace("https://tonyxtyan.github.io", ""))).sort();
  assert.deepEqual(its, all);
  assert.equal(new Set(its).size, its.length);
  assert.ok(page.includes(`All ${all.length} labs by name`));
});

test("a kit whose labs are still to come leads to its code, and no filter leads to nothing", () => {
  for (const kit of kits.filter(({ name }) => !known(name).length)) {
    const row = page.slice(page.indexOf(`<section class="kit" data-kit="${kit.name}"`)).split("</section>")[0];
    assert.match(row, /Labs are on the way/, kit.name);
    assert.ok(row.includes(kit.code) && !row.includes(new URL(kit.site).pathname), kit.name);
    assert.doesNotMatch(page, new RegExp(`name="kit" value="${kit.name}"`));
  }
  assert.doesNotMatch(page, /<small>0<\/small>/);
});

test("links stay on this site, or go to Tony's repositories, but for the typeface of the headings", () => {
  for (const to of links.filter((it) => !it.startsWith("https://fonts.googleapis.com/"))) assert.match(to, /^(\/|#|data:,$|https:\/\/tonyxtyan\.github\.io\/PhysicsKits\/$|https:\/\/github\.com\/TonyXTYan\/)/);
});

test("the pinned commit of assets-only has every picture, and no picture there is left over", (t) => {
  const repo = new URL("..", import.meta.url);
  let there;
  try {
    there = execFileSync("git", ["ls-tree", "--name-only", read("assets-only.lock").trim(), "assets/kits/"], { cwd: repo, stdio: ["ignore", "pipe", "ignore"] }).toString().split("\n").filter(Boolean);
  } catch {
    return t.skip("the pinned commit is not fetched");
  }
  const asked = [...new Set([...page.matchAll(/src="\.\.\/([^"]+)"/g)].map((it) => it[1]))];
  assert.deepEqual(asked.sort(), there.sort());
});

test("old and misspelt addresses go on to the page", () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(read("404.html"))[1];
  const lands = (pathname) => {
    let to = null;
    new Function("location", script)({ pathname, search: "?q=bell", hash: "", replace: (url) => { to = url; } });
    return to;
  };
  for (const path of ["/PhysicKit/", "/PhysicsKit/", "/PhysicKits/", "/physicskits/"]) assert.equal(lands(path), "/PhysicsKits/?q=bell", path);
  assert.equal(lands("/PhysicsKits/nothing"), null, "no loop");
  assert.equal(lands("/thermokit/"), "/ThermoKit/?q=bell");
});
