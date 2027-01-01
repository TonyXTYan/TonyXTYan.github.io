import { test } from "node:test";
import assert from "node:assert/strict";
import { pace, tooSlow } from "./pace.mjs";

/** A lab whose every frame does as much as `n` of the fixed pieces. */
const lab = (name, n, more = {}) => ({ name, n, ...more });
class Run {
  constructor(demo) { Object.assign(this, { demo, t: 0, end: 1, pace: 2 }); }
  advance(by) {
    this.t += by;
    let a = 1.1, sum = 0;
    for (let k = 0; k < this.demo.n * 2e6; k++) { a = a * 1.0000001 + 1e-9; sum += Math.sqrt(a) * a; }
    this.sum = sum;
  }
  seek(t) { this.t = t; this.back = true; }
  get frame() { return {}; }
}
test("a lab that takes much longer than it may is named, and one that says it is heavy may take longer", () => {
  const all = pace([lab("quick", 0.05), lab("slow", 6), lab("beside", 4.5, { heavy: true }), lab("known", 6)], Run, { more: { known: 20 }, frames: 9, goes: 2 });
  assert.deepEqual(new Set([all[0].name, all[1].name]), new Set(["slow", "known"]), "the most work first");
  assert.equal(all.at(-1).name, "quick");
  assert.deepEqual(tooSlow(all).map((it) => it.split(" ")[0]), ["slow"]);
});
