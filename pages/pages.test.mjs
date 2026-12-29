import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { about, abstract, address, bar, base, below, belowCss, css, dressed, finder, foot, intro, kits, known, LEVELS, list, related, slug, TAGS } from "./parts.mjs";

test("every lab has an area, a level, tags that a menu has, and related labs that are there", () => {
  for (const { name: kit } of kits) {
    assert.ok(known(kit).length, kit);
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
    const text = [bar({ kit, home: "../" }), finder({ kit, names }), list({ kit, names, card }), foot({ kit }), below({ kit, name: names[0], card, links: [] }), dressed("a", "b"), ...names.map((name) => related({ kit, name, card }))].join("");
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

test("a kit says what it can do in the same words on its page and in its README", () => {
  for (const { name, can } of kits) assert.match(abstract(name, 12), /\. Try it in 12 labs that run in your browser, or [^{}]+\.$/, `${name}: ${can}`);
  let at = new URL("./", import.meta.url);
  while (!existsSync(new URL("LICENSE", at)) && at.pathname !== "/") at = new URL("../", at);
  const readme = existsSync(new URL("README.md", at)) ? readFileSync(new URL("README.md", at), "utf8").replace(/\s+/g, " ") : "";
  const kit = kits.find(({ name }) => readme.startsWith(`# ${name} `));
  if (kit) assert.ok(readme.startsWith(`# ${kit.name} ${kit.can}`), `README.md opens with what kits.json says that ${kit.name} can do`);
});

test("the panel of filters has no fieldset, which Safari lays out in another way", () => {
  assert.doesNotMatch(finder({ kit: "QMKit", names: known("QMKit") }), /fieldset|legend/);
});
