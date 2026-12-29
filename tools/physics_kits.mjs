// Writes PhysicsKits/index.html, the page of all kits: https://tonyxtyan.github.io/PhysicsKits/
//
//     node tools/physics_kits.mjs           writes it
//     node tools/physics_kits.mjs --check   fails if it isn't what this would write
//
// The kits and their labs are in tools/pages/, which are the pages that the kits share: `node tools/pages/take.mjs CHECKOUT COMMIT`
// takes a newer commit of the branch labs-shared. The pictures are on the branch assets-only, in assets/kits/.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { TAGS, LEVELS, about, address, base, css, dressed, fonts, home, kits, known, look, popup, popupScript, slug } from "./pages/parts.mjs";

/** Four labs of each kit for its row. Those with one picture have the same in dark and in light. */
const SHOWN = {
  QMKit: ["double-slit", "hydrogen", "golf", "quantum-measurement"],
  SRKit: ["twins", "flyby", "sky", "jets"],
  GRKit: ["lens", "merger", "orbits", "message"],
  EMKit: ["slab", "radar", "antenna", "solid"],
  ThermoKit: ["ideal-gas", "stirling", "ising", "radiation"],
};
const TWO = ["SRKit/twins", "SRKit/flyby", "SRKit/sky", "SRKit/jets", "EMKit/radar", "EMKit/antenna", "EMKit/solid", ...SHOWN.ThermoKit.map((it) => `ThermoKit/${it}`)];
const DOCS = { QMKit: "docs/", SRKit: "docs/", GRKit: "https://github.com/TonyXTYan/GRKit/blob/claude/dev/docs/labs.md", EMKit: "docs/", ThermoKit: "https://github.com/TonyXTYan/ThermoKit/tree/main/docs" };

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const here = (url) => url.replace("https://tonyxtyan.github.io", "");
const total = kits.reduce((n, kit) => n + known(kit.name).length, 0);

/** What the page says it is, at its top and in its description. The kits whose first labs are still to come are told apart, and move over once labs.json has a lab of theirs. */
const [ready, started] = [true, false].map((labs) => kits.filter((kit) => (known(kit.name).length > 0) === labs));
const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const and = (its) => (its.length < 2 ? its.join("") : `${its.slice(0, -1).join(", ")} and ${its.at(-1)}`);
const proved = kits.reduce((n, { checks = [] }) => n + (checks.find(({ what }) => what.endsWith("in Lean"))?.n ?? 0), 0);
const ABOUT = `${NUMBER[kits.length]} open-source kits that calculate physics and mathematics, and show it: ${total} labs that run in your browser, on quantum mechanics, relativity, electromagnetism, heat and statistical mechanics. Lean has checked ${proved.toLocaleString("en-GB")} theorems behind them.${started.length ? ` ${and(started.map((kit) => kit.name))} ${started.length > 1 ? "have" : "has"} just started.` : ""}`;

const checked = (kit) => (kit.checks ? `<p class="checked">${and(kit.checks.map(({ n, what, at }) => `<a href="${kit.code}/${at}">${n.toLocaleString("en-GB")} ${safe(what)}</a>`))}</p>\n` : "");

const picture = (kit, name) => {
  const file = `../assets/kits/${kit.toLowerCase()}-${name}`;
  const img = (end, when) => `<img${when} src="${file}${end}.webp" width="480" height="300" alt="" loading="lazy" decoding="async">`;
  return `<span class="picture">${TWO.includes(`${kit}/${name}`) ? img("-dark", ' class="when-dark"') + img("-light", ' class="when-light"') : img("", "")}</span>`;
};
const row = (kit) => `<section class="kit" data-kit="${kit.name}" aria-labelledby="${kit.name}">
<div class="about">
<h2 id="${kit.name}"><a href="${here(home(kit))}">${kit.name}</a></h2>
<p class="subject">${safe(kit.subject)}</p>
<p>${safe(kit.line)}</p>
${checked(kit)}<p class="links">${known(kit.name).length ? `<a href="${here(kit.site)}">All ${known(kit.name).length} labs</a>` : ""}${DOCS[kit.name] ? ` <a href="${here(new URL(DOCS[kit.name], kit.site).href)}">Documentation</a>` : ""} <a href="${kit.code}">Code</a></p>
</div>
${!known(kit.name).length ? `<p class="soon">Labs are on the way.</p>` : `<ul>
${(SHOWN[kit.name] ?? known(kit.name).slice(0, 4)).map((name) => `<li><a class="card" href="${here(address(kit.name, name))}">${picture(kit.name, name)}<h3>${safe(about(kit.name, name).title)}</h3></a></li>`).join("\n")}
</ul>`}
</section>`;
const line = (kit) => (name) => {
  const it = about(kit, name);
  return `<li data-kit-name="${kit}" data-level="${slug(it.level)}" data-tags="${it.tags.join(" ")}" data-words="${safe(`${name} ${it.area}`)}"><a href="${here(address(kit, name))}">${safe(it.title)}${it.tags.includes("webxr") ? " in a headset" : ""}</a> <span class="which">${kit}</span></li>`;
};
const count = (test) => kits.reduce((n, kit) => n + known(kit.name).filter((name) => test(about(kit.name, name))).length, 0);
const LEVEL = { intro: "Introduction", "first course": "First course", "second course": "Second course", advanced: "Advanced" };

const STYLE = `
/* --- the kits, a row for each --- */
.bar { align-items: center; }
.bar .find { padding-block: 6px; }
.kit { display: grid; grid-template-columns: minmax(230px, 300px) minmax(0, 1fr); gap: 16px 40px; align-items: center; max-width: 1500px; margin: 0 auto; padding: 24px var(--gutter); border-top: 1px solid var(--line); }
.kit:first-of-type { border-top: 0; }
.kit h2 { font-size: 1.7rem; }
.kit h2 a { color: var(--accent); text-decoration: none; }
.kit h2 a:hover { text-decoration: underline; text-decoration-thickness: 1px; }
.kit p { font-size: 15px; margin-top: 6px; }
.kit .subject { margin-top: 4px; color: var(--ink); font-size: 16px; }
.kit .checked, .kit .checked a { color: var(--soft); font-size: 14px; }
.checked a { text-decoration: none; }
.checked a:hover { color: var(--ink); text-decoration: underline; }
.links { display: flex; flex-wrap: wrap; gap: 4px 18px; }
.kit ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; margin: 0; padding: 0; list-style: none; }
.kit .card h3 { margin-top: 8px; font-size: 1.05rem; }
.kit .soon { margin: 0; padding: 18px 20px; border: 1px dashed var(--edge); border-radius: var(--corner); justify-self: start; }
/* --- every lab by name --- */
.every, .more { max-width: 1500px; margin: 0 auto; padding: 24px var(--gutter); border-top: 1px solid var(--line); }
.every summary { width: max-content; cursor: pointer; font: 500 1.4rem/1.3 var(--serif); }
.every ul { columns: 260px; column-gap: 32px; margin: 18px 0 0; padding: 0; list-style: none; }
.every li { break-inside: avoid; padding: 5px 0; }
.every li a { text-decoration: none; }
.every li a:hover { text-decoration: underline; }
.every .which { color: var(--soft); font-size: 14px; }
.every li[hidden], .finding .kit, .finding .more { display: none; }
.finding .every { border-top: 0; }
.every.only summary { list-style: none; cursor: default; }
.every.only summary::-webkit-details-marker { display: none; }
.more h2 { font-size: 1.4rem; }
.end { padding: 20px var(--gutter) 32px; border-top: 1px solid var(--line); }
.end p { max-width: calc(1500px - 2 * var(--gutter)); margin: 0 auto; font-size: 15px; display: flex; flex-wrap: wrap; gap: 6px 24px; }
@media (max-width: 1000px) {
  .kit { grid-template-columns: minmax(0, 1fr); padding-block: 22px; }
  .kit ul { gap: 14px; }
}
@media (max-width: 640px) {
  /* Three of the four stand in one row, so that all the kits are soon seen. */
  .kit ul { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .kit li:nth-child(4) { display: none; }
  .kit .card h3 { font-size: 0.95rem; }
  .every ul { columns: 1; }
  .every li { padding: 9px 0; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 12px; }
}`;

/** Runs in the page: search and the filters, which all stand in the address, as in ?q=clock&level=intro,first-course. */
function finder() {
  const form = document.querySelector(".find");
  const every = document.querySelector(".every");
  const summary = every.querySelector("summary");
  const all = summary.textContent;
  const labs = [...every.querySelectorAll("li")];
  const flat = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = new Map(labs.map((it) => [it, flat(`${it.textContent} ${it.dataset.words} ${it.dataset.level} ${it.dataset.tags}`)]));
  const q = form.elements.q;
  const boxes = [...form.querySelectorAll("[type=checkbox]")];
  const rows = [...new Set(boxes.map((it) => it.name))];
  const on = (row) => boxes.filter((it) => it.name === row && it.checked).map((it) => it.value);
  const given = new URLSearchParams(location.search);
  q.value = given.get("q") ?? "";
  for (const it of boxes) it.checked = (given.get(it.name) ?? "").split(",").includes(it.value);
  const has = { kit: (it) => [it.dataset.kitName], level: (it) => [it.dataset.level], kind: (it) => it.dataset.tags.split(" ") };
  const show = () => {
    const terms = flat(q.value).split(/\s+/).filter(Boolean);
    const asked = rows.map((row) => [row, on(row)]).filter(([, its]) => its.length);
    const finding = terms.length > 0 || asked.length > 0;
    let n = 0;
    for (const it of labs) {
      const fits = asked.every(([row, its]) => has[row](it).some((value) => its.includes(value))) && terms.every((term) => words.get(it).includes(term));
      it.hidden = !fits;
      n += fits;
    }
    if (finding !== every.classList.contains("only")) every.open = finding;
    document.body.classList.toggle("finding", finding);
    every.classList.toggle("only", finding);
    summary.textContent = !finding ? all : n === 1 ? "1 lab" : n ? `${n} labs` : "No lab fits. Try another word, or fewer filters.";
    form.dispatchEvent(new CustomEvent("drawn", { detail: { labs: n } }));
  };
  const write = () => {
    const to = new URLSearchParams(location.search);
    for (const [name, value] of [["q", q.value.trim()], ...rows.map((row) => [row, on(row).join(",")])]) value ? to.set(name, value) : to.delete(name);
    history.replaceState(null, "", `${location.pathname}${to.size ? `?${String(to).replaceAll("%2C", ",")}` : ""}${location.hash}`);
  };
  const changed = () => { show(); write(); };
  form.addEventListener("input", changed);
  form.addEventListener("cleared", changed);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const its = labs.filter((it) => !it.hidden);
    if (its.length === 1) its[0].querySelector("a").click();
  });
  summary.addEventListener("click", (e) => { if (every.classList.contains("only")) e.preventDefault(); });
  addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("input, select, textarea")) {
      e.preventDefault();
      q.focus();
    }
  });
  form.hidden = false;
  show();
}

const page = `<!doctype html>
<!-- tools/physics_kits.mjs writes this page. Change it there. -->
<html lang="en-AU" data-kit="PhysicsKits">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Physics Kits: ${total} labs in your browser</title>
<meta name="description" content="${safe(ABOUT)}">
<link rel="canonical" href="https://tonyxtyan.github.io/PhysicsKits/">
${dressed("qmkit-theme")}
<link rel="icon" href="data:,">
${fonts()}
<style>
${base()}
${css()}
${STYLE}
</style>
</head>
<body>
<a class="skip" href="#kits">Skip to the kits</a>
<header class="top">
<h1>Physics Kits</h1>
<p>${safe(ABOUT)}</p>
</header>
<div class="head bar">
<form class="find" role="search" hidden>
<input type="search" name="q" placeholder="Find a lab in any kit" aria-label="Find a lab in any kit" autocomplete="off" spellcheck="false">
${popup({ rows: [
    { name: "kit", words: "Kit", all: ready.map((kit) => [kit.name, kit.name, known(kit.name).length]) },
    { name: "level", words: "Level", all: LEVELS.map((level) => [slug(level), LEVEL[level], count((it) => it.level === level)]) },
    { name: "kind", words: "Kind", all: Object.entries(TAGS).map(([tag, words]) => [tag, words, count((it) => it.tags.includes(tag))]).filter(([, , n]) => n) },
    { name: "look", words: "Style", one: "modern", all: [["modern", "Modern"], ["academic", "Academic"]] },
  ] })}
</form>
<nav class="kinds" aria-label="Site"><a class="link" href="/">Tony XT Yan</a></nav>
${look}
</div>
<main id="kits">
${kits.map(row).join("\n")}
<details class="every" id="labs">
<summary>All ${total} labs by name</summary>
<ul>
${kits.flatMap((kit) => known(kit.name).map((name) => [about(kit.name, name).title, line(kit.name)(name)])).sort(([a], [b]) => a.localeCompare(b, "en")).map(([, it]) => it).join("\n")}
</ul>
</details>
<section class="more" aria-labelledby="proofs">
<h2 id="proofs">Proofs</h2>
<p>Eight libraries of machine-checked proofs stand beside the kits, in quantum mechanics, quantum optics, cold atoms, relativity, statistical mechanics, electromagnetism, classical mechanics and mathematical physics.</p>
<p class="links"><a href="/physlib_Extensions/">Physics in Lean</a> <a href="/physlib_Extensions/explorer/">Theorem explorer</a></p>
</section>
</main>
${popupScript()}
<script>(${String(finder)})();</script>
</body>
</html>
`;

const at = new URL("../PhysicsKits/index.html", import.meta.url);
if (process.argv[2] === "--check") {
  if (readFileSync(at, "utf8") !== page) {
    console.error("PhysicsKits/index.html is not what tools/physics_kits.mjs writes: run it");
    process.exit(1);
  }
} else {
  mkdirSync(new URL(".", at), { recursive: true });
  writeFileSync(at, page);
  console.log(`PhysicsKits/index.html: ${kits.length} kits, ${total} labs, ${Math.round(page.length / 1024)} kB`);
}
