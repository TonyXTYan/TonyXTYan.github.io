// The bar over a lab, and over a workbench that has buttons of its own: the same parts in the same order.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { bar, belowCss, cited, look, over, readMore } from "./parts.mjs";

const read = { docs: { to: "docs/x.html", words: "The part about it" }, lean: [{ to: "https://example.org/x.lean", words: "one thing" }] };
const page = `<body><header class="mast"><button id="all">All labs</button><a href="x/" id="designs" aria-label="PCB designs"><i></i></a>
<button id="guide" title="Lab guide" class="big"><i></i><span>Lab guide</span></button><button data-open="view">View</button></header><main>The lab</main></body>`;
const names = (html) => [...html.matchAll(/<(?:a|button) [^>]*?class="([^"]+)"/g)].map(([, name]) => name);

test("a workbench has the bar that every lab has, with its own buttons before the tools", () => {
  const its = over({ page, kit: "EMKit", home: "../../", read, look, own: ["<b>Scenes</b>", ["designs", "Designs"], ["guide", "Guide", "What to try"], ["view", "View"]] });
  const plain = names(bar({ kit: "EMKit", home: "../../", read, look }));
  assert.deepEqual(plain, ["all", "read", "tool link", "tool side", "tool full", "look"]);
  assert.deepEqual(names(its), ["all", "read", "tool word", "tool word", "tool word", ...plain.slice(2)]);
  assert.match(its, /<a class="all" id="all" href="\.\.\/\.\.\/" aria-label="All EMKit labs">/);
  assert.match(its, /<a href="x\/" id="designs" class="tool word">Designs<\/a>/);
  assert.match(its, /<button id="guide" class="tool word" title="What to try">Guide<\/button>/);
  assert.match(its, /<button data-open="view" class="tool word">View<\/button>/);
  assert.ok(!its.includes("mast") && its.includes("<main>The lab</main>"));
  assert.ok(its.includes("<b>Scenes</b>\n<a"));
  assert.throws(() => over({ page, kit: "EMKit", home: "", own: [["scenes", "Scenes"]] }), /no scenes/);
  assert.throws(() => over({ page: "<main></main>", kit: "EMKit", home: "" }), /no header/);
});

test("the style of the bar is the same in there, under one name", () => {
  const css = belowCss();
  for (const rule of [".labbar .all {", ".read {", ".own .word {", ".labbar .tool {"]) {
    const all = readFileSync(new URL("pages.css", import.meta.url), "utf8"), from = all.indexOf(`\n${rule}`) + 1;
    assert.ok(from && css.includes(`#lab-bar ${all.slice(from, all.indexOf("}", from) + 1)}`), rule);
  }
  assert.doesNotMatch(css, /^\.(labbar|own|read)\b/m);
});

test("compact back link keeps its accessible name and the status cannot consume the row", () => {
  for (const kit of ["ThermoKit", "MathKit", "CMKit"]) {
    const html = bar({ kit, home: "../", read, look });
    assert.ok(html.includes(`aria-label="All ${kit} labs"`));
    assert.match(html, /<span class="told" role="status"><\/span>/);
  }
  for (const [sheet, prefix] of [[readFileSync(new URL("pages.css", import.meta.url), "utf8"), ""], [belowCss(), "#lab-bar "]]) {
    assert.ok(sheet.includes(prefix + ".labbar .all { min-width: 44px; }"));
    assert.ok(sheet.includes(prefix + ".labbar .all span { display: none; }"));
    const status = sheet.split(prefix + ".labbar .told:not(:empty) {")[1]?.split("}")[0];
    assert.match(status, /position: absolute/);
    assert.match(status, /box-sizing: border-box/);
    assert.match(status, /overflow-wrap: anywhere/);
    assert.match(status, /pointer-events: none/);
  }
});

/** Runs lab.js on a bar with buttons that note what is done to them. */
function run({ share = null, section = null, more = {} } = {}) {
  const heard = {};
  const made = {};
  const root = { dataset: { panel: "right" }, requestFullscreen: async () => { root.filled = true; } };
  const make = (name) => made[name] ??= { hidden: true, textContent: "", at: {}, on: {}, setAttribute(key, value) { this.at[key] = value; }, addEventListener(type, does) { this.on[type] = does; } };
  const world = {
    document: { documentElement: root, fullscreenEnabled: true, fullscreenElement: null, querySelector: (which) => (which === ".demo" ? section : which === ".share" ? share : make(which.replace(/^\.labbar ?\.?/, ""))), addEventListener() {} },
    addEventListener: (type, does) => { heard[type] = does; }, dispatchEvent() {}, setTimeout: () => 0, clearTimeout() {}, URLSearchParams,
    location: { origin: "https://example.org", pathname: "/lab/", search: "" }, navigator: { clipboard: { writeText: async (text) => { world.copied = text; } } },
    MutationObserver: class { constructor(does) { world.changed = does; } observe() {} }, ...more,
  };
  vm.runInNewContext(readFileSync(new URL("lab.js", import.meta.url), "utf8"), world);
  // Where the focus is: in the lab's own part of the page, in the bar or the row under it, or in a link at the bottom.
  const press = (key, where = "main") => heard.keydown({ key, target: { closest: (what) => (what.split(", ").includes(where) ? {} : null) }, preventDefault() {} });
  return { world, made, root, press, ready: (detail) => heard["lab-ready"]({ detail }) };
}

test("the tools of the bar do what the workbench does itself", async () => {
  const { world, made: { link, side, full }, root, press, ready } = run();
  let sides = 0;
  ready({ url: () => "https://example.org/lab/#scene=1", side: () => { sides += 1; root.dataset.panel = "hidden"; world.changed(); }, keys: "s" });
  assert.ok(![link, side, full].some((it) => it.hidden));
  assert.equal(side.at["aria-pressed"], "false");
  await link.on.click();
  assert.equal(world.copied, "https://example.org/lab/#scene=1");
  side.on.click();
  assert.deepEqual([sides, side.at["aria-pressed"], side.title], [1, "true", "Show the settings (S)"]);
  press("s");
  press("Escape");
  assert.equal(sides, 1, "S and Escape are the workbench's own");
  press("f", "footer");
  assert.ok(!root.filled, "a key pressed at the bottom of the page is not for the lab");
  press("f", "#lab-bar");
  assert.ok(root.filled);
});

test("a workbench that has no keys gets both, and one that uses F keeps it", () => {
  const one = run();
  let sides = 0;
  one.ready({ url: () => "", side: () => { sides += 1; } });
  one.press("s", "footer");
  assert.equal(sides, 0);
  one.press("s");
  assert.equal(sides, 1);
  const two = run();
  two.ready({ url: () => "", side() {}, keys: "sf" });
  two.press("f");
  assert.ok(!two.root.filled);
  assert.equal(two.made.full.title, "Full screen");
});

test("a lab that copies its link in its own panel has no button for that in the bar", () => {
  const { world, root, made: { link, side, full }, ready } = run({ share: {} });
  ready({ url: () => "https://example.org/lab/", side() { root.dataset.panel = "hidden"; world.changed(); } });
  assert.deepEqual([link, side, full].map((it) => it.hidden), [true, false, false]);
  side.on.click();
  assert.equal(link.hidden, false, "but it has one while that panel is hidden");
});

test("the bar is measured again when its link button comes or goes", () => {
  const { world, root, made, ready } = run({ share: {}, more: { ResizeObserver: class { observe() {} } } });
  const { own, link } = made, bar = made[""];
  let measured = 0;
  own.contains = () => false;
  link.before = () => { measured += 1; own.parentElement = bar; };
  bar.after = () => { own.parentElement = null; };
  Object.defineProperty(bar, "scrollWidth", { get: () => (link.hidden ? 300 : 340) });
  bar.clientWidth = 320;
  ready({ url: () => "", side() { root.dataset.panel = root.dataset.panel === "hidden" ? "right" : "hidden"; world.changed(); } });
  assert.equal(own.parentElement, bar);
  made.side.on.click();
  assert.equal(own.parentElement, null, "with the link button there is no room for the lab's own part");
  made.side.on.click();
  assert.equal(own.parentElement, bar);
  const before = measured;
  world.changed();
  assert.equal(measured, before, "and not when nothing came or went");
});

test("a row under the bar goes back into it once the focus has left it, and never while something in it is in use", () => {
  const { root, made, world, ready } = run({ more: { ResizeObserver: class { observe() {} }, setTimeout: (does) => does() } });
  const { own, link } = made, bar = made[""];
  link.before = () => { own.parentElement = bar; };
  bar.after = () => { own.parentElement = null; };
  own.contains = (it) => it === "word";
  Object.assign(bar, { scrollWidth: 340, clientWidth: 320 });
  ready({ url: () => "", side() { root.dataset.panel = "hidden"; } });
  assert.equal(own.parentElement, null);
  bar.scrollWidth = 300;
  world.document.activeElement = "word";
  own.on.focusout();
  assert.equal(own.parentElement, null, "from one word of the row to the next");
  world.document.activeElement = "elsewhere";
  own.on.focusout();
  assert.equal(own.parentElement, bar);
});

test("a link copied from the bar says which look the page has, as one from the panel does", async () => {
  const { world, root, made: { link }, ready } = run({ section: { classList: { contains: () => true, toggle() {} } } });
  ready({ link: () => "height=8" });
  await link.on.click();
  assert.equal(world.copied, "https://example.org/lab/?height=8&panel=off");
  root.dataset.look = "academic";
  await link.on.click();
  assert.equal(world.copied, "https://example.org/lab/?height=8&panel=off&look=academic");
});

test("a lab says how to cite it, with the commit that its page was built from", () => {
  const commit = "0123456789abcdef0123456789abcdef01234567";
  const cite = cited("QMKit", "Up & down", { commit, by: "A Person", date: "2026-12-30T23:30:00.000Z" });
  assert.equal(cite, `A Person, “Up &#38; down”, QMKit, version 0123456 of 31 December 2026, <a href="https://github.com/TonyXTYan/QMKit/tree/${commit}">github.com/TonyXTYan/QMKit</a>`);
  assert.ok(readMore({ cite }).includes(`<dt>Cite</dt><dd>${cite}</dd>`));
  assert.match(cited("QMKit", "Up", { commit, by: "A Person", date: "2026-12-30T23:30:00.000Z", changed: true }), /version 0123456 of 31 December 2026 with changes of its own, <a/);
  assert.doesNotMatch(readMore({ cite: cited("QMKit", "Up & down", null) }), /Cite/, "and says nothing where that isn't known");
});

test("what Lean has proved is told once, under the lab, with the ways to all of it", () => {
  const html = readMore({ docs: { ...read.docs, all: ["docs/", "All of the documentation"] }, lean: read.lean, proofs: ["docs/proofs/", "All that is proved"] });
  assert.match(html, /<dt>Documentation<\/dt><dd><a href="docs\/x\.html">The part about it<\/a><br>\n<a href="docs\/">All of the documentation<\/a><\/dd>/);
  assert.match(html, /<dt>Supported by Lean<\/dt><dd><a href="https:\/\/example\.org\/x\.lean">One thing<\/a><br>\n<a href="docs\/proofs\/">All that is proved<\/a><br>/);
  assert.doesNotMatch(readMore({ docs: read.docs, proofs: ["docs/proofs/", "All that is proved"] }), /Lean/, "and a lab without a theorem says nothing of it");
});
