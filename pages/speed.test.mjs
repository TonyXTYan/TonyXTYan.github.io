// speed.js on a stand-in for a page: the labs one after another, what is told of each, and that nothing of the reader's is changed by it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { foot, lines } from "./parts.mjs";

const AT = "https://tonyxtyan.github.io/QMKit/";
class El {
  constructor(tag) { Object.assign(this, { tag, kids: [], heard: {}, hidden: false, words: "" }); }
  get textContent() { return this.words + this.kids.map((it) => it.textContent).join(" "); }
  set textContent(text) { this.words = text; this.kids = []; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(type, f) { (this.heard[type] ??= []).push(f); }
  fire(type, more = {}) { for (const f of this.heard[type] ?? []) f({ type, ...more }); }
  append(...its) { for (const it of its) this.insertBefore(it, null); }
  insertBefore(it, next) { it.from = this; const at = next ? this.kids.indexOf(next) : this.kids.length; this.kids.splice(at, 0, it); this.world?.(it); }
  replaceChildren(...its) { this.kids = []; this.append(...its); }
  remove() { if (this.from) this.from.kids = this.from.kids.filter((it) => it !== this); }
  showModal() { this.open = true; }
  close() { this.open = false; this.fire("close"); }
  focus() {}
  click() { this.fire("click"); }
  find(tag) { return this.kids.flatMap((it) => [...(it.tag === tag ? [it] : []), ...it.find(tag)]); }
}

/** A front page with these labs: `{ ms, breaks, levels, controls }` each, `ms` the time between two of its frames. */
function open(labs, search = "") {
  const store = { "QMKit/bell": "mine" };
  const sessionStorage = new Proxy({}, {
    ownKeys: () => Object.keys(store), getOwnPropertyDescriptor: (_, key) => (key in store ? { value: store[key], enumerable: true, configurable: true } : undefined), has: (_, key) => key in store,
    get: (_, key) => ({ setItem: (k, v) => void (store[k] = v), removeItem: (k) => void delete store[k] })[key] ?? store[key],
  });
  const chosen = { level: "auto" }, set = [], touched = [], put = new Set();
  let now = 0;
  const held = []; // what a page that is put away was asked for: it comes when the page is back, cancelled or not, as in the worst case
  let holds = false;
  const raf = (ms) => (f) => { const go = () => (holds ? held.push(go) : f(now += ms)); setImmediate(go); return 1; };
  const cancelAnimationFrame = () => {};
  const button = Object.assign(new El("button"), { hidden: true });
  const film = { paused: false, pause() { this.paused = true; }, play: async () => void (film.paused = false) };
  const body = new El("body");
  /** What a frame gets once it is on the page: its own window, with the lab in it. */
  const world = (frame) => {
    if (frame.tag !== "iframe") return;
    const { ms = 16, breaks = false, throws = "", levels = null, other = false, share = null, pause = 0, rest = false } = labs[/demo\/(.*)\//.exec(frame.src)[1]];
    const failed = new El("p"), play = Object.assign(new El("button"), { textContent: "Play" });
    play.addEventListener("click", () => touched.push("play"));
    const slider = { min: "0", max: "10", value: "4", isConnected: true, dispatchEvent() { touched.push(this.value); store["QMKit/x"] = this.value; } };
    frame.contentWindow = {
      labErrors: throws ? [throws] : [], requestAnimationFrame: raf(ms), cancelAnimationFrame, Event: class {},
      labGraphics: levels && { levels: ["auto", ...levels], get: () => chosen.level, now: () => (chosen.level === "auto" ? levels[0] : chosen.level), set: (it) => { set.push(it); chosen.level = it; } },
    };
    slider.ownerDocument = { defaultView: frame.contentWindow };
    let asked = 0; // once a frame. `share` of the frames have something new of the lab in them, but for a pause after the first `pause`. It says that it is at `rest` then, or does not
    const drawn = () => { asked++; return Math.floor((pause && asked > pause ? Math.max(pause, asked - 60) : asked) * share); };
    setTimeout(() => {
      frame.contentDocument = {
        URL: frame.src, readyState: "complete", querySelector: (it) => (it.startsWith(".failed") ? (breaks ? failed : null) : (other ? /^\.labbar(,|$)/ : /^\.labbar/).test(it) ? {} : null),
        querySelectorAll: (it) => (it.includes("canvas") ? [{ width: 800, height: 500 }] : it.includes("button") ? [play] : [slider]),
      };
      setTimeout(() => {
        if (!breaks && !other) frame.contentWindow.labReady = { how: () => "js", ...(share !== null && { drawn, playing: () => share > 0 && !(rest && asked >= pause && asked < pause + 60) }) };
      }, labs[Object.keys(labs)[0]].early ? 0 : 12);
    }, 2);
  };
  El.prototype.world = world;
  const cards = Object.keys(labs).map((name) => ({ dataset: { name }, querySelector: (it) => (it === "a" ? { href: `${AT}${name.startsWith("xr/") ? name : `demo/${name}`}/?x=1` } : { textContent: ` The ${name} ` }) }));
  const world_ = {
    document: {
      currentScript: { dataset: { kit: "QMKit", lines: JSON.stringify(["Asking the cat"]) } }, visibilityState: "visible", body, addEventListener: (_, f) => put.add(f), removeEventListener: (_, f) => put.delete(f),
      createElement: (tag) => Object.assign(new El(tag), tag === "canvas" ? { getContext: () => null } : {}),
      querySelector: () => button, querySelectorAll: (it) => (it === "video" ? [film] : cards),
    },
    location: { search }, sessionStorage, AbortController, URLSearchParams, performance, navigator: { userAgent: "a browser", hardwareConcurrency: 8 }, innerWidth: 1200, innerHeight: 800, devicePixelRatio: 2,
    setTimeout: (f, ms) => setTimeout(f, ms > 15000 ? ms : ms / 50), clearTimeout, setInterval: (f, ms) => setInterval(f, ms), clearInterval, requestAnimationFrame: raf(1000 / 120), cancelAnimationFrame, matchMedia: () => ({ matches: false }), Blob, URL,
  };
  world_.window = world_;
  runInNewContext(readFileSync(new URL("speed.js", import.meta.url), "utf8"), world_);
  const over = async () => {
    for (let k = 0; k < 400 && !world_.labSpeed?.done; k++) await new Promise((go) => setTimeout(go, 10));
    return JSON.parse(JSON.stringify(world_.labSpeed));
  };
  const away = (hidden) => { world_.document.visibilityState = hidden ? "hidden" : "visible"; for (const f of put) f(); };
  const freeze = (on) => { holds = on; if (!on) for (const go of held.splice(0)) setImmediate(go); };
  return { freeze, button, body, film, store, set, touched, chosen, over, away, put, world: world_ };
}

test("every lab is opened and watched, and what it did is told, the slowest first", async () => {
  const page = open({ bell: { share: 0 }, golf: { ms: 40, throws: "no light" }, cat: { breaks: true }, "xr/room": {}, gpu: { other: true } });
  assert.equal(page.button.hidden, false);
  assert.equal(page.world.labSpeed, undefined, "and nothing starts by itself");
  page.button.click();
  assert.equal(page.film.paused, true);
  const { about, results } = await page.over();
  assert.deepEqual([about.kit, about.rate, about.processors, about.window], ["QMKit", 120, 8, [1200, 800]]);
  assert.deepEqual(results.map(({ lab, fps, error, errors }) => [lab, fps, error, errors]), [["QMKit/bell", 63, undefined, []], ["QMKit/golf", 25, undefined, ["no light"]], ["QMKit/cat", undefined, "did not start", []]]);
  assert.deepEqual([results[0].how, results[0].pictures, results[0].pixels], ["js", null, [800, 500]], "one that stands still says nothing about its own pictures");
  const [dialog] = page.body.find("dialog");
  assert.match(dialog.find("h2")[0].textContent, /^0 of 3 had no error and 45 new pictures a second or more, and 1 could have had them$/);
  assert.deepEqual(dialog.find("tr").slice(1).map((it) => it.find("td")[0].textContent), ["The cat", "The golf: 1 error, no light", "The bell"]);
  assert.deepEqual(dialog.find("tr").slice(1).map((it) => it.find("td")[1].textContent), ["", "up to 25", "up to 63"], "none of them counted");
  assert.equal(page.world.labSpeed.now, "gpu", "the one that was open last");
  assert.deepEqual(page.store, { "QMKit/bell": "mine" }, "the settings of this tab are as they were");
  dialog.find("button").at(-1).click();
  assert.deepEqual([page.body.kids.length, page.film.paused], [0, false]);
});

test("an address starts it, on some labs, at every level, with every slider moved, and leaves the reader's level as it was", async () => {
  const page = open({ bell: { levels: ["medium", "high"] }, golf: {} }, "?speed&only=bell&levels=all&controls&seconds=0.2");
  const { results } = await page.over();
  assert.deepEqual(results.map(({ asked, level }) => [asked, level]), [["auto", "medium"], ["medium", "medium"], ["high", "high"]]);
  assert.deepEqual([page.set, page.chosen.level], [["auto", "medium", "high", "auto"], "auto"]);
  assert.deepEqual(page.touched, ["play", "0", "10", "4"]);
  assert.deepEqual(page.store, { "QMKit/bell": "mine" });
});

test("a lab whose pictures come slower than the browser could draw is told by its own", async () => {
  const page = open({ bell: { share: 0.05, early: true } }, "?speed=r7&seconds=8");
  const { run, results: [it] } = await page.over();
  assert.equal(run, "r7");
  assert.equal(it.fps, 63);
  assert.equal(it.pictures, 3);
  const [dialog] = page.body.find("dialog");
  assert.match(dialog.find("h2")[0].textContent, /^0 of 1 had no error and 45/);
  assert.equal(dialog.find("td")[1].textContent, String(it.pictures));
});

test("the rest before a lab starts over is no part of its pace, and a lab that stands still while it should move is slow", async () => {
  const page = open({ bell: { share: 1, pause: 20, rest: true }, golf: { share: 0.5, ms: 10 }, cat: { share: 1, pause: 8 } }, "?seconds=2&speed");
  const { results } = await page.over();
  const [rests, half, stands] = results;
  assert.ok(rests.pictures >= 60 && rests.gap < 40, `${rests.pictures}, ${rests.gap} ms`);
  assert.equal(half.pictures, 50);
  assert.ok(stands.pictures < 45 && stands.gap > 900, `${stands.pictures}, ${stands.gap} ms`);
});

test("what was measured while the page was put away counts for nothing", async () => {
  const page = open({ bell: { share: 1 } }, "?seconds=8");
  page.button.click();
  for (let k = 0; k < 100 && !page.put.size; k++) await new Promise((go) => setTimeout(go, 2));
  page.away(true);
  await new Promise((go) => setTimeout(go, 60));
  assert.equal(page.world.labSpeed.results.length, 0, "it waits");
  page.away(false);
  const { results: [it] } = await page.over();
  assert.equal(it.fps, 63);
  assert.equal(page.put.size, 0);
});

test("a look that was given up takes no part in the next one, though a frame of it comes later", async () => {
  const page = open({ bell: { share: 1 } }, "?seconds=2");
  page.button.click();
  for (let k = 0; k < 100 && !page.put.size; k++) await new Promise((go) => setTimeout(go, 2));
  page.freeze(true);
  page.away(true);
  await new Promise((go) => setTimeout(go, 300)); // longer than the time after which a look is given up here
  page.away(false);
  await new Promise((go) => setTimeout(go, 60)); // the next look has begun
  page.freeze(false);
  const { results: [it] } = await page.over();
  assert.deepEqual([it.frames, it.pictures], [126, 63]);
});

test("a fast lab with an error is no good one, and its error is there to read", async () => {
  const page = open({ bell: { share: 1, throws: "boom" } });
  page.button.click();
  await page.over();
  const [dialog] = page.body.find("dialog");
  assert.match(dialog.find("h2")[0].textContent, /^0 of 1 /);
  assert.equal(dialog.find("td")[0].textContent, "The bell: 1 error, boom");
  assert.equal(dialog.find("tr")[1].className, "low");
});

test("it stops when it is told to, also in the middle of a lab, puts everything back, and can start anew", async () => {
  const labs = { bell: { levels: ["medium", "high"] }, golf: {} };
  for (const wait of [0, 40]) {
    const page = open(labs, "?levels=all&controls");
    page.button.click();
    assert.equal(page.button.disabled, true);
    await new Promise((go) => setTimeout(go, wait));
    page.body.find("button")[0].click();
    await new Promise((go) => setTimeout(go, 20));
    const { done, results, step } = page.world.labSpeed;
    assert.deepEqual([done, page.body.kids.length, results.length, page.button.disabled], [false, 0, 0, false]);
    assert.deepEqual([page.store, page.chosen.level], [{ "QMKit/bell": "mine" }, "auto"]);
    await new Promise((go) => setTimeout(go, 60));
    assert.equal(page.world.labSpeed.step, step, "nothing goes on behind it");
    page.button.click();
    assert.equal((await page.over()).results.length, 4);
  }
});

test("only a front page has the button, with words of its own kit to wait by", () => {
  assert.doesNotMatch(foot({ kit: "SRKit" }), /class="speed"/);
  const [, words] = /data-kit="SRKit" data-lines="([^"]*)"/.exec(foot({ kit: "SRKit", keep: true }));
  assert.deepEqual(JSON.parse(words.replaceAll("&#34;", '"')), lines("SRKit"));
  assert.ok(lines("SRKit").includes("Synchronising the clocks") && !lines("QMKit").includes("Synchronising the clocks") && lines("Another").length > 5);
});
