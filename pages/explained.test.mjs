// The page that explains a lab, from a lab made up here.

import { test } from "node:test";
import assert from "node:assert/strict";
import { bounded, explained, explainedBar, part, settings } from "./explained.mjs";
import { readMore, reads } from "./parts.mjs";

const html = (text) => String(text).replaceAll("<", "&lt;").replace(/\$([^$]+)\$/g, "<math>$1</math>");
const demo = {
  name: "spring", title: "A <spring>", words: [Symbol("story"), "Pull at $x$."], model: "", sound: { setting: "sound" },
  params: {
    pull: { kind: "range", label: (p) => (p.end === "free" ? "Pull" : "Push"), min: 0, max: 4, value: 1, text: (v, p) => `${v} ${p.end === "free" ? "N" : "kN"}` },
    end: { kind: "choice", label: "The other end", options: [["free", "Free"], ["held", "Held"]], value: "free", text: (v) => ({ free: "Free", held: "Held" })[v] },
    many: { kind: "several", label: "Show", options: Array.from({ length: 12 }, (_, i) => [`k${i}`, `Kind ${i}`]), value: "none", text: () => "none", note: "As many as you like." },
    spins: { kind: "letters", label: "Spins", options: [["L", "Left"], ["R", "Right"]], value: "auto", text: () => "picked by the lab" },
    fine: { kind: "range", label: "Steps", min: 1, max: 2, value: 1, text: String, advanced: true },
    sound: { kind: "choice", label: "Sound", options: [["on", "On"]], value: "on", text: () => "On" },
    backend: { kind: "choice", label: "Worked out by", options: [["js", "JavaScript"]], value: "js", text: () => "JavaScript" },
  },
  notes: [["Why it swings", "Because."], ["What is computed", "All $E$.", "springs/#all"], ["What is left out", "Friction."]],
};
const start = { pull: 1, end: "free", many: "none", spins: "auto", fine: 1, sound: "on", backend: "js" };

test("a note's title says where it goes", () => {
  for (const [title, where] of [["What is left out", "limits"], ["Limit: branches do not interfere", "limits"], ["Where it stops being right", "limits"], ["Hidden limits", "limits"], ["Method", "method"], ["How it is worked out", "method"], ["Checks", "method"], ["Units", "method"], ["Many worlds", "physics"], ["What you hear", "physics"]]) assert.equal(part(title), where, title);
  assert.ok(bounded(demo) && !bounded({ notes: demo.notes.slice(0, 2) }));
});
test("the settings are in the lab's own words, without its sound and what works it out", () => {
  assert.deepEqual(settings(demo, start).map(([label, what, note, more]) => [label, what, note, more]), [
    ["Pull", "0 N to 4 N. At first: 1 N.", "", false],
    ["The other end", "Free, Held. At first: Free.", "", false],
    ["Show", "Any of Kind 0, Kind 1, Kind 2, Kind 3, Kind 4, Kind 5, Kind 6 and 5 more. At first: none.", "As many as you like.", false],
    ["Spins", "Left, Right, for each. At first: picked by the lab.", "", false],
    ["Steps", "1 to 2. At first: 1.", "", true],
  ]);
});
test("a range that hangs on other settings is that of the lab as it opens, with the unit that goes with it", () => {
  const lab = { params: {
    wells: { kind: "choice", label: "Wells", options: [["near", "Near"], ["far", "Far"]], value: "near", text: (v) => ({ near: "Near", far: "Far" })[v] },
    time: { kind: "range", label: (p) => (p.wells === "near" ? "Turns to the next pulse" : "Turns in the run"), min: 0, max: 40, value: 1, limits: (p) => (p.wells === "near" ? [0, 1] : [0, 40]), text: (v) => `${v} turns` },
    far: { kind: "range", label: "How far", min: 1, max: 2, value: 1, when: (p) => p.wells === "far", text: String },
  } };
  assert.deepEqual(settings(lab, { wells: "near", time: 0.5, far: 1 }).slice(1).map(([label, what]) => [label, what]), [
    ["Turns to the next pulse", "0 turns to 1 turns, with the other settings as they are at first. At first: 0.5 turns."],
    ["How far", "1 to 2. At first: 1. It is there once another setting asks for it."],
  ]);
});
test("the page has the physics, the method, the limits and the settings in that order, each once, and nothing unwritten", () => {
  const page = explained({ demo, start, line: "Pull it &amp; let go.", html, docs: "../../docs/", read: { docs: { to: "../../docs/springs/", words: "Springs" } } });
  assert.deepEqual([...page.matchAll(/<h2[^>]*>([^<]+)/g)].map(([, it]) => it), ["What it shows", "The physics", "The method", "What it leaves out, and where it stops", "What you can set"]);
  assert.ok(page.includes("<h1>A &#60;spring&#62;</h1>") && page.includes("Pull at <math>x</math>.") && page.includes('<a href="../../docs/springs/#all">More in the documentation</a>'));
  for (const { 0: it } of demo.notes) assert.equal(page.split(`<h3>${it}</h3>`).length, 2, it);
  assert.doesNotMatch(page, /undefined|Symbol|null/);
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map(([, it]) => it);
  assert.equal(new Set(ids).size, ids.length);
  const short = explained({ demo: { ...demo, params: {}, notes: demo.notes.slice(2) }, start: {}, line: "", html, read: {} });
  assert.deepEqual([...short.matchAll(/<h2[^>]*>([^<]+)/g)].map(([, it]) => it), ["What it shows", "What it leaves out, and where it stops"], "no heading without words");
});
test("the lab leads to its page, and the page back to the lab and on to the documentation", () => {
  const read = { explained: true, docs: { to: "../docs/a/", words: "Springs" } };
  assert.match(reads(read), /href="explained\/"[^]*Explained/);
  assert.match(readMore(read), /<dd><a href="explained\/">[^]*href="\.\.\/docs\/a\/"/);
  const bar = explainedBar({ title: "A <spring>", read: { docs: { to: "../../docs/a/", words: "Springs" } } });
  assert.match(bar, /class="all" href="\.\.\/"[^]*A &#60;spring&#62;[^]*href="\.\.\/\.\.\/docs\/a\/"/);
  assert.match(bar, /aria-label="Return to A &#60;spring&#62;"/);
  assert.match(bar, /aria-label="Documentation"/);
  assert.match(reads(read), /aria-label="Explained"/);
  assert.doesNotMatch(bar, /class="tool/);
});
