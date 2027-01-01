// The count of what visits download, on a site small enough to add up by hand.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fresh } from "../pages/fresh.mjs";
import { lasting } from "../pages/lasting.mjs";
import { offline, worker } from "../pages/parts.mjs";
import { visits } from "./visits.mjs";

const PICTURE = 1000, FILM = 50000;
/** A site with two clips, of which the first is on screen at once. */
function site(folder, name, { change = "", mine }) {
  const out = join(folder, name), put = (file, text) => { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), text); };
  const card = (it) => `<img src="${it}.webp"><video src="${it}.mp4"></video>`;
  put("index.html", `<script src="a.js"></script>${card("one")}${card("two")}${mine ? offline("", { only: "files" }) : ""}`);
  put("a.js", "// the same in every build"); // a.js and b.js go by one version, so a change to b.js gives a.js another address
  put("b.js", change);
  for (const it of ["one", "two"]) { put(`${it}.webp`, it[0].repeat(PICTURE)); put(`${it}.mp4`, it[0].repeat(FILM)); }
  if (mine) put("sw.js", worker());
  fresh(out);
  if (mine) lasting(out);
  return out;
}

test("without the worker a build sends everything again, and with it only what has changed", async () => {
  const folder = mkdtempSync(join(tmpdir(), "visits-"));
  try {
    const all = { webp: 2 * PICTURE, mp4: 2 * FILM }, some = ({ webp = 0, mp4 = 0 }) => ({ webp, mp4 });
    const before = await visits(site(folder, "a1", {}), site(folder, "a2", { change: "// b" }), undefined, { first: 2, scroll: true });
    assert.deepEqual(["first", "an hour later", "after a build"].map((it) => some(before[it])), [all, { webp: 0, mp4: 0 }, all]);
    const after = await visits(site(folder, "b1", { mine: true }), site(folder, "b2", { mine: true, change: "// b" }), undefined, { first: 2, scroll: true });
    assert.deepEqual(["first", "an hour later", "after a build"].map((it) => some(after[it])), [all, { webp: 0, mp4: 0 }, { webp: 0, mp4: 0 }]);
    assert.ok(before["after a build"].js > 0);
    assert.equal(after["after a build"].js ?? 0, 0, "a.js is made from the one before");
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
