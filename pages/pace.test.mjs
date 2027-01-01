import { test } from "node:test";
import assert from "node:assert/strict";
import { pace, tooSlow } from "./pace.mjs";

/** A lab whose every frame takes `ms`. The fixed piece takes 5 to 15, so the numbers below hold on a computer of any speed that there is. */
const lab = (name, ms, more = {}) => ({ name, ms, ...more });
class Run {
  constructor(demo) { Object.assign(this, { demo, t: 0, end: 1, pace: 2 }); }
  advance(by) {
    this.t += by;
    for (const from = performance.now(); performance.now() - from < this.demo.ms;);
  }
  seek(t) { this.t = t; this.back = true; }
  get frame() { return {}; }
}
test("a lab that takes much longer than it may is named, and one that says it is heavy may take longer", () => {
  const all = pace([lab("quick", 0.1), lab("slow", 160), lab("beside", 100, { heavy: true }), lab("known", 160)], Run, { more: { known: 60 }, frames: 9, goes: 2 });
  assert.deepEqual(new Set([all[0].name, all[1].name]), new Set(["slow", "known"]), "the most work first");
  assert.equal(all.at(-1).name, "quick");
  assert.deepEqual(tooSlow(all).map((it) => it.split(" ")[0]), ["slow"]);
});
