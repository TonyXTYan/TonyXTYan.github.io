import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { docPage, docsCss } from "./docs.mjs";
import { changes } from "./dates.mjs";
import { theorems } from "./take.mjs";
import { about, abstract, address, bar, base, below, belowCss, checks, css, dressed, finder, foot, intro, kits, known, LEVELS, list, related, slug, TAGS } from "./parts.mjs";
import { write, wrong } from "./site.mjs";

/** The selectors of a rule, one by one: a comma in brackets parts nothing. */
const apart = (selectors) => {
  let depth = 0;
  return [...selectors].reduce((all, c) => {
    depth += (c === "(") - (c === ")");
    if (c === "," && !depth) all.push("");
    else all[all.length - 1] += c;
    return all;
  }, [""]);
};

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
  for (const [, selectors] of rules) for (const it of apart(selectors)) assert.match(it, /\.below|\.view\b|button\.look|\[data-kit|a\.all-labs|\[data-look="academic"\]/);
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

test("the documentation has the look of the kit's front page, and leads back to it", () => {
  const menu = [["Start", [["", "Overview"], ["units.html", "Units"], ["examples/one.html", "One"]]], ["Reference", [["rust/index.html", "Rust", true]]]];
  const body = '<h1>Units</h1>\n<p><a id="metre"></a></p>\n<h2>The <a href="x">metre</a></h2>\n<h2>A &amp; B</h2>\n<h3 id="own">Own</h3>\n<h2>A &amp; B</h2>';
  const page = docPage({ kit: "SRKit", title: "Units", here: "units.html", menu, body, code: "https://github.com/TonyXTYan/SRKit" });
  assert.match(page, /<html lang="en-GB" data-kit="SRKit">/);
  assert.match(page, /<a class="all" href="\.\.\/"/);
  assert.match(page, /<li><a href="units\.html" aria-current="page">Units<\/a><\/li>/);
  assert.match(page, /<a rel="prev" href="\.\/">[\s\S]*<a rel="next" href="examples\/one\.html">/);
  assert.deepEqual([...page.matchAll(/<h[23] id="([^"]+)"/g)].map((m) => m[1]), ["metre", "a-b", "own", "a-b-2"], "every heading has an address, and those there were stay");
  assert.ok(page.includes('<li><a href="#metre">The metre</a></li>'));
  assert.match(docPage({ kit: "SRKit", title: "One", here: "examples/one.html", up: "../", menu, body, code: "x" }), /<a class="to" href="\.\.\/">Documentation[\s\S]*<a rel="prev" href="\.\.\/units\.html">[\s\S]*<span><\/span><\/nav>/);
  assert.doesNotMatch(page, /undefined|\[object/);
  const css = docsCss();
  for (const [, name] of css.matchAll(/var\(--([\w-]+)\)/g)) if (name !== "head") assert.ok(css.includes(`--${name}: `), `--${name} has a value`);
});

test("a page is dark or light as the device says, until the visitor chooses", () => {
  const visit = (kept, light) => {
    const heard = {}, told = [], device = { matches: light, addEventListener: (_, f) => { heard.device = f; } };
    const page = { document: { documentElement: { dataset: {} }, querySelector: () => ({}), querySelectorAll: () => [], addEventListener: (type, f) => { heard[type] = f; } }, addEventListener: (type, f) => { heard[type] = f; },
      matchMedia: () => device, CustomEvent: class { constructor(_, { detail }) { this.detail = detail; } }, dispatchEvent: (e) => told.push(e.detail),
      localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } };
    runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(dressed())[1], page);
    return { now: () => page.document.documentElement.dataset.theme, press: () => heard.change({ target: { name: "colours", value: "light" } }), turn: (it) => { device.matches = it; heard.device(); }, told };
  };
  assert.deepEqual([visit({}, true).now(), visit({}, false).now(), visit({ "qmkit-theme": "dark" }, true).now()], ["light", "dark", "dark"]);
  const kept = {}, it = visit(kept, true);
  it.turn(false);
  assert.deepEqual([it.now(), it.told, kept], ["dark", ["dark"], {}], "a change on the device is followed, and not kept");
  it.press();
  it.turn(false);
  assert.deepEqual([it.now(), kept], ["light", { "qmkit-theme": "light" }], "a choice stays");
});

test("a lab was last changed when its own files were, and not when something went through all labs", () => {
  const root = mkdtempSync(join(tmpdir(), "dates-"));
  try {
    const git = (...what) => execFileSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t", "-c", "commit.gpgsign=false", ...what], { stdio: "pipe" });
    const commit = (day, files) => {
      for (const [name, text] of Object.entries(files)) {
        mkdirSync(join(root, name, ".."), { recursive: true });
        writeFileSync(join(root, name), text);
      }
      git("add", ".");
      git("commit", "-qm", day, "--date", `2026-12-${day}T12:00:00Z`);
    };
    git("init", "-q");
    const names = Array.from({ length: 9 }, (_, i) => `lab${i}`);
    const files = Object.fromEntries(names.map((name) => [name, [`labs/${name}.js`]]));
    const all = (text) => Object.fromEntries(names.map((name) => [`labs/${name}.js`, text]));
    commit("01", all("1"));
    commit("05", { "labs/lab3.js": "2" });
    commit("07", all("3"));
    commit("08", { "labs/lab4.js": "4", "tools/pages/pin.json": "{}" });
    commit("09", { "labs/kit.js": "5" });
    const day = Object.fromEntries(Object.entries(changes({ root, files })).map(([name, time]) => [name, time.slice(8, 10)]));
    assert.deepEqual(day, { ...Object.fromEntries(names.map((name) => [name, "01"])), lab3: "05" });
    execFileSync("git", ["clone", "-q", "--depth=1", `file://${root}`, join(root, "short")], { stdio: "pipe" });
    assert.deepEqual(changes({ root: join(root, "short"), files }), {}, "no dates from a clone without the history");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  const names = known("SRKit"), dates = { twins: "2026-12-26T09:14:00.000Z" };
  assert.match(list({ kit: "SRKit", names, card: () => "", dates }), /data-name="twins"[^>]* data-when="2026-12-26T09:14:00\.000Z"><time class="when" datetime="2026-12-26T09:14:00\.000Z">Changed 26 December 2026<\/time>/);
  assert.match(list({ kit: "SRKit", names, card: () => "", dates: { twins: "2026-12-26T20:00:00.000Z" } }), /Changed 27 December 2026/, "late in the day it is tomorrow in Sydney");
  assert.match(finder({ kit: "SRKit", names, dates }), /value="updated"/);
  assert.doesNotMatch(finder({ kit: "SRKit", names }), /value="updated"/);
});

test("Academic is a look of the same page, which the visitor's choice or an address asks for", () => {
  const visit = (kept = {}, search = "") => {
    const heard = {}, root = { dataset: {} };
    const page = { document: { documentElement: root, querySelector: () => ({}), querySelectorAll: () => [], addEventListener: (type, f) => { heard[type] = f; } },
      addEventListener() {}, CustomEvent: class {}, dispatchEvent() {}, URL, location: { search, href: `https://example.org/${search}` }, history: { replaceState: (_, __, to) => { page.location.href = String(to); } },
      localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } };
    runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(dressed())[1], page);
    return { root, press: (value, name = "look") => heard.change({ target: { name, value } }), kept, page };
  };
  assert.equal(visit().root.dataset.look, "modern");
  assert.equal(visit({ "physics-kits-look": "academic" }).root.dataset.look, "academic");
  const sent = visit({}, "?look=academic&q=clock");
  assert.deepEqual([sent.root.dataset.look, sent.kept], ["academic", {}], "an address holds for its page alone");
  sent.press("modern");
  assert.deepEqual([sent.root.dataset.look, sent.kept, sent.page.location.href], ["modern", { "physics-kits-look": "modern" }, "https://example.org/?q=clock"]);
  // Colours as the device has them until the visitor chooses, and again after "system".
  const other = visit();
  assert.deepEqual([other.root.dataset.theme, other.root.dataset.colours], ["dark", "system"]);
  other.press("light", "colours");
  assert.deepEqual([other.root.dataset.theme, other.kept["qmkit-theme"]], ["light", "light"]);
  other.press("system", "colours");
  assert.deepEqual([other.root.dataset.theme, other.kept["qmkit-theme"]], ["dark", "system"]);
  // Nothing of it reaches a page in Modern.
  const rules = readFileSync(new URL("academic.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|@media[^{]*\{/g, "").match(/[^{}]+(?=\{)/g);
  for (const it of rules) for (const one of apart(it)) assert.match(one, /^\s*(:root|\[data-kit\])?\[data-look="academic"\]\[data-look\]/);
});

/** Just enough of a page for front.js: the labs of each area, as [name, title, day]. */
const listed = (areas) => {
  class Box {
    constructor(is = "", more = {}) { Object.assign(this, { is, children: [], dataset: {}, hidden: false }, more); }
    append(...its) { for (const it of its) { it.parent?.children.splice(it.parent.children.indexOf(it), 1); it.parent = this; this.children.push(it); } }
    replaceChildren(...its) { for (const it of [...this.children]) { it.parent = null; } this.children = []; this.append(...its.filter((it) => it instanceof Box)); }
    get all() { return this.children.flatMap((it) => [it, ...it.all]); }
    fits(what) { return what === "[data-name]" ? "name" in this.dataset : what === "[data-name]:not([hidden])" ? "name" in this.dataset && !this.hidden : what === "[data-group]" ? this.is === "group" : what === ".contents" ? this.is === "nav" : what.startsWith("[data-part=") ? what === `[data-part="${this.dataset.part}"]` : what === ".grid" ? this.className === "grid" : this.is === what; }
    querySelector(what) { return this.all.find((it) => it.fits(what)) ?? null; }
    querySelectorAll(what) { return this.all.filter((it) => it.fits(what)); }
    addEventListener(type, f) { (this.heard ??= {})[type] = f; }
    dispatchEvent() {}
  }
  const list = new Box("#labs"), nav = new Box("nav");
  list.append(new Box(".found"), nav);
  for (const [id, labs] of Object.entries(areas)) {
    const group = new Box("group", { id }), grid = new Box("ul", { className: "grid" }), entry = new Box("li", { dataset: { part: id } });
    for (const [name, title, when] of labs) {
      const lab = new Box("li", { dataset: { name, area: id, level: "intro", tags: "x", when } });
      lab.append(new Box("a", { textContent: title }), new Box("h3", { textContent: title }));
      grid.append(lab);
    }
    group.append(grid);
    entry.append(new Box("span"));
    nav.append(entry);
    list.append(group);
  }
  const radio = (value) => Object.assign([{ value: "area" }, { value: "name" }, { value: "updated" }, { value: "medium" }], { value });
  const form = new Box(".find", { elements: { q: { value: "" }, group: radio("area"), show: radio("medium") } });
  form.querySelectorAll = () => [];
  runInNewContext(readFileSync(new URL("front.js", import.meta.url), "utf8"), {
    document: { querySelector: (what) => ({ "#labs": list, ".find": form })[what], createElement: (is) => new Box(is), getElementById: () => null }, window: { labWords: { tags: {}, levels: {} } },
    URLSearchParams, URL, location: { search: "", hash: "", href: "https://example.org/" }, history: { replaceState() {} }, localStorage: { getItem: () => null, setItem() {} }, CustomEvent: class {},
  });
  const seen = (q, by) => {
    form.elements.q.value = q;
    form.elements.group.value = by;
    form.heard.input({ target: {} });
    return list.querySelectorAll("[data-name]:not([hidden])").map((it) => it.dataset.name).join(" ");
  };
  const contents = () => (nav.hidden ? null : nav.children.filter((it) => !it.hidden).map((it) => `${it.dataset.part} ${it.children[0].textContent}`).join(", "));
  return { seen, contents };
};

test("few labs that were found keep the order that was asked for", () => {
  // In another order than their dates and their names.
  const { seen } = listed({ a: [["old", "Zeno", "2026-12-01"], ["new", "Bell", "2026-12-29"], ["mid", "Catch", "2026-12-10"]] });
  assert.equal(seen("", "updated"), "new mid old");
  assert.equal(seen("e", "updated"), "new old", "found: Zeno and Bell");
  assert.equal(seen("e", "name"), "new old");
  assert.equal(seen("c", "name"), "mid");
  assert.equal(seen("e", "area"), "old new", "the page's own order");
  assert.equal(seen("e", "updated"), "new old", "and back");
  assert.equal(seen("", "area"), "old new mid");
});

test("the contents lead only to areas that show, and count what shows there", () => {
  const some = (word, n) => Array.from({ length: n }, (_, i) => [`${word}-${i}`, `${word} ${i}`, "2026-12-01"]);
  const { seen, contents } = listed({ waves: [...some("apple", 8), ...some("plum", 2)], atoms: some("apple", 5), fields: some("plum", 3) });
  seen("", "area");
  assert.equal(contents(), "waves (10), atoms (5), fields (3)");
  seen("apple", "area");
  assert.equal(contents(), "waves (8), atoms (5)", "13 labs fit, so they stay in their areas");
  seen("plum", "area");
  assert.equal(contents(), null, "few labs stand in one list");
  seen("", "area");
  assert.equal(contents(), "waves (10), atoms (5), fields (3)", "and all of them again");
});

/** A part of a page that a script can listen to and press. */
const part = (more = {}) => ({ heard: {}, dataset: {}, addEventListener(type, f) { (this.heard[type] ??= []).push(f); }, send(type, event = {}) { for (const f of this.heard[type] ?? []) f(event); }, ...more });

test("the film beside a name rests in Academic, and a pause of the visitor's holds when the style changes", () => {
  const visit = (look, withAll) => {
    const root = { dataset: { look } }, window = part(), did = [];
    const film = part({ play() { did.push("play"); return { catch() {} }; }, pause() { did.push("pause"); } });
    const button = part({}), all = withAll ? part({ textContent: "Pause the pictures", hidden: false }) : null;
    all?.addEventListener("click", () => { all.textContent = all.textContent.startsWith("Pause") ? "Play the pictures" : "Pause the pictures"; });
    const box = { querySelector: (what) => (what === "video" ? film : what.includes("button") ? button : null), parentElement: { querySelector: () => all } };
    runInNewContext(readFileSync(new URL("intro.js", import.meta.url), "utf8"), { document: { documentElement: root, querySelector: () => box, readyState: "complete" }, matchMedia: () => part({ matches: false }),
      IntersectionObserver: class { constructor(f) { this.f = f; } observe() { this.f([{ isIntersecting: true }]); } }, addEventListener: (type, f) => window.addEventListener(type, f), setTimeout: (f) => f() });
    return { now: () => did.at(-1), button, all, wear: (it) => { root.dataset.look = it; window.send("physics-kits-look"); } };
  };
  for (const withAll of [false, true]) {
    const its = visit("modern", withAll);
    assert.equal(its.now(), "play");
    its.wear("academic");
    assert.deepEqual([its.now(), its.button.hidden], ["pause", false]);
    its.wear("modern");
    assert.equal(its.now(), "play");
    (its.all ?? its.button).send("click");
    assert.equal(its.now(), "pause");
    its.wear("academic");
    its.wear("modern");
    assert.equal(its.now(), "pause", "the visitor's pause holds");
    const plain = visit("academic", withAll);
    assert.equal(plain.now(), "pause");
    plain.button.send("click");
    assert.equal(plain.now(), "play", "it plays when it is asked to");
  }
});

test("S and F count only once a lab is there, and only while the focus is in it", () => {
  const window = part(), classes = new Set(), buttons = Object.fromEntries(["link", "side", "full"].map((it) => [it, part({ hidden: true, setAttribute() {} })]));
  let filled = 0;
  const demo = { classList: { toggle: (it, on) => (on ? classes.add(it) : classes.delete(it)), contains: (it) => classes.has(it) } };
  const document = part({ fullscreenEnabled: true, documentElement: { requestFullscreen: async () => { filled += 1; } }, querySelector: (what) => (what === ".demo" ? demo : buttons[/\.(\w+)$/.exec(what)[1]] ?? {}) });
  runInNewContext(readFileSync(new URL("lab.js", import.meta.url), "utf8"), { document, addEventListener: (type, f) => window.addEventListener(type, f), dispatchEvent() {}, Event: class {}, URLSearchParams, location: { search: "" }, setTimeout, clearTimeout });
  const press = (key, where) => window.send("keydown", { key, target: { closest: (what) => (what === ".demo, .labbar" && where === "lab" ? {} : null) } });
  press("s", "lab");
  assert.ok(!classes.has("bare"), "not before the lab is there");
  window.send("lab-ready", { detail: { link: () => "" } });
  press("s", "page");
  press("f", "page");
  assert.deepEqual([classes.has("bare"), filled], [false, 0]);
  press("s", "lab");
  press("f", "lab");
  assert.deepEqual([classes.has("bare"), filled], [true, 1]);
  press("Escape", "page");
  assert.ok(!classes.has("bare"));
});
