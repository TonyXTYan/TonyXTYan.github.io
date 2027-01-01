// loading.js on a stand-in for a page: when it comes, what it says, and when it goes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { barScript } from "./parts.mjs";

function open({ still = false, framed = false } = {}) {
  const heard = {}, here = [];
  let now = 0, tick = null, box = null, failed = null;
  const El = () => ({ style: {}, kids: [], setAttribute(name, value) { this[name] = value; }, appendChild(it) { this.kids.push(it); return it; } });
  const body = Object.assign(El(), { appendChild(it) { box = Object.assign(it, { remove: () => (box = null) }); return it; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }) });
  const stage = { getBoundingClientRect: () => ({ left: 0, top: 100, width: 600, height: 400 }) };
  const world = { ...(framed && { top: {}, self: {} }), console: { error() {} } };
  const [, lines] = /data-lines="([^"]*)"/.exec(barScript());
  runInNewContext(readFileSync(new URL("loading.js", import.meta.url), "utf8"), Object.assign(world, {
    document: {
      documentElement: { dataset: { kit: "GRKit" } }, currentScript: { dataset: { lines: lines.replaceAll("&#34;", '"') } }, body, createElement: El,
      querySelector: (it) => (it.startsWith(".failed") ? failed : it === ".demo .stage" ? stage : null), querySelectorAll: () => ["a.js", "b.js", "c.js"].map((href) => ({ href })),
    },
    performance: { now: () => now, getEntriesByType: () => here.map((name) => ({ name, responseEnd: 1 })) }, innerHeight: 700, matchMedia: () => ({ matches: still }),
    addEventListener: (type, f) => (heard[type] = f), setInterval: (f) => ((tick = f), 1), clearInterval: () => (tick = null),
  }));
  return {
    world, heard,
    here, at: (ms) => { now = ms; tick?.(); }, ready: (detail) => heard["lab-ready"]({ detail }), fail: () => (failed = {}), get going() { return Boolean(tick); },
    get said() { return box && { fun: box.kids[0].textContent, value: box.kids[1].value, told: box.kids[2].textContent, at: [box.style.left, box.style.top] }; },
  };
}

test("a lab that is there in a moment shows no bar", () => {
  const it = open();
  it.at(300);
  it.ready({});
  assert.deepEqual([it.said, it.going], [null, false]);
});

test("the bar goes by the files that have come, then by the lab, and leaves with the first picture", () => {
  const it = open();
  it.here.push("a.js");
  it.at(600);
  assert.deepEqual([it.said.told, it.said.value, it.said.at], ["1 of 3 files are here", 0.22, ["300px", "300px"]]);
  const { fun } = it.said;
  assert.match(fun, /…$/);
  it.at(3000);
  assert.notEqual(it.said.fun, fun, "another line after a while");
  it.here.push("b.js", "c.js");
  it.at(3100);
  assert.equal(it.said.told, "Starting the lab");
  let n = 0;
  it.ready({ drawn: () => n });
  it.at(3200);
  assert.deepEqual([it.said.told, it.said.value], ["Working out the first picture", 0.85]);
  n = 1;
  it.at(3300);
  assert.deepEqual([it.said, it.going], [null, false]);
});

test("with less motion one line stays, and a lab that doesn't start takes the bar with it", () => {
  const it = open({ still: true });
  it.at(600);
  const { fun } = it.said;
  it.at(9000);
  assert.equal(it.said.fun, fun);
  it.fail();
  it.at(9100);
  assert.deepEqual([it.said, it.going], [null, false]);
});

test("what a lab says when it is ready stays, and in a frame its errors too, for who looks later", () => {
  const alone = open(), detail = { drawn: () => 1 };
  alone.ready(detail);
  assert.deepEqual([alone.world.labReady, alone.world.labErrors], [detail, undefined]);
  const { world, heard } = open({ framed: true });
  heard.error({ message: "no light" });
  heard.error({ target: { src: "a.js" } });
  heard.unhandledrejection({ reason: new Error("no atoms") });
  world.console.error("too", "dark");
  assert.deepEqual([...world.labErrors], ["no light", "a.js did not load", "no atoms", "too dark"]);
});
