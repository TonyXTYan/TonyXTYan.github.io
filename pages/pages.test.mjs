import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { docPage, docsCss } from "./docs.mjs";
import { changes, version } from "./dates.mjs";
import { FILES, theorems } from "./take.mjs";
import { wrong as amiss } from "./kit.mjs";
import { about, abstract, address, bar, base, below, belowCss, checks, css, dressed, failed, finder, foot, home, intro, kits, known, LEVELS, list, related, said, slug, TAGS } from "./parts.mjs";
import { write, wrong } from "./site.mjs";

/** What five kits might say about themselves. The real ones are in the kits: each has its own kit.json, and its own checks hold it to wrong() in kit.mjs. */
const lab = (title, area, related, more = {}) => ({ title, area, level: "intro", tags: ["educational"], related, ...more });
const kit = (name, areas, labs, more = {}) => ({
  name, line: "One line.", can: `${name} works things out.`, use: "Try it in {labs} that run in your browser, or use the library.", docs: "docs/", pictures: { "*": "thumbs/*" }, areas, labs, ...more,
});
const MANY = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`wave-${i}`, lab(`Wave ${i}`, "Waves", ["hydrogen"], { level: LEVELS[i % 4] })]));
Object.assign(said, {
  QMKit: kit("QMKit", { Waves: "They spread.", Atoms: "Small." }, { hydrogen: lab("Hydrogen & more", "Atoms", ["wave-1", "SRKit/twins"]), "xr/bell": lab("Bell", "Atoms", ["hydrogen"], { tags: ["webxr"] }), ...MANY },
    { checks: [{ n: 5390, what: "theorems proved in Lean", at: "blob/main/lean/coverage.md" }], featured: ["hydrogen", "wave-3"], pictures: { "*": "demos/thumbs/*", "xr/*": "xr/thumbs/*" }, elsewhere: { "SRKit/twins": "Twin <paradox>" } }),
  SRKit: kit("SRKit", { Clocks: "They tick." }, { twins: lab("Twins", "Clocks", ["ring"]), ring: lab("Ring", "Clocks", ["twins"]), ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`clock-${i}`, lab(`Clock ${i}`, "Clocks", ["ring"])])) }),
  ThermoKit: kit("ThermoKit", { Engines: "They push." }, { carnot: lab("Carnot engine", "Engines", ["QMKit/hydrogen"]) }, { docs: "https://github.com/TonyXTYan/ThermoKit/tree/main/docs", elsewhere: { "QMKit/hydrogen": "Hydrogen" } }),
  CMKit: kit("CMKit", { Oscillations: "They swing." }, {}, { soon: "The first labs are on the way." }),
});
const told = kits.filter(({ name }) => said[name]);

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

test("a kit.json that a page can use has nothing wrong with it, and each fault is said in words", () => {
  for (const { name } of told) assert.deepEqual(amiss(said[name]), [], name);
  const but = (change, name = "QMKit") => {
    const it = structuredClone(said[name]);
    change(it);
    return amiss(it).join("\n");
  };
  assert.match(amiss(null)[0], /not an object/);
  assert.match(but((it) => { it.name = "XKit"; }), /none of QMKit/);
  assert.match(but((it) => { it.can = "Two\nlines"; }), /"can" has to be a line/);
  assert.match(but((it) => { delete it.labs; }), /"labs" has to be an object/);
  assert.match(but((it) => { it.lab = {}; }), /"lab" is not something/);
  assert.match(but((it) => { it.labs["a b"] = it.labs.hydrogen; }), /"a b" can't be the name/);
  assert.match(but((it) => { it.labs["../../x"] = it.labs.hydrogen; }), /can't be the name/);
  assert.match(but((it) => { delete it.labs.hydrogen.title; }), /hydrogen has no title/);
  assert.match(but((it) => { it.labs.hydrogen.area = "Atom"; }), /hydrogen has the area "Atom", which is none of Waves, Atoms/);
  assert.match(but((it) => { it.labs.hydrogen.level = "easy"; }), /hydrogen has the level "easy"/);
  assert.match(but((it) => { it.labs.hydrogen.tags = ["toy"]; }), /hydrogen has the tags \["toy"\]/);
  assert.match(but((it) => { it.labs.hydrogen.tag = []; }), /hydrogen has "tag"/);
  assert.match(but((it) => { it.labs.hydrogen.related.push("gone"); }), /hydrogen leads to gone, which is no lab here/);
  assert.match(but((it) => { it.labs.hydrogen.related.push("hydrogen"); }), /which is itself/);
  assert.match(but((it) => { it.labs.hydrogen.related.push("SRKit/ring"); }), /leads to SRKit\/ring, whose title "elsewhere" has to have/);
  assert.match(but((it) => { it.labs.hydrogen.related.push("MissingKit/spring"); it.elsewhere["MissingKit/spring"] = "Spring"; }), /another kit that has a site/, "nothing leads to a site that isn't there");
  assert.match(but((it) => { it.elsewhere["SRKit/ring"] = "Ring"; }), /which no lab leads to/);
  assert.match(but((it) => { it.featured.push("gone"); }), /"featured" has to be up to four labs/);
  assert.match(but((it) => { it.pictures["*"] = "../*"; }), /"pictures" has to say/);
  assert.match(but((it) => { it.checks[0].at = "blob/main/../../x"; }), /"checks" has one/);
  assert.match(but((it) => { it.checks[0].what = 1; }), /"checks" has one/);
  assert.match(but((it) => { it.checks = [null]; }), /"checks" has one .*: null/);
  assert.match(but((it) => { it.checks = {}; }), /"checks" has to be a list/);
  assert.match(but((it) => { it.featured = "hydrogen"; }), /"featured" has to be a list/);
  assert.match(but((it) => { it.elsewhere = null; }), /"elsewhere" has to be an object/);
  assert.match(but((it) => { it.pictures["*"] = 5; }), /"pictures" has to say/);
  for (const to of ["SRKit/../../outside", "SRKit/A lab", "SRKit/a/b/c"]) {
    assert.match(but((it) => { it.labs.hydrogen.related.push(to); it.elsewhere[to] = "Outside"; }), /"elsewhere" has SRKit.*, which has to be a lab/, `${to} can't be the name of a lab, so nothing leads there`);
  }
  assert.match(but((it) => { it.docs = "https://example.org/"; }), /"docs" has to be/);
  assert.match(but((it) => { delete it.soon; }, "CMKit"), /"soon" has to say/);
});

test("the parts say what they should, and nothing is left unfilled", () => {
  const card = (name) => `<a href="${name}/"><h3>${name}</h3></a>`;
  for (const { name: kit } of told) {
    const names = known(kit);
    const text = [bar({ kit, home: "../" }), finder({ kit, names }), list({ kit, names, card }), foot({ kit }), names.length ? below({ kit, name: names[0], card, links: [] }) : "", dressed("a", "b"), ...names.map((name) => related({ kit, name, card }))].join("");
    assert.doesNotMatch(text, /undefined|NaN|\[object/, kit);
    for (const name of names) assert.equal(text.split(`data-name="${name}"`).length, 2, `${kit}/${name} is in the list once`);
  }
  assert.match(list({ kit: "QMKit", names: [...known("QMKit"), "new"], card }), /<h2>More labs<\/h2>/);
  assert.equal(list({ kit: "ThermoKit", names: known("ThermoKit"), card }).split("<h2>").length, 2, "a few labs stand under one heading");
  assert.match(related({ kit: "QMKit", name: "hydrogen", card }), /<a href="https:\/\/tonyxtyan\.github\.io\/SRKit\/lab\/twins\/">Twin &#60;paradox&#62;<\/a> <span>SRKit<\/span>/, "with the title that the kit has for it");
  assert.equal(address("SRKit", "ring"), "https://tonyxtyan.github.io/SRKit/lab/ring/");
  assert.equal(address("ThermoKit", "carnot"), "https://tonyxtyan.github.io/ThermoKit/lab/carnot/");
  assert.equal(address("QMKit", "hydrogen"), "https://tonyxtyan.github.io/QMKit/lab/hydrogen/");
  assert.equal(address("QMKit", "xr/bell"), "https://tonyxtyan.github.io/QMKit/xr/bell/", "a scene for a headset is not among the labs");
  assert.equal(address("CMKit", "mechanics-sandbox"), "https://tonyxtyan.github.io/CMKit/lab/mechanics-sandbox/");
  assert.equal(address("MathKit", "diffusion"), "https://tonyxtyan.github.io/MathKit/lab/diffusion/");
  for (const name of ["CMKit", "MathKit"]) assert.equal(home(kits.find(it => it.name === name)), `https://tonyxtyan.github.io/${name}/`);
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
  for (const { name: kit } of told) {
    const all = [...new Set(known(kit).map((lab) => slug(about(kit, lab).area))), ...LEVELS.map(slug), ...Object.keys(TAGS)];
    assert.equal(new Set(all).size, all.length, kit);
  }
});

test("the sheets are whole, and the one for the bottom of a page touches nothing else on it", () => {
  for (const sheet of [css(), base(), belowCss()]) assert.equal(sheet.split("{").length, sheet.split("}").length);
  const rules = belowCss().replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*{/g, "").matchAll(/([^{}]+){/g);
  for (const [, selectors] of rules) for (const it of apart(selectors)) assert.match(it, /\.below|\.view\b|\.lab-loading\b|#lab-bar|\[data-kit|\[data-look="academic"\]/);
});

test("a kit says what it can do, and how to get at it", () => {
  for (const { name, can } of Object.values(said)) assert.match(abstract(name, 12), /\. Try it in 12 labs that run in your browser, or [^{}]+\.$/, `${name}: ${can}`);
});

test("the panel of filters has no fieldset, which Safari lays out in another way", () => {
  assert.doesNotMatch(finder({ kit: "QMKit", names: known("QMKit") }), /fieldset|legend/);
});

test("a kit whose first labs are still to come has a page that says so, and nothing leads to a site that isn't there", () => {
  // Every kit has a site now, so one goes without for this test, as a new kit does before its first one.
  const it = kits.find(({ name }) => name === "CMKit"), { name: kit, code, site } = it;
  delete it.site;
  try {
    assert.ok(foot({ kit: "QMKit" }).includes(`<a href="${code}">${kit}</a>`));
    assert.equal(home(it), code);
    assert.throws(() => address(kit, "spring"), /has no site yet/);
    const leads = structuredClone(said.QMKit);
    leads.labs.hydrogen.related.push("CMKit/spring");
    leads.elsewhere["CMKit/spring"] = "Spring";
    assert.match(amiss(leads).join("\n"), /another kit that has a site/);
  } finally {
    it.site = site;
  }
  const { soon } = said[kit];
  assert.ok(abstract(kit, 0).endsWith(soon) && !/\d labs/.test(abstract(kit, 0)));
  assert.match(list({ kit, names: [], card: String }), /The first labs are on the way/);
  assert.doesNotMatch(finder({ kit, names: [] }), /class="find"/);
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
  assert.match(readFileSync(join(out, "lab/index.html"), "utf8"), /<title>CMKit labs<\/title>.*content="0;url=\.\.\/#labs".*\n.*<a href="\.\.\/#labs">/, "the folder of the labs leads to the list of them");
  assert.match(front, /id="labs"/);
  for (const file of ["js/kit.js", "lab/new-lab/lab.js", "lab/new-lab/picture.svg", "pages.css"]) assert.ok(existsSync(join(out, file)), file);
  assert.ok(!existsSync(join(out, "lab/new-lab/lab.json")));
  for (const text of [front, page]) assert.doesNotMatch(text, /undefined|NaN|\[object/);
  // every style and script has the mark of this version in its address, and a new one when any of them changes
  const mark = /pages\.css\?v=([0-9a-f]{10})"/.exec(front)[1];
  assert.ok(page.includes(`href="../../pages.css?v=${mark}"`) && page.includes(`src="lab.js?v=${mark}"`));
  assert.equal(readFileSync(join(out, "lab/new-lab/lab.js"), "utf8"), `import "../../js/kit.js?v=${mark}";\n`);
  writeFileSync(join(root, "js/kit.js"), "export const two = 3;\n");
  write({ kit: "CMKit", root, out, code: "https://github.com/TonyXTYan/CMKit/blob/main/" });
  assert.ok(!readFileSync(join(out, "lab/new-lab/index.html"), "utf8").includes(mark));
  rmSync(root, { recursive: true });
});

test("each number of what checks a kit leads to its evidence in the kit's own repository", () => {
  assert.match(checks("QMKit"), /<a href="https:\/\/github\.com\/TonyXTYan\/QMKit\/blob\/main\/lean\/coverage\.md"><b>5,390<\/b> <span>theorems proved in Lean<\/span>/);
  assert.equal(checks("SRKit"), "");
});

test("a kit that has lost its kit.json is told so, and the page of all kits needs none", () => {
  const root = mkdtempSync(join(tmpdir(), "taken-")), here = join(root, "tools/pages");
  mkdirSync(here, { recursive: true });
  writeFileSync(join(root, "LICENSE"), "");
  for (const name of FILES) cpSync(new URL(name, import.meta.url), join(here, name));
  const sum = (name) => createHash("sha256").update(readFileSync(join(here, name))).digest("hex");
  writeFileSync(join(here, "pin.json"), JSON.stringify({ files: Object.fromEntries(FILES.map((name) => [name, sum(name)])) }));
  const check = () => { const { status, stderr } = spawnSync(process.execPath, [join(here, "take.mjs"), "--check"], { encoding: "utf8" }); return status === 0 ? "" : stderr; };
  assert.match(check(), /kit\.json: there is none at the top of the kit/);
  writeFileSync(join(root, "tools/kits.mjs"), "");
  assert.equal(check(), "");
  rmSync(join(root, "tools/kits.mjs"));
  writeFileSync(join(root, "kit.json"), JSON.stringify(said.SRKit));
  assert.match(check(), /README\.md should open with what kit\.json says/);
  writeFileSync(join(root, "README.md"), `# SRKit\n\n${said.SRKit.can}\n`);
  assert.equal(check(), "");
  writeFileSync(join(root, "kit.json"), JSON.stringify({ ...said.SRKit, checks: {} }));
  assert.match(check(), /kit\.json: "checks" has to be a list/);
  rmSync(root, { recursive: true });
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
      matchMedia: (it) => (it.includes("scheme") ? device : { matches: false }), CustomEvent: class { constructor(_, { detail }) { this.detail = detail; } }, dispatchEvent: (e) => told.push(e.detail),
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

test("a page has more contrast where the device asks for it or the visitor does, and tells the pictures", () => {
  const visit = (kept, more) => {
    const heard = {}, told = [], device = { matches: more, addEventListener: (_, f) => { heard.device = f; } };
    const page = { document: { documentElement: { dataset: {} }, querySelector: () => ({}), querySelectorAll: () => [], addEventListener: (type, f) => { heard[type] = f; } }, addEventListener: (type, f) => { heard[type] = f; },
      matchMedia: (it) => (it === "(prefers-contrast: more)" ? device : { matches: false }), CustomEvent: class { constructor(type, { detail }) { Object.assign(this, { type, detail }); } }, dispatchEvent: (e) => told.push([e.type, e.detail]),
      localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } };
    runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(dressed())[1], page);
    return { now: () => page.document.documentElement.dataset.contrast, press: (value) => heard.change({ target: { name: "contrast", value } }), turn: (it) => { device.matches = it; heard.device(); }, told };
  };
  assert.deepEqual([visit({}, true).now(), visit({}, false).now(), visit({ "physics-kits-contrast": "usual" }, true).now(), visit({ "physics-kits-contrast": "more" }, false).now()], ["true", "false", "false", "true"]);
  const kept = {}, it = visit(kept, false);
  it.turn(true);
  assert.deepEqual([it.now(), kept], ["true", {}]);
  it.press("usual");
  it.turn(true);
  assert.deepEqual([it.now(), kept], ["false", { "physics-kits-contrast": "usual" }]);
  it.press("more");
  assert.deepEqual(it.told, [["physics-kits-contrast", true], ["physics-kits-contrast", false], ["physics-kits-contrast", true]]);
});
test("a page has less motion where the device asks for it or the visitor does, and tells the labs", () => {
  const visit = (kept, less) => {
    const heard = {}, told = [], device = { matches: less, addEventListener: (_, f) => { heard.device = f; } }, root = { dataset: {} };
    const page = { document: { documentElement: root, querySelector: () => ({}), querySelectorAll: () => [], addEventListener: (type, f) => { heard[type] = f; } }, addEventListener: (type, f) => { heard[type] = f; },
      matchMedia: (it) => (it === "(prefers-reduced-motion: reduce)" ? device : { matches: false }), CustomEvent: class { constructor(type, { detail }) { Object.assign(this, { type, detail }); } }, dispatchEvent: (e) => told.push([e.type, e.detail]),
      localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } };
    runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(dressed())[1], page);
    return { now: () => [root.dataset.motion, root.dataset.motions], pick: (value) => heard.change({ target: { name: "motion", value } }), turn: (it) => { device.matches = it; heard.device(); }, told };
  };
  assert.deepEqual([visit({}, true).now(), visit({}, false).now(), visit({ "physics-kits-motion": "usual" }, true).now(), visit({ "physics-kits-motion": "fast" }, false).now()],
    [["less", "system"], ["usual", "system"], ["usual", "usual"], ["usual", "system"]]);
  const kept = {}, it = visit(kept, false);
  it.turn(true);
  assert.deepEqual([it.now(), kept], [["less", "system"], {}]);
  it.pick("usual");
  it.pick("fast");
  assert.deepEqual([it.now(), kept], [["usual", "usual"], { "physics-kits-motion": "usual" }]);
  assert.deepEqual(it.told, [["physics-kits-motion", "less"], ["physics-kits-motion", "usual"]]);
});
test("with more contrast words stand out by 10 to 1 and lines by 3 to 1, dark and light, and the accents by 4.5", () => {
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const apart = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const rules = [...read("contrast.css").matchAll(/\[data-theme(="light")?\] \{([^}]*--ink[^}]*)\}/g)];
  assert.equal(rules.length, 2);
  for (const [, white, text] of rules) {
    const its = Object.fromEntries([...text.matchAll(/--(\w+): (#\w{6})/g)].map((m) => [m[1], m[2]])), paper = white ? "#ffffff" : "#000000";
    for (const name of ["ink", "text", "strong", "soft"]) for (const under of [paper, its.well, its.panel, its.code]) assert.ok(apart(its[name], under) >= 10, `${name} on ${under}: ${apart(its[name], under)}`);
    for (const name of ["line", "edge", "mid", "trough"]) assert.ok(apart(its[name], paper) >= 3, name);
    const accents = [...read("pages.css").matchAll(/^\[data-kit[^{]*\{ --accent: (#\w{6}); \}/gm)].filter((m) => m[0].includes("light") === Boolean(white));
    assert.ok(accents.length > 6);
    // Academic has five of its own: two grounds that words stand on, a line, and the two colours of a link.
    const [, academic] = [...read("academic.css").matchAll(/\[data-look\](\[data-theme="dark"\])?\[data-contrast="true"\] \{([^}]*)\}/g)].find((m) => Boolean(m[1]) !== Boolean(white)).slice(1);
    const own = Object.fromEntries([...academic.matchAll(/--(\w+): (#\w{6})/g)].map((m) => [m[1], m[2]]));
    for (const under of [own.chosen, own.button]) assert.ok(apart(its.ink, under) >= 10, `words on ${under}: ${apart(its.ink, under)}`);
    for (const name of ["link", "seen"]) for (const under of [paper, own.button]) assert.ok(apart(own[name], under) >= 9, `${name} on ${under}: ${apart(own[name], under)}`);
    for (const name of ["link", "seen"]) assert.ok(apart(own[name], paper) >= 10, `${name}: ${apart(own[name], paper)}`);
    assert.ok(apart(own.rule, paper) >= 3);
    for (const [, accent] of accents) assert.ok(apart(accent, paper) >= 4.5, accent);
  }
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
    assert.equal(version(join(root, "short")), null, "nobody to name");
    writeFileSync(join(root, "LICENSE"), "MIT License\n\nCopyright (c) 2026 A Person\n");
    writeFileSync(join(root, "short/LICENSE"), "MIT License\n\nCopyright (c) 2026 A Person\n");
    assert.equal(version(`${join(root, "short")}/`).changed, false, "a file that git doesn't know changes nothing");
    writeFileSync(join(root, "labs/kit.js"), "6");
    const { commit: made, by, date, changed } = version(root);
    assert.deepEqual([made, by, changed], [git("rev-parse", "HEAD").toString().trim(), "A Person", true]);
    assert.ok(Math.abs(new Date(date) - Date.now()) < 6e5);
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
    fits(what) { return what === "[data-name]" ? "name" in this.dataset : what === "[data-name]:not([hidden])" ? "name" in this.dataset && !this.hidden : what === "[data-group]" ? this.is === "group" : what === ".grid" ? this.className === "grid" : this.is === what; }
    querySelector(what) { return this.all.find((it) => it.fits(what)) ?? null; }
    querySelectorAll(what) { return this.all.filter((it) => it.fits(what)); }
    addEventListener(type, f) { (this.heard ??= {})[type] = f; }
    dispatchEvent() {}
  }
  const list = new Box("#labs");
  list.append(new Box(".found"));
  for (const [id, labs] of Object.entries(areas)) {
    const group = new Box("group", { id }), grid = new Box("ul", { className: "grid" });
    for (const [name, title, when] of labs) {
      const lab = new Box("li", { dataset: { name, area: id, level: "intro", tags: "x", when } });
      lab.append(new Box("a", { textContent: title }), new Box("h3", { textContent: title }));
      grid.append(lab);
    }
    group.append(grid);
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
  const parts = () => list.children.filter((it) => it.is === "group" && !it.hidden).map((it) => it.id).join(" ");
  return { seen, parts };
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

test("an area shows while a lab in it fits, and few labs stand in one list", () => {
  const some = (word, n) => Array.from({ length: n }, (_, i) => [`${word}-${i}`, `${word} ${i}`, "2026-12-01"]);
  const { seen, parts } = listed({ waves: [...some("apple", 8), ...some("plum", 2)], atoms: some("apple", 5), fields: some("plum", 3) });
  seen("", "area");
  assert.equal(parts(), "waves atoms fields");
  seen("apple", "area");
  assert.equal(parts(), "waves atoms", "13 labs fit, so they stay in their areas");
  seen("plum", "area");
  assert.equal(parts(), "", "few labs stand in one list");
  seen("", "area");
  assert.equal(parts(), "waves atoms fields", "and all of them again");
});

/** A part of a page that a script can listen to and press. */
const part = (more = {}) => ({ heard: {}, dataset: {}, addEventListener(type, f) { (this.heard[type] ??= []).push(f); }, send(type, event = {}) { for (const f of this.heard[type] ?? []) f(event); }, ...more });

test("the film beside a name plays by itself, and one button at a time holds for it", () => {
  const visit = (withAll, root = {}) => {
    const window = part(), did = [];
    const film = part({ play() { did.push("play"); return { catch() {} }; }, pause() { did.push("pause"); } });
    const button = part({}), all = withAll ? part({ textContent: "Pause the pictures", hidden: false }) : null;
    all?.addEventListener("click", () => { all.textContent = all.textContent.startsWith("Pause") ? "Play the pictures" : "Pause the pictures"; });
    const box = { querySelector: (what) => (what === "video" ? film : what.includes("button") ? button : null), parentElement: { querySelector: () => all } };
    runInNewContext(readFileSync(new URL("intro.js", import.meta.url), "utf8"), { document: { documentElement: { dataset: root }, querySelector: () => box, readyState: "complete" }, matchMedia: () => part({ matches: false }),
      IntersectionObserver: class { constructor(f) { this.f = f; } observe() { this.f([{ isIntersecting: true }]); } }, addEventListener: (type, f) => window.addEventListener(type, f), setTimeout: (f) => f() });
    return { now: () => did.at(-1), button, all, window };
  };
  assert.equal(visit(false, { motion: "less" }).now(), "pause", "the menu asks for less motion, and the device does not");
  const root = { motion: "usual" }, later = visit(false, root);
  assert.equal(later.now(), "play");
  root.motion = "less";
  later.window.send("physics-kits-motion");
  assert.equal(later.now(), "pause");
  for (const withAll of [false, true]) {
    const its = visit(withAll);
    assert.deepEqual([its.now(), its.button.hidden], ["play", withAll]);
    (its.all ?? its.button).send("click");
    assert.equal(its.now(), "pause");
    (its.all ?? its.button).send("click");
    assert.equal(its.now(), "play");
  }
});

test("S and F count only once a lab is there, and only while the focus is in it", () => {
  const window = part(), classes = new Set(), buttons = Object.fromEntries(["link", "side", "full"].map((it) => [it, part({ hidden: true, setAttribute() {} })]));
  let filled = 0;
  const demo = { classList: { toggle: (it, on) => (on ? classes.add(it) : classes.delete(it)), contains: (it) => classes.has(it) } };
  const document = part({ fullscreenEnabled: true, documentElement: { dataset: {}, requestFullscreen: async () => { filled += 1; } }, querySelector: (what) => (what === ".demo" ? demo : buttons[/\.(\w+)$/.exec(what)[1]] ?? {}) });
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

/** lab.js on a page of its own, with a clock that the test moves. */
const filling = ({ enabled = false, refuses = false, bench = null } = {}) => {
  const window = part(), classes = new Set(), root = { dataset: {}, requestFullscreen: async () => { if (refuses) throw new Error("no"); document.fullscreenElement = root; document.send("fullscreenchange"); } };
  const buttons = Object.fromEntries(["link", "side", "full"].map((it) => [it, part({ hidden: true, at: {}, setAttribute(k, v) { this.at[k] = v; } })]));
  const shape = {}, picture = { getBoundingClientRect: () => ({ width: 640, height: 400 }), style: { setProperty: (name, value) => (shape[name] = value) } };
  const demo = { classList: { toggle: (it, on) => (on ? classes.add(it) : classes.delete(it)), contains: (it) => classes.has(it) }, querySelectorAll: () => [picture] };
  const document = part({ fullscreenEnabled: enabled, fullscreenElement: null, documentElement: root, exitFullscreen: async () => { document.fullscreenElement = null; document.send("fullscreenchange"); },
    querySelector: (what) => (what === ".demo" ? demo : what.endsWith(".told") ? told : buttons[/\.(\w+)$/.exec(what)?.[1]] ?? null) }), told = {};
  let later = null;
  runInNewContext(readFileSync(new URL("lab.js", import.meta.url), "utf8"), { document, addEventListener: (type, f) => window.addEventListener(type, f), dispatchEvent() {}, Event: class {}, URLSearchParams, location: { search: "" }, setTimeout: (f) => (later = f, 1), clearTimeout: () => { later = null; }, MutationObserver: class { observe() {} } });
  window.send("lab-ready", { detail: bench ?? { link: () => "" } });
  const press = (key) => window.send("keydown", { key, target: { closest: (what) => (what === ".demo, .labbar" ? {} : null) } });
  return { root, classes, buttons, shape, told, press, wait: () => later?.(), touch: () => window.send("pointerdown"), full: async () => { await buttons.full.heard.click[0](); } };
};
test("a picture with no box of its own keeps its shape over a whole window", async () => {
  const rule = /\.demo\.bare:not\(\.split\) > \.stage > :is\(svg, canvas\) \{([^}]*)\}/.exec(css())[1];
  assert.ok(rule.includes("100dvh * var(--shape") && !/height:/.test(rule), "one size is set, so the other follows");
  for (const how of [{}, { enabled: true }]) {
    const it = filling(how);
    assert.deepEqual(it.shape, {});
    await it.full();
    assert.deepEqual(it.shape, { "--shape": "1.6" });
  }
});
test("where a browser gives no full screen the lab fills the window, and gives it back as it was", async () => {
  for (const how of [{}, { enabled: true, refuses: true }]) {
    const it = filling(how);
    assert.ok(!it.buttons.full.hidden, "the button is there anyway");
    await it.full();
    assert.deepEqual([it.root.dataset.filled, it.classes.has("bare"), it.buttons.full.at["aria-pressed"], it.buttons.full.title], ["window", true, "true", "Leave full screen (F)"]);
    await it.full();
    assert.deepEqual([it.root.dataset.filled, it.classes.has("bare"), it.buttons.full.at["aria-pressed"]], [undefined, false, "false"]);
    it.press("s");
    await it.full();
    it.press("Escape");
    assert.deepEqual([it.root.dataset.filled, it.classes.has("bare")], [undefined, true], "settings that were hidden before stay hidden");
  }
  for (const show of [(it) => it.press("s"), (it) => it.buttons.side.heard.click[0]()]) for (const hidden of [false, true]) {
    const it = filling();
    if (hidden) it.press("s");
    await it.full();
    show(it);
    assert.deepEqual([it.root.dataset.filled, it.classes.has("bare"), it.buttons.full.at["aria-pressed"]], [undefined, false, "false"], "to show the settings is to leave it");
  }
  const real = filling({ enabled: true });
  await real.full();
  assert.deepEqual([real.root.dataset.filled, real.classes.has("bare")], ["screen", false], "a browser that gives it keeps the settings");
  await real.full();
  assert.equal(real.root.dataset.filled, undefined);
});
test("a workbench, whose layout is its own, has the button only where the browser gives full screen", async () => {
  const bench = { url: () => "", side() {} };
  assert.deepEqual([filling({ bench }).buttons.full.hidden, filling({ bench, enabled: true }).buttons.full.hidden], [true, false]);
  const it = filling({ bench, enabled: true, refuses: true });
  await it.full();
  assert.deepEqual([it.root.dataset.filled, it.told.textContent], [undefined, "This browser keeps its bars"]);
});
test("the style for a picture with the whole window fits the page that a kit without a page builder of its own gets", () => {
  const css = readFileSync(new URL("pages.css", import.meta.url), "utf8"), site = readFileSync(new URL("site.mjs", import.meta.url), "utf8");
  const rules = css.match(/^:root\[data-filled.*$/gm);
  assert.ok(rules.length > 8 && rules.every((it) => it.includes(".demo.bare")), "every rule wants the picture alone, on any kit's page");
  assert.match(site, /class="demo"/);
  assert.match(site, /class="stage"/);
});
test("the buttons over a picture that fills the screen go while nobody touches anything, and nowhere else", async () => {
  const it = filling();
  it.wait();
  assert.equal(it.root.dataset.idle, undefined);
  await it.full();
  it.wait();
  assert.equal(it.root.dataset.idle, "yes");
  it.touch();
  assert.equal(it.root.dataset.idle, undefined);
  it.wait();
  await it.full();
  assert.equal(it.root.dataset.idle, undefined);
  it.wait();
  assert.equal(it.root.dataset.idle, undefined);
});

test("the menu has a row for graphics only where a lab can be set, and says what automatic has found", () => {
  const made = [];
  const node = (more = {}) => ({ hidden: true, style: {}, classList: { toggle(it, on) { this[it] = on; } }, heard: {}, html: "", text: "", setAttribute() {}, hasAttribute: () => true, getBoundingClientRect: () => ({ top: 0, bottom: 40, right: 300 }), contains: () => false, focus() {},
    addEventListener(type, f) { this.heard[type] = f; }, insertAdjacentHTML(_, html) { this.html += html; },
    set innerHTML(html) { this.html = html; }, get innerHTML() { return this.html; },
    querySelector(what) { return !this.html.includes('class="level"') ? null : what === '[data-row="graphics"]' ? levels : what === ".level" ? this : null; }, set textContent(text) { this.text = text; }, get textContent() { return this.text; },
    querySelectorAll() { return (this.inputs ??= []).push(...[...this.html.matchAll(/name="(\w+)" value="(\w+)"/g)].slice(this.inputs.length).map(([, name, value]) => ({ name, value, checked: false }))), this.inputs; }, ...more });
  const heard = {}, levels = { hidden: false, setAttribute() {} };
  const page = { addEventListener(type, f) { heard[type] = f; }, innerHeight: 800, document: { documentElement: { dataset: { look: "modern", colours: "system" }, clientWidth: 400 }, body: { append: (it) => made.push(it) }, readyState: "complete", querySelectorAll: () => [],
    createElement: () => node(), addEventListener: (type, f) => { heard[type] = f; } } };
  page.window = page;
  runInNewContext(readFileSync(new URL("view.js", import.meta.url), "utf8"), page);
  const circle = node();
  const press = () => heard.click({ detail: 1, stopPropagation() {}, target: { closest: () => circle } });
  press();
  assert.doesNotMatch(made[0].html, /graphics/);
  assert.ok(!made[0].classList.levels, "without the levels the menu has the same layout on a phone as anywhere");
  let choice = "auto", tell;
  page.labGraphics = { levels: ["auto", "lowest", "low", "medium", "high"], get: () => choice, now: () => "low", set: (it) => { choice = it; tell(); }, on: (f) => { tell = f; } };
  const before = made[0].html;
  made[0].style.top = "where it was";
  heard["lab-ready"](); // the lab comes only now, while a finger may be down on the open menu
  assert.deepEqual([made[0].html, made[0].style.top], [before, "where it was"]);
  press();
  press();
  assert.equal(made.length, 1);
  assert.equal(made[0].html.match(/name="graphics"/g).length, 5, "the row is made once, however often the menu opens");
  assert.match(made[0].text, /^Drawn on low now/);
  made[0].heard.change({ target: { name: "graphics", value: "high" } });
  assert.deepEqual([choice, made[0].text], ["high", "For every lab, until you choose another."]);
  made[0].heard.change({ target: { name: "look", value: "academic" } });
  assert.equal(choice, "high");
  const checked = () => made[0].inputs.filter((it) => it.name === "graphics" && it.checked).map((it) => it.value);
  assert.deepEqual(checked(), ["high"]);
  page.labGraphics.set("lowest"); // from another tab, while the menu is open
  assert.deepEqual([checked(), levels.hidden], [["lowest"], false]);
  // Where the calculation is what takes the time, the lab says so, and the levels are gone when the menu opens next. An open menu stays as it is, so that no press lands beside
  // what it was meant for: on this low screen it is under the circle without the levels, and over it with them.
  page.innerHeight = 500;
  circle.getBoundingClientRect = () => ({ top: 270, bottom: 310, right: 300 });
  Object.defineProperty(made[0], "offsetHeight", { get: () => (levels.hidden ? 180 : 250) });
  const again = () => { press(); press(); }, is = () => [levels.hidden, made[0].style.top, made[0].text, made[0].classList.levels];
  const free = "For every lab, until you choose another.";
  let why = "";
  page.labGraphics.why = () => why;
  again();
  assert.deepEqual(is(), [false, "14px", free, true]);
  why = "The calculation is the slow part.";
  tell();
  assert.deepEqual(is(), [false, "14px", free, true]);
  again();
  assert.deepEqual(is(), [true, "316px", why, false]);
  why = "";
  tell();
  assert.deepEqual(is(), [true, "316px", "The calculation is the slow part.", false]);
  again();
  assert.deepEqual(is(), [false, "14px", free, true]);
  assert.doesNotMatch(made[0].html, /class="[^"]*\blook\b/, "no row has the name of the circle, whose look and presses it would get");
});

test("a page keeps the wheel of phases that was asked for, and the menu has a row for it only where a lab has phases", () => {
  const visit = (kept) => {
    const heard = {}, told = [], root = { dataset: {} };
    const page = { document: { documentElement: root, querySelector: () => ({}), querySelectorAll: () => [], addEventListener: (type, f) => { heard[type] = f; } }, addEventListener: (type, f) => { heard[type] = f; },
      CustomEvent: class { constructor(type, { detail }) { Object.assign(this, { type, detail }); } }, dispatchEvent: (e) => told.push([e.type, e.detail]), localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } };
    runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(dressed())[1], page);
    return { root, told, pick: (value, name = "wheel") => heard.change({ target: { name, value } }) };
  };
  const kept = {}, it = visit(kept);
  assert.equal(it.root.dataset.wheel, "usual");
  it.pick("plaid");
  it.pick("safe");
  assert.deepEqual([it.root.dataset.wheel, kept, it.told], ["safe", { "physics-kits-wheel": "safe" }, [["physics-kits-wheel", "safe"]]]);
  assert.equal(visit(kept).root.dataset.wheel, "safe");
  assert.equal(it.root.dataset.hdr, "on", "what glows is brighter than white until somebody asks for less");
  it.pick("off", "hdr");
  assert.deepEqual([visit(kept).root.dataset.hdr, it.told.at(-1)], ["off", ["physics-kits-hdr", "off"]]);
  // The menu, with just enough of a page round it.
  const heard = {}, menu = { hidden: true, style: {}, html: "", setAttribute() {}, addEventListener() {}, contains: () => true, set innerHTML(html) { this.html = html; },
    rows: {}, querySelector(what) { return this.html.includes(what.slice(1, -1)) ? (this.rows[what] ??= { insertAdjacentHTML: (_, html) => { this.html += html; } }) : null; }, querySelectorAll: () => [] };
  const circle = { title: "", setAttribute() {}, hasAttribute: () => true, getBoundingClientRect: () => ({ top: 0, bottom: 40, right: 300 }) };
  const wide = {}, page = { addEventListener: (type, f) => { wide[type] = f; }, innerHeight: 800, document: { documentElement: { dataset: { contrasts: "system" } }, body: { append() {} }, readyState: "complete", querySelectorAll: () => [], createElement: () => menu, addEventListener: (type, f) => { heard[type] = f; } } };
  page.window = page;
  runInNewContext(readFileSync(new URL("view.js", import.meta.url), "utf8"), page);
  const press = () => heard.click({ detail: 1, stopPropagation() {}, target: { closest: () => circle } });
  press();
  assert.match(menu.html, /name="contrast"/);
  assert.doesNotMatch(menu.html, /name="motion"/, "a page that dresses itself knows nothing of it");
  assert.doesNotMatch(menu.html, /name="wheel"/);
  page.labWheel = true;
  for (let i = 0; i < 4; i += 1) press();
  assert.equal(menu.html.match(/name="wheel"/g).length, 2, "made once");
  assert.doesNotMatch(menu.html, /name="hdr"/);
  page.labHdr = true;
  for (let i = 0; i < 4; i += 1) press();
  assert.equal(menu.html.match(/name="hdr"/g).length, 2, "and so for a lab that is brighter than white");
  page.labHdr = false;
  for (let i = 0; i < 2; i += 1) press();
  assert.deepEqual([menu.rows['[data-row="hdr"]'].hidden, menu.rows['[data-row="wheel"]'].hidden], [true, false], "until its window is on another screen");
  assert.doesNotMatch(menu.html, /unlit/, "with no reason known there is nothing to say");
  const said = { textContent: "" };
  menu.rows[".unlit"] = { querySelector: () => said };
  const find = menu.querySelector.bind(menu);
  menu.querySelector = (what) => (what === ".unlit" ? (menu.html.includes("unlit") ? menu.rows[what] : null) : find(what));
  page.labHdrWhy = "this screen is no good";
  for (let i = 0; i < 4; i += 1) press();
  assert.deepEqual([menu.html.match(/unlit/g).length, menu.rows[".unlit"].hidden, said.textContent], [1, false, "Off: this screen is no good."]);
  page.labHdr = true;
  for (let i = 0; i < 2; i += 1) press();
  assert.equal(menu.rows[".unlit"].hidden, true, "the switch is back in its place");
  menu.querySelector = find;
  // Another tab switches it off while the menu is open here.
  const its = ["on", "off"].map((value) => ({ name: "hdr", value, checked: value === "on" }));
  menu.querySelectorAll = () => its;
  Object.assign(page, { labHdr: true });
  page.document.documentElement.dataset.hdr = "on";
  if (menu.hidden) press();
  page.document.documentElement.dataset.hdr = "off";
  wide.storage();
  assert.deepEqual(its.map(({ checked }) => checked), [false, true]);
});

test("a browser that is too old for the labs is told so, and any other hears nothing", () => {
  const html = failed("Twin <paradox>");
  assert.match(html, /^<p class="use failed" role="alert" hidden>Twin &#60;paradox&#62; did not load\. Reload the page to try again\.<\/p>\n<script>/);
  const code = /<script>([\s\S]*)<\/script>/.exec(html)[1];
  assert.doesNotMatch(code.replace(/^\s*\/\/.*$/gm, ""), /=>|`|\b(let|const|class)\b|\?\.|\?\?/, "an old browser can read it");
  const visit = ({ sorts = true, knows = () => true, modules = true, wasm = {} } = {}) => {
    const line = { textContent: "did not load", hidden: true, removeAttribute() {} };
    const page = { document: { createElement: () => (modules ? { noModule: false } : {}), querySelectorAll: () => [line] }, CSS: knows && { supports: knows }, WebAssembly: wasm };
    page.window = page;
    runInNewContext(`${sorts ? "" : "delete Array.prototype.toSorted;"}${code}`, page);
    return line.hidden ? "" : line.textContent;
  };
  assert.equal(visit(), "");
  for (const old of [{ sorts: false }, { knows: (it) => !it.includes(":has") }, { knows: (it) => !it.includes("svh") }, { knows: null }, { knows: () => { throw new Error("one word is not enough"); } }, { modules: false }, { wasm: undefined }].map((it) => ("wasm" in it ? { wasm: null } : it))) {
    assert.match(visit(old), /^This browser is older than the labs are made for, .* Firefox 121, Safari 16, or later\.$/);
  }
});

test("on a phone only a menu with the five levels of graphics has a layout of its own", () => {
  for (const file of ["pages.css", "academic.css"]) {
    const css = readFileSync(new URL(file, import.meta.url), "utf8").replace(/\/\*.*?\*\//gs, "");
    const narrow = [...css.matchAll(/@media \(max-width: (?:500|350)px\) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].flatMap(([, rules]) => [...rules.matchAll(/([^{}]*)\{([^{}]*)\}/g)]).filter(([, who]) => /\.view\b/.test(who));
    assert.ok(narrow.length > 1, file);
    for (const [, who, what] of narrow) assert.ok(who.includes(".view.levels") || /^\s*max-width:[^;]*;?\s*$/.test(what), `${file}: ${who.trim()}`);
  }
});
