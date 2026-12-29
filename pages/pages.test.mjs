import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { theorems } from "./take.mjs";
import { about, abstract, address, bar, base, below, belowCss, checks, css, dressed, finder, foot, intro, kits, known, LEVELS, list, related, slug, TAGS } from "./parts.mjs";
import { write, wrong } from "./site.mjs";

test("every lab has an area, a level, tags that a menu has, and related labs that are there", () => {
  for (const { name: kit, soon } of kits) {
    assert.ok(known(kit).length || soon, `${kit} has no lab, and kits.json has no "soon" for it`);
    for (const lab of known(kit)) {
      const it = about(kit, lab);
      assert.ok(it.title && it.area && LEVELS.includes(it.level), `${kit}/${lab}`);
      assert.ok(it.tags.length && it.tags.every((tag) => TAGS[tag]), `${kit}/${lab}: ${it.tags}`);
      assert.ok(it.related.length, `${kit}/${lab} has no related lab`);
      for (const to of it.related) {
        const [there, name] = /^(\w+Kit)\/(.+)$/.exec(to)?.slice(1) ?? [kit, to];
        assert.ok(known(there).includes(name), `${kit}/${lab} leads to ${to}`);
        assert.ok(there !== kit || name !== lab, `${kit}/${lab} leads to itself`);
      }
    }
  }
});

test("the parts say what they should, and nothing is left unfilled", () => {
  const card = (name) => `<a href="${name}/"><h3>${name}</h3></a>`;
  for (const { name: kit } of kits) {
    const names = known(kit);
    const text = [bar({ kit, home: "../" }), finder({ kit, names }), list({ kit, names, card }), foot({ kit }), names.length ? below({ kit, name: names[0], card, links: [] }) : "", dressed("a", "b"), ...names.map((name) => related({ kit, name, card }))].join("");
    assert.doesNotMatch(text, /undefined|NaN|\[object/, kit);
    for (const name of names) assert.equal(text.split(`data-name="${name}"`).length, 2, `${kit}/${name} is in the list once`);
  }
  assert.match(list({ kit: "QMKit", names: [...known("QMKit"), "new"], card }), /<h2>More labs<\/h2>/);
  assert.equal(list({ kit: "GRKit", names: known("GRKit"), card }).split("<h2>").length, 2, "a few labs stand under one heading");
  assert.equal(address("SRKit", "ring"), "https://tonyxtyan.github.io/SRKit/lab/ring/");
  assert.equal(address("ThermoKit", "carnot"), "https://tonyxtyan.github.io/ThermoKit/#carnot");
});

test("the film beside a kit's name has a still, words for it, and one page to go on to", () => {
  const html = intro({ film: "media/a.mp4", still: "media/a.webp", label: "An apple & a man", more: { to: "lab/a/", words: "Open this lab", at: true } });
  assert.match(html, /preload="none"/);
  assert.match(html, /poster="media\/a\.webp" src="media\/a\.mp4" aria-label="An apple &(amp|#38); a man"/);
  assert.match(html, /<a href="lab\/a\/" data-at>Open this lab<\/a>/);
  assert.doesNotMatch(intro({ film: "a.mp4", still: "a.webp", label: "a" }), /<a|undefined/);
});

test("a kit's own labels are in its list, in small letters as an address is read, and in no menu", () => {
  const card = (name) => name;
  const names = known("QMKit");
  assert.match(list({ kit: "QMKit", names, card, labels: { hydrogen: ["course_QM1"] } }), /data-name="hydrogen"[^>]* data-labels="course_qm1"/);
  assert.doesNotMatch(list({ kit: "QMKit", names, card }), /data-labels/);
  assert.doesNotMatch(finder({ kit: "QMKit", names }), /course_/i);
});

test("no area, level or tag has the same word in an address as another", () => {
  for (const { name: kit } of kits) {
    const all = [...new Set(known(kit).map((lab) => slug(about(kit, lab).area))), ...LEVELS.map(slug), ...Object.keys(TAGS)];
    assert.equal(new Set(all).size, all.length, kit);
  }
});

test("the sheets are whole, and the one for the bottom of a page touches nothing else on it", () => {
  for (const sheet of [css(), base(), belowCss()]) assert.equal(sheet.split("{").length, sheet.split("}").length);
  const rules = belowCss().replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*{/g, "").matchAll(/([^{}]+){/g);
  for (const [, selectors] of rules) for (const it of selectors.split(/,(?![^(]*\))/)) assert.match(it, /\.below|\[data-kit|a\.all-labs/);
});

test("a kit says what it can do, and how to get at it", () => {
  for (const { name, can } of kits) assert.match(abstract(name, 12), /\. Try it in 12 labs that run in your browser, or [^{}]+\.$/, `${name}: ${can}`);
});

test("the panel of filters has no fieldset, which Safari lays out in another way", () => {
  assert.doesNotMatch(finder({ kit: "QMKit", names: known("QMKit") }), /fieldset|legend/);
});

test("a kit whose first labs are still to come has a page that says so, and nothing leads to a site that isn't there", () => {
  for (const { name: kit, code, soon } of kits.filter(({ name }) => !known(name).length)) {
    assert.ok(abstract(kit, 0).endsWith(soon) && !/\d labs/.test(abstract(kit, 0)), kit);
    assert.match(list({ kit, names: [], card: String }), /The first labs are on the way/);
    assert.doesNotMatch(finder({ kit, names: [] }), /class="find"/);
    assert.ok(foot({ kit: "QMKit" }).includes(`<a href="${code}">${kit}</a>`));
  }
});

test("the site of a kit is built from its folder of labs, and a lab that is half there is told", () => {
  const root = mkdtempSync(join(tmpdir(), "kit-"));
  const lab = join(root, "labs/new-lab");
  mkdirSync(lab, { recursive: true });
  mkdirSync(join(root, "js"));
  writeFileSync(join(root, "js/kit.js"), "export const two = 2;\n");
  assert.equal(wrong("CMKit", root).length, 5);
  writeFileSync(join(lab, "lab.json"), JSON.stringify({ line: "Pull it & let go.", docs: ["README.md", "", "The README"] }));
  writeFileSync(join(lab, "lab.html"), '<section class="demo"></section>');
  writeFileSync(join(lab, "lab.js"), 'import "../../js/kit.js";\n');
  writeFileSync(join(lab, "picture.svg"), "<svg/>");
  assert.deepEqual(wrong("CMKit", root).map((it) => it.split(" ")[0]), ["labs/new-lab/"]);
  const out = join(root, "out");
  assert.deepEqual(write({ kit: "CMKit", root, out, code: "https://github.com/TonyXTYan/CMKit/blob/main/" }), ["new-lab"]);
  const [front, page] = ["index.html", "lab/new-lab/index.html"].map((file) => readFileSync(join(out, file), "utf8"));
  assert.match(front, /Try it in 1 lab that runs /);
  assert.match(front, /href="lab\/new-lab\/"/);
  assert.match(page, /Pull it &#38; let go\./);
  for (const file of ["js/kit.js", "lab/new-lab/lab.js", "lab/new-lab/picture.svg", "pages.css"]) assert.ok(existsSync(join(out, file)), file);
  assert.ok(!existsSync(join(out, "lab/new-lab/lab.json")));
  for (const text of [front, page]) assert.doesNotMatch(text, /undefined|NaN|\[object/);
  rmSync(root, { recursive: true });
});

test("each number of what checks a kit leads to its evidence in the kit's own repository, and a kit with none has no such row", () => {
  for (const { name, code, checks: its = [] } of kits) {
    const row = checks(name);
    assert.equal(row.match(/<li>/g)?.length ?? 0, its.length, name);
    for (const { n, what, at } of its) {
      assert.ok(Number.isInteger(n) && n > 0 && /\b(Lean|SymPy|Wolfram)\b/.test(what), `${name}: ${n} ${what}`);
      assert.match(at, /^(blob|tree)\/(main|claude\/dev)\/[\w./-]+$/);
      assert.ok(row.includes(`href="${code}/${at}"`));
    }
  }
  assert.match(checks("QMKit"), /<b>\d,\d{3}<\/b>/);
  assert.equal(checks("MathKit"), "");
});

test("theorems are counted without comments, private ones and scripts", () => {
  const folder = mkdtempSync(join(tmpdir(), "lean-"));
  mkdirSync(join(folder, "Kit/scripts"), { recursive: true });
  writeFileSync(join(folder, "Kit/A.lean"), "/-- theorem no : 1 -/\ntheorem a : True := trivial\n-- lemma no\n@[simp] lemma b : True := trivial\nprivate theorem c : True := trivial\n");
  writeFileSync(join(folder, "Kit/scripts/B.lean"), "theorem d : True := trivial\n");
  assert.equal(theorems(folder), 2);
  rmSync(folder, { recursive: true });
});
