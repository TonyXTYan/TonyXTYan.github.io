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
  const chosen = { level: "auto" }, set = [], touched = [];
  let now = 0;
  const raf = (ms) => (f) => setImmediate(() => f(now += ms));
  const button = Object.assign(new El("button"), { hidden: true });
  const film = { paused: false, pause() { this.paused = true; }, play: async () => void (film.paused = false) };
  const body = new El("body");
  /** What a frame gets once it is on the page: its own window, with the lab in it. */
  const world = (frame) => {
    if (frame.tag !== "iframe") return;
    const { ms = 16, breaks = false, throws = "", levels = null, other = false } = labs[/demo\/(.*)\//.exec(frame.src)[1]];
    const heard = {};
    const failed = new El("p"), play = Object.assign(new El("button"), { textContent: "Play" });
    play.addEventListener("click", () => touched.push("play"));
    const slider = { min: "0", max: "10", value: "4", isConnected: true, dispatchEvent() { touched.push(this.value); store["QMKit/x"] = this.value; } };
    frame.contentWindow = {
      console: { error() {} }, requestAnimationFrame: raf(ms), addEventListener: (type, f) => (heard[type] = f), Event: class {},
      labGraphics: levels && { levels: ["auto", ...levels], get: () => chosen.level, now: () => (chosen.level === "auto" ? levels[0] : chosen.level), set: (it) => { set.push(it); chosen.level = it; } },
    };
    slider.ownerDocument = { defaultView: frame.contentWindow };
    let drawn = 0;
    setTimeout(() => {
      frame.contentDocument = {
        URL: frame.src, readyState: "complete", querySelector: (it) => (it.startsWith(".failed") ? (breaks ? failed : null) : it.startsWith(".labbar") && !other ? {} : null),
        querySelectorAll: (it) => (it.includes("canvas") ? [{ width: 800, height: 500 }] : it.includes("button") ? [play] : [slider]),
      };
      setTimeout(() => {
        if (throws) frame.contentWindow.console.error(throws);
        if (!breaks && !other) heard["lab-ready"]({ detail: { how: () => "js", drawn: () => (drawn += 5) } });
      }, 12);
    }, 2);
  };
  El.prototype.world = world;
  const cards = Object.keys(labs).map((name) => ({ dataset: { name }, querySelector: (it) => (it === "a" ? { href: `${AT}${name.startsWith("xr/") ? name : `demo/${name}`}/?x=1` } : { textContent: ` The ${name} ` }) }));
  const world_ = {
    document: {
      currentScript: { dataset: { kit: "QMKit", lines: JSON.stringify(["Asking the cat"]) } }, visibilityState: "visible", body,
      createElement: (tag) => Object.assign(new El(tag), tag === "canvas" ? { getContext: () => null } : {}),
      querySelector: () => button, querySelectorAll: (it) => (it === "video" ? [film] : cards),
    },
    location: { search }, sessionStorage, URLSearchParams, performance, navigator: { userAgent: "a browser", hardwareConcurrency: 8 }, innerWidth: 1200, innerHeight: 800, devicePixelRatio: 2,
    setTimeout: (f, ms) => setTimeout(f, ms > 15000 ? ms : ms / 50), clearTimeout, setInterval: (f, ms) => setInterval(f, ms), clearInterval, requestAnimationFrame: raf(1000 / 120), matchMedia: () => ({ matches: false }), Blob, URL,
  };
  world_.window = world_;
  runInNewContext(readFileSync(new URL("speed.js", import.meta.url), "utf8"), world_);
  const over = async () => {
    for (let k = 0; k < 400 && !world_.labSpeed?.done; k++) await new Promise((go) => setTimeout(go, 10));
    return JSON.parse(JSON.stringify(world_.labSpeed));
  };
  return { button, body, film, store, set, touched, chosen, over, world: world_ };
}

test("every lab is opened and watched, and what it did is told, the slowest first", async () => {
  const page = open({ bell: {}, golf: { ms: 40, throws: "no light" }, cat: { breaks: true }, "xr/room": {}, gpu: { other: true } });
  assert.equal(page.button.hidden, false);
  assert.equal(page.world.labSpeed, undefined, "and nothing starts by itself");
  page.button.click();
  assert.equal(page.film.paused, true);
  const { about, results } = await page.over();
  assert.deepEqual([about.kit, about.rate, about.processors, about.window], ["QMKit", 120, 8, [1200, 800]]);
  assert.deepEqual(results.map(({ lab, fps, error, errors }) => [lab, fps, error, errors]), [["QMKit/bell", 63, undefined, []], ["QMKit/golf", 25, undefined, ["no light"]], ["QMKit/cat", undefined, "did not start", []]]);
  assert.deepEqual([results[0].how, results[0].pictures, results[0].pixels], ["js", 3, [800, 500]]);
  const [dialog] = page.body.find("dialog");
  assert.match(dialog.find("h2")[0].textContent, /^1 of 3 ran at 45/);
  assert.deepEqual(dialog.find("tr").slice(1).map((it) => it.find("td")[0].textContent), ["The cat", "The golf", "The bell"]);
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

test("it stops when it is told to", async () => {
  const page = open({ bell: {}, golf: {} });
  page.button.click();
  page.body.find("button")[0].click();
  await new Promise((go) => setTimeout(go, 150));
  assert.deepEqual([page.world.labSpeed.done, page.body.kids.length, page.world.labSpeed.results.length], [false, 0, 0]);
});

test("only a front page has the button, with words of its own kit to wait by", () => {
  assert.doesNotMatch(foot({ kit: "SRKit" }), /class="speed"/);
  const [, words] = /data-kit="SRKit" data-lines="([^"]*)"/.exec(foot({ kit: "SRKit", keep: true }));
  assert.deepEqual(JSON.parse(words.replaceAll("&#34;", '"')), lines("SRKit"));
  assert.ok(lines("SRKit").includes("Synchronising the clocks") && !lines("QMKit").includes("Synchronising the clocks") && lines("Another").length > 5);
});
