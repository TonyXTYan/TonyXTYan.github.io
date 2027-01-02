// The labs without a network: worker.js on a made-up site, with the parts of a browser that it needs.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { fresh } from "./fresh.mjs";
import { held, kept } from "./kept.mjs";
import { lasting } from "./lasting.mjs";
import { foot, offline, worker } from "./parts.mjs";

const AT = "https://kits.example/QMKit/";
const TYPES = { js: "text/javascript", css: "text/css", webp: "image/webp", wasm: "application/wasm", html: "text/html; charset=utf-8" };
/** A site with two labs in its version `v`, as a kit's builder writes it. */
const site = (v, more = {}) => ({
  "": `<link rel="stylesheet" href="grid.css?v=${v}"><a href="lab/a/"><img src="a.webp"></a><a href="lab/b/">b</a><video src="a.mp4" poster="a.webp"></video>`,
  "lab/a/": `<link rel="stylesheet" href="../../lab.css?v=${v}"><link rel="canonical" href="../../no.js"><link rel="modulepreload" href="../../named.js?v=${v}"><meta name="offline" content="../../a.wasm?v=${v}"><script type="module">import { a } from "../../a.js?v=${v}";</script>${offline("../../")}<a href="../b/">b</a>`,
  "lab/b/": `<link rel="stylesheet" href="../../lab.css?v=${v}"><script type="module" src="../../b.js?v=${v}"></script>`,
  "embed/a/": `<script src="../../a.js?v=${v}"></script>`,
  [`grid.css?v=${v}`]: `/* grid ${v} */`, [`lab.css?v=${v}`]: `body { background: url("dots.webp") } /* ${v} */`,
  [`a.js?v=${v}`]: `import "./kit.js?v=${v}"; import("./film.js?v=${v}"); new Worker(new URL("./worker.js?v=${v}", import.meta.url)); // a ${v}`,
  [`b.js?v=${v}`]: `import "./kit.js?v=${v}"; // b ${v}`, [`kit.js?v=${v}`]: `// kit ${v}`, [`film.js?v=${v}`]: `// film ${v}`, [`worker.js?v=${v}`]: `import "./kit.js?v=${v}";`,
  [`named.js?v=${v}`]: `// named ${v}`, [`a.wasm?v=${v}`]: "a program",
  "a.webp": "a picture", "dots.webp": "dots", "a.mp4": "a film", ...more,
});
/** A request as a cache gives it back. A cache takes such a one or an address, and reads anything else as text: an object with a url is "[object Object]" to it. */
class Asked { constructor(url) { this.url = url; } }
const address = (it) => (it instanceof Asked ? it.url : String(it));
const bare = (url) => url.replace(/\?.*$/, "");
const [ONE, TWO] = ["1111111111", "2222222222"];

/** A browser's worker for that site: `files` is what the network has, `up` whether there is one. */
function browser(files, { navigator = {}, room } = {}) {
  const stores = new Map([["somebody else's", new Map([["x", "y"]])]]);
  const heard = {}, tabs = [], net = { files, up: true, slow: 0, asked: [], had: new Set() };
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const its = stores.get(name);
    return {
      match: async (it) => its.get(address(it))?.clone(), put: async (it, answer) => void its.set(address(it), answer),
      keys: async (it) => [...its.keys()].filter((url) => !it || bare(url) === bare(address(it))).map((url) => new Asked(url)), delete: async (it) => its.delete(address(it)),
    };
  };
  const fetch = async (request, { cache } = {}) => {
    const url = request.url ?? request;
    if (cache === "only-if-cached") { if (net.had.has(url.replace(AT, ""))) return net.ranged?.(net.files[bare(url.replace(AT, ""))]) ?? new Response(net.files[bare(url.replace(AT, ""))]); throw new TypeError("not in the browser's store"); }
    net.asked.push(url.replace(AT, ""));
    net.ranges?.push(request.headers?.get("range") ?? null);
    if (net.slow) await new Promise((go) => setTimeout(go, net.slow));
    if (!net.up || net.down === bare(url.replace(AT, ""))) throw new TypeError("no network");
    if (net.broken && bare(url.replace(AT, "")) === "files.json") return net.broken.clone();
    const file = url.replace(AT, "").replace(/(\/|^)\?(?!v=).*$/, "$1");
    const text = net.files[file] ?? net.files[file.replace(/\?.*$/, "")];
    if (text === undefined) return new Response("not here", { status: 404 });
    if (net.ranged && file.includes(".mp4")) return net.ranged(text);
    return new Response(text, { headers: { "content-type": TYPES[/\.(\w+)(\?|$)/.exec(file)?.[1] ?? "html"] ?? "", "content-length": String(Buffer.byteLength(text)) } });
  };
  const self = { navigator, registration: { scope: AT }, clients: { claim: async () => void (net.claimed = true), matchAll: async () => tabs }, skipWaiting: async () => void (net.pushed = true), addEventListener: (type, f) => (heard[type] = f) };
  const rest = []; // what the worker goes on with once the page has its answer
  vm.runInNewContext(worker().replace("PATIENCE = 4000", "PATIENCE = 30").replace("ROOM = 64e6", `ROOM = ${room ?? 64e6}`), { self, caches: { open: (name) => (net.refuses ? Promise.reject(new DOMException("no storage", "SecurityError")) : open(name)) }, fetch, crypto, URL, Response, TextEncoder, TextDecoder, Promise, Set, Map, setTimeout, clearTimeout });
  const send = async (data, source) => {
    const all = [], waits = [];
    heard.message({ data, source, ports: [{ postMessage: (it) => all.push(JSON.parse(JSON.stringify(it))) }], waitUntil: (it) => waits.push(it) });
    await Promise.all(waits);
    return all;
  };
  /** What a page gets for an address, or null where the worker leaves it to the browser. */
  const ask = async (file, { mode = "no-cors", headers = {}, method = "GET" } = {}) => {
    let answer = null;
    heard.fetch({ request: { url: /^https:/.test(file) ? file : AT + file, mode, method, headers: new Headers(headers) }, respondWith: (it) => (answer = it), waitUntil: (it) => rest.push(it) });
    return answer && (await answer);
  };
  const get = async (...what) => (await ask(...what))?.text() ?? null;
  const settled = async () => { while (rest.length) await rest.shift(); };
  const holds = () => [...(stores.get("physics-kits-files /QMKit/")?.keys() ?? [])].map((it) => it.replace(AT, ""));
  const has = () => [...(stores.get("physics-kits-offline /QMKit/")?.keys() ?? [])].map((it) => it.replace(AT, "")).sort();
  /** What a browser tells a worker that it has just fetched, `install` and then `activate`, until the worker is done with it. */
  const tell = async (type) => { const waits = []; heard[type]?.({ waitUntil: (it) => waits.push(it) }); await Promise.all(waits); };
  return { net, stores, tabs, send, ask, get, has, holds, settled, tell };
}

test("a lab that was opened works without a network, with all that its scripts ask for later", async () => {
  const it = browser(site(ONE));
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/?speed=2#x`] })).at(-1), { pages: [`${AT}lab/a/`] });
  assert.deepEqual(it.has(), [`a.js?v=${ONE}`, `a.wasm?v=${ONE}`, "dots.webp", `film.js?v=${ONE}`, `kit.js?v=${ONE}`, `lab.css?v=${ONE}`, "lab/a/", `named.js?v=${ONE}`, `worker.js?v=${ONE}`]);
  it.net.up = false;
  assert.match(await it.get("lab/a/?speed=3", { mode: "navigate" }), /import \{ a \}/);
  assert.match(await it.get(`film.js?v=${ONE}`), /film/);
  assert.equal(await it.get("dots.webp"), "dots");
  await assert.rejects(it.get("lab/b/", { mode: "navigate" }), /no network/, "and one that was not is not there");
  assert.deepEqual([...it.stores.get("somebody else's")], [["x", "y"]]);
});

test("the page that explains a lab is kept with it, and a lab is kept too where that one fails", async () => {
  const lab = (v) => `<a class="read" href="explained/">Explained</a>${site(v)["lab/b/"]}`, page = `<h1>b</h1><a class="read" href="../../../docs/">Documentation</a><link rel="stylesheet" href="../../../lab.css?v=${ONE}">`;
  const it = browser(site(ONE, { "lab/b/": lab(ONE), "lab/b/explained/": page }));
  assert.deepEqual((await it.send({ keep: [`${AT}lab/b/`] })).at(-1).pages.sort(), [`${AT}lab/b/`, `${AT}lab/b/explained/`]);
  it.net.up = false;
  assert.match(await it.get("lab/b/explained/", { mode: "navigate" }), /<h1>b/);
  const poor = browser(site(ONE, { "lab/b/": lab(ONE) }));
  const told = await poor.send({ keep: [`${AT}lab/b/`] });
  assert.deepEqual([told.at(-1).pages, told.at(-2).failed], [[`${AT}lab/b/`], 0]);
});
test("with a network a page comes from there, unless it is down or slow, and marked files from what is kept", async () => {
  const it = browser(site(ONE));
  await it.send({ keep: [`${AT}lab/a/`] });
  it.net.files = site(TWO);
  assert.match(await it.get("lab/a/", { mode: "navigate" }), new RegExp(TWO));
  it.net.asked = [];
  assert.match(await it.get(`a.js?v=${ONE}`), /a 1111/);
  assert.deepEqual(it.net.asked, []);
  it.net.slow = 200;
  assert.match(await it.get("lab/a/", { mode: "navigate" }), new RegExp(ONE), "after a while the kept one is shown");
});

test("another version takes over whole or not at all, for every lab that is kept", async () => {
  const it = browser(site(ONE));
  await it.send({ keep: [`${AT}lab/a/`, `${AT}lab/b/`] });
  const was = it.has();
  assert.equal(await it.get(`a.wasm?v=${ONE}`), "a program");
  // A site that is only half there yet: the page is new and one of its scripts is missing.
  const half = site(TWO);
  delete half[`film.js?v=${TWO}`];
  it.net.files = half;
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }]);
  assert.deepEqual(it.has(), was);
  it.net.files = site(TWO);
  await it.send({ keep: [`${AT}lab/a/`] });
  assert.deepEqual(it.has(), was.map((name) => name.replace(ONE, TWO)), "the other lab came along, and nothing old is left");
  it.net.up = false;
  assert.match(await it.get("lab/b/", { mode: "navigate" }), new RegExp(TWO));
  assert.match(await it.get(`b.js?v=${TWO}`), /b 2222/);
});

test("a lab that can't be brought to the new version goes on in the old one", async () => {
  const it = browser(site(ONE));
  await it.send({ keep: [`${AT}lab/a/`, `${AT}lab/b/`] });
  it.net.files = site(TWO);
  delete it.net.files[`b.js?v=${TWO}`];
  await it.send({ keep: [`${AT}lab/a/`] });
  it.net.up = false;
  assert.match(await it.get("lab/b/", { mode: "navigate" }), new RegExp(ONE));
  assert.match(await it.get(`b.js?v=${ONE}`), /b 1111/);
  assert.match(await it.get(`kit.js?v=${ONE}`), /kit 1111/);
  assert.equal(it.has().includes(`film.js?v=${ONE}`), true, "files of a version go together");
});

test("a page that has not changed is not fetched again, and the list of labs keeps its pictures but no films", async () => {
  const it = browser(site(ONE));
  assert.deepEqual((await it.send({ keep: ["", "lab/a/", "lab/b/"].map((name) => AT + name) })).map(({ kept }) => kept).filter(Boolean), [1, 2, 3]);
  assert.ok(it.has().includes("a.webp") && !it.has().includes("a.mp4"));
  it.net.asked = [];
  await it.send({ keep: [`${AT}lab/a/`] });
  assert.deepEqual(it.net.asked, ["lab/a/"]);
  assert.deepEqual((await it.send({ list: true })).at(-1).pages.length, 3);
});

test("frames, other sites, ranges and what is sent are left to the browser", async () => {
  const it = browser(site(ONE));
  assert.deepEqual((await it.send({ keep: [`${AT}embed/a/`, "https://kits.example/SRKit/", `${AT}a.webp`] })).at(-1), { pages: [] });
  assert.equal(await it.get("embed/a/", { mode: "navigate" }), null);
  assert.equal(await it.get("https://example.org/x.js"), null);
  assert.equal(await it.get("a.mp4", { headers: { range: "bytes=0-" } }), null);
  assert.equal(await it.get("lab/a/", { method: "POST" }), null);
});

test("a page asks for the worker at the top of its site, and only a front page has the button", () => {
  assert.match(offline("../../"), /^<script data-up="\.\.\/\.\.\/">/);
  assert.doesNotMatch(offline(), /<\/script>[\s\S]*<\/script>/);
  assert.match(foot({ kit: "QMKit", keep: true }), /<button class="keep" type="button" hidden>/);
  assert.doesNotMatch(foot({ kit: "QMKit" }), /keep/);
  assert.match(readFileSync(new URL("worker.js", import.meta.url), "utf8"), /addEventListener\("fetch"/);
});

test("a new worker leaves the pages that are open to the one from before, as a page that loads while they change places can stay blank", async () => {
  const it = browser(site(ONE));
  await it.tell("install");
  assert.equal(it.net.pushed, undefined, "it does not ask for its turn: no skipWaiting()");
  await it.send({ take: 1 }); // nor when a page of a trial version says so
  assert.equal(it.net.pushed, undefined);
  await it.tell("activate");
  assert.equal(it.net.claimed, true, "the first worker of a site takes the pages that are open");
});

/** What a browser tells a page of the files it asked for: `first` at once, and each later one by `come`. One that came through the worker has the time at which that began. */
function observed(first, heard = {}) {
  const list = (names, workerStart) => ({ getEntries: () => names.map((name) => ({ name, workerStart })) });
  return Object.assign(heard, { come: () => {}, PerformanceObserver: class {
    constructor(hear) { this.hear = hear; }
    observe({ type, buffered }) {
      assert.deepEqual([type, buffered], ["resource", true]);
      heard.come = (name, workerStart = 0) => this.hear(list([name], workerStart));
      this.hear(list(first, 0));
    }
  } });
}

/** Runs offline.js on a page: `cards` are the labs of its list, and `pages` what the worker says is kept. */
async function open({ cards = [], pages = [], online = true, saveData = false, protocol = "https:", bound = false }) {
  const sent = [], seen = [], heard = {}, told = { textContent: "" }, button = { hidden: true, disabled: false, addEventListener: (_, f) => (button.press = f) };
  const list = cards.map((name) => ({ away: false, querySelector: (it) => (it === "a" ? { href: `${AT}lab/${name}/?speed=1` } : name === "far" ? {} : null), classList: { toggle: (_, on) => void (list.find((it) => it.name === name).away = on) }, name }));
  let kept = pages.map((name) => `${AT}${name}`);
  const its = { active: null }, at = { by: "the first" }; // the registration, and which worker it has at work
  const worker = (name) => ({ postMessage: (message, [port] = []) => {
    if (name !== at.by) return; // one that has gone hears nothing and says nothing
    if (message.seen) return void seen.push(...message.seen);
    sent.push(message);
    if (message.keep) { kept = [...new Set([...kept, ...message.keep])]; message.keep.forEach((_, i) => port.hear({ kept: i + 1, of: message.keep.length, failed: 0 })); }
    port.hear({ pages: kept });
  } });
  const change = (name) => { at.by = name; its.active = worker(name); };
  change("the first");
  class MessageChannel { constructor() { this.port1 = {}; this.port2 = { hear: (data) => this.port1.onmessage({ data }) }; } }
  const asked = [];
  const navigator = { onLine: online, connection: { saveData }, serviceWorker: { register: async (url) => void asked.push(String(url)), ready: Promise.resolve(its) } };
  const document = {
    currentScript: { dataset: { up: cards.length ? "" : "../../" } }, readyState: "complete",
    documentElement: { innerHTML: `<script src="a.js?v=${ONE}">` },
    querySelector: (it) => it.startsWith("meta") ? (bound ? {} : null) : (cards.length ? { ".kits .keep": button, ".kits .kept": told }[it] : null) ?? null, querySelectorAll: () => list,
  };
  const files = observed([`a.js?v=${ONE}`, "a.webp?c=0123456789", "a.png"].map((name) => AT + name));
  vm.runInNewContext(readFileSync(new URL("offline.js", import.meta.url), "utf8"), {
    PerformanceObserver: files.PerformanceObserver,
    document, navigator, MessageChannel, URL, isSecureContext: true, location: { protocol, href: `${AT}${cards.length ? "?show=list" : "lab/a/?speed=2"}` },
    setTimeout: (f) => f(), addEventListener: (type, f) => (heard[type] = f),
  });
  await new Promise((go) => setTimeout(go, 5));
  return { get sent() { return JSON.parse(JSON.stringify(sent)); }, come: (...what) => files.come(...what), asked, seen, told, button, list, heard, navigator, change };
}

test("a lab's page keeps itself, and the list of labs only once a lab is kept", async () => {
  const lab = await open({});
  assert.deepEqual([lab.asked, lab.sent], [[`${AT}sw.js`], [{ keep: [`${AT}lab/a/`], marks: [ONE] }]]);
  const first = await open({ cards: ["a", "b"] });
  assert.deepEqual(first.sent, [{ list: true }]);
  assert.match(first.told.textContent, /A lab that you open is kept/);
  assert.equal(first.button.hidden, false);
  assert.deepEqual((await open({ cards: ["a", "b"], pages: ["lab/a/"] })).sent, [{ list: true }, { keep: [AT], marks: [ONE] }]);
  assert.deepEqual((await open({ saveData: true })).sent, [{ list: true }]);
  assert.deepEqual((await open({ protocol: "file:" })).asked, []);
});

test("the button keeps all labs, and says how far it is", async () => {
  const it = await open({ cards: ["a", "b"] });
  it.button.press();
  assert.equal(it.told.textContent, "All labs are kept on this device and work without a network.");
  assert.deepEqual([it.button.hidden, it.button.disabled], [true, false]);
});

test("a page that is open while the worker changes goes on with the new one, and its button still works", async () => {
  const it = await open({ cards: ["a", "b"] });
  it.change("the second");
  it.button.press();
  assert.equal(it.told.textContent, "All labs are kept on this device and work without a network.");
  assert.equal(it.button.disabled, false);
  it.come(`${AT}late.webp?c=0123456789`);
  assert.equal(it.seen.at(-1), `${AT}late.webp?c=0123456789`);
});

test("without a network the list says which labs work", async () => {
  const it = await open({ cards: ["a", "b"], pages: ["lab/a/"], online: false });
  assert.deepEqual([it.sent, it.list.map(({ away }) => away)], [[{ list: true }], [false, true]]);
  assert.equal(it.told.textContent, "There is no network. 1 of these labs works without it.");
  assert.equal((await open({ cards: ["a", "b"], pages: ["lab/a/"] })).told.textContent, "1 of 2 labs works without a network. A lab that you open is kept.");
  it.navigator.onLine = true;
  it.heard.online();
  assert.deepEqual(it.list.map(({ away }) => away), [false, false]);
});

test("a lab that needs the network, as its card says, is not asked for and not counted, and fades with the others", async () => {
  const it = await open({ cards: ["a", "far"] });
  it.button.press();
  assert.deepEqual(it.sent.at(-1), { keep: [`${AT}lab/a/`, AT], marks: [ONE] });
  assert.equal(it.told.textContent, "All labs but 1 are kept on this device and work without a network.");
  assert.deepEqual((await open({ bound: true })).sent, [], "opened by itself it is not kept either");
  const away = await open({ cards: ["a", "far"], pages: ["lab/a/", "lab/far/"], online: false }); // kept by an earlier version of the site
  assert.deepEqual(away.list.map((card) => card.away), [false, true]);
});

test("kept.mjs tells a kit what its worker keeps of a built site, and what a page names that is not there", async () => {
  const site = mkdtempSync(join(tmpdir(), "kept-"));
  try {
    mkdirSync(join(site, "lab/a"), { recursive: true });
    const put = (file, text) => writeFileSync(join(site, file), text);
    put("sw.js", worker());
    put("index.html", "<p>all labs</p>");
    put("lab/a/index.html", '<script type="module" src="../a.js"></script>');
    put("lab/a.js", 'import "./b.js";');
    put("lab/b.js", "export {};");
    const its = kept(site);
    assert.deepEqual(await its.keep(["lab/a/?x=1", ""]), { kept: 2, of: 2, failed: 0 });
    assert.deepEqual([[...its.names()].sort(), await its.lost()], [["", "lab/a.js", "lab/a/", "lab/b.js"], []]);
    put("lab/a.js", 'import "./b.js"; import "./gone.js";');
    assert.deepEqual(await kept(site).keep(["lab/a/"]), { kept: 0, of: 1, failed: 1 });
  } finally { rmSync(site, { recursive: true, force: true }); }
});

test("a tab that is still open in the old version finds the rest of its files, until it is closed", async () => {
  const it = browser(site(ONE));
  const [a, b, elsewhere] = [{ id: 1, url: `${AT}lab/a/` }, { id: 2, url: `${AT}lab/b/` }, { id: 3, url: "https://kits.example/SRKit/" }];
  it.tabs.push(a, elsewhere);
  await it.send({ keep: [a.url], marks: [ONE] }, a);
  it.net.files = site(TWO);
  it.tabs.push(b);
  await it.send({ keep: [b.url], marks: [TWO] }, b);
  it.net.up = false;
  assert.match(await it.get(`film.js?v=${ONE}`), /film 1111/, "for the old tab");
  assert.match(await it.get(`film.js?v=${TWO}`), /film 2222/, "and for the new one");
  it.net.up = true;
  it.tabs.splice(1, 2);
  await it.send({ keep: [a.url], marks: [ONE] }, a);
  assert.ok(it.has().includes(`film.js?v=${ONE}`), "the old tab is the one that asks");
  await it.send({ keep: [a.url], marks: [TWO] }, a);
  assert.deepEqual(it.has().filter((name) => name.includes(ONE)), []);
});

test("a marked file is never answered with one that has no mark", async () => {
  const it = browser(site(ONE, { "lab/c/": '<script src="../../c.js"></script>', "c.js": "// of some version" }));
  await it.send({ keep: [`${AT}lab/c/`] });
  it.net.up = false;
  assert.match(await it.get("c.js"), /some version/);
  await assert.rejects(it.get(`c.js?v=${TWO}`), /no network/);
});

test("a page is not kept without a file that it says it needs, nor one that says it needs the network", async () => {
  const files = site(ONE);
  delete files[`a.wasm?v=${ONE}`];
  const it = browser(files);
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }]);
  it.net.files = site(ONE);
  await it.send({ keep: [`${AT}lab/a/`] });
  it.net.files["lab/a/"] = '<meta name="offline" content="none">';
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).at(-1), { pages: [] });
});

test("a kept lab that needs the network in the new version goes, and the files of the old one with it", async () => {
  const it = browser(site(ONE));
  await it.send({ keep: [`${AT}lab/a/`, `${AT}lab/b/`] });
  it.net.files = site(TWO, { "lab/a/": '<meta name="offline" content="none">' });
  const { pages } = (await it.send({ keep: [`${AT}lab/b/`] })).at(-1);
  assert.deepEqual(pages, [`${AT}lab/b/`]);
  assert.deepEqual(it.has().filter((name) => name.includes(ONE)), []);
});

test("the version of a page that did come is the one that the others follow, whatever failed after it", async () => {
  const it = browser(site(ONE, { "lab/c/": `<script src="../../kit.js?v=${ONE}"></script>` }));
  await it.send({ keep: ["a", "b", "c"].map((name) => `${AT}lab/${name}/`) });
  it.net.files = site(TWO, { "lab/c/": `<script src="../../kit.js?v=${TWO}"></script>` });
  delete it.net.files[`b.js?v=${TWO}`];
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`, `${AT}lab/b/`] })).at(-2), { kept: 1, of: 2, failed: 1 });
  it.net.up = false;
  assert.match(await it.get("lab/c/", { mode: "navigate" }), new RegExp(TWO));
  assert.match(await it.get("lab/b/", { mode: "navigate" }), new RegExp(ONE));
});

// Files as they come. Their sites are written by fresh() and lasting() in a folder, as a kit's are.
const LAB = { "index.html": '<link rel="stylesheet" href="pages.css"><img src="thumbs/a.webp"><video src="thumbs/a.mp4" poster="thumbs/a.webp"></video><a href="thumbs/a.mp4">the film</a>',
  "lab/a/index.html": '<link rel="stylesheet" href="../../pages.css"><img src="../../thumbs/a.webp"><script type="module" src="../../js/a.js"></script>',
  "pages.css": '@font-face { src: url("fonts/one.woff2") } body { color: red }', "js/a.js": 'import "./kit.js"; import "./b.js"; // a', "js/b.js": "// b", "js/kit.js": "// kit",
  "thumbs/a.webp": "a picture", "thumbs/a.mp4": "0123456789 a film", "fonts/one.woff2": "a font" };
function built(files, options) {
  const out = mkdtempSync(join(tmpdir(), "lasting-"));
  try {
    for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), text); }
    fresh(out);
    const told = lasting(out, options);
    return { told, files: Object.fromEntries(readdirSync(out, { recursive: true }).filter((it) => statSync(join(out, it)).isFile()).map((it) => [it.replace(/(^|\/)index\.html$/, "$1"), readFileSync(join(out, it), "utf8")])) };
  } finally { rmSync(out, { recursive: true, force: true }); }
}
const named = (text, name) => new RegExp(`${name}\\?[cv]=[0-9a-f]{10}`).exec(text)[0];
/** A visit as a browser makes it: the page, its files, and what those name. */
async function visit(it, page) {
  const html = await it.get(page, { mode: "navigate" }), got = {};
  const go = async (from, text) => {
    for (const [, address] of text.matchAll(/(?:src|poster|href|import|url\()[=\s]*"([^"]+\?[cv]=[0-9a-f]{10})"/g)) {
      const url = new URL(address, AT + from).href.replace(AT, "");
      if (got[url]) continue;
      const answer = await it.ask(url, { headers: url.includes(".mp4") ? { range: "bytes=0-" } : {} });
      got[url] = await answer.text();
      if (/\.(css|js)\?/.test(url)) await go(url.replace(/\?.*/, ""), got[url]);
    }
  };
  await go(page, html);
  await it.settled();
  return got;
}

test("a picture, a film and a font have an address of their own content, in pages and in styles, and a style goes with its font", () => {
  const one = built(LAB), again = built(LAB), two = built({ ...LAB, "fonts/one.woff2": "another font" });
  assert.deepEqual(one, again);
  assert.deepEqual(one.told, { marked: 3, large: [] });
  assert.match(one.files[""], /<img src="thumbs\/a\.webp\?c=[0-9a-f]{10}"><video src="thumbs\/a\.mp4\?c=[0-9a-f]{10}" poster="thumbs\/a\.webp\?c=[0-9a-f]{10}"><\/video><a href="thumbs\/a\.mp4">/);
  assert.equal(named(one.files[""], "a.webp"), named(one.files["lab/a/"], "a.webp"));
  assert.match(one.files["pages.css"], /url\("fonts\/one\.woff2\?c=[0-9a-f]{10}"\)/);
  assert.notEqual(named(one.files[""], "pages.css"), named(two.files[""], "pages.css"), "the style holds another address, so it has another version");
  const { marks, files } = JSON.parse(one.files["files.json"]);
  assert.deepEqual(marks, [/v=(.{10})/.exec(one.files[""])[1]]);
  assert.deepEqual(Object.keys(files).sort(), ["js/a.js", "js/b.js", "js/kit.js", "pages.css"]);
  assert.match(files["js/a.js"], new RegExp(`^[0-9a-f]{16} ${marks[0]}$`));
  assert.match(files["js/b.js"], /^[0-9a-f]{16}$/);
});

test("other sites, queries, scripts and large films keep the addresses that they have", () => {
  const text = '<img src="https://kits.example/a.webp"><img src="thumbs/a.webp?size=2"><img src="gone.webp"><link rel="canonical" href="thumbs/a.webp"><script>const a = \'<img src="thumbs/a.webp">\';</script><video src="thumbs/long.mp4"></video>';
  const { told, files } = built({ "index.html": text, "thumbs/a.webp": "a", "thumbs/long.mp4": "x".repeat(6e6 + 1) });
  assert.equal(files[""], text);
  assert.deepEqual(told, { marked: 0, large: ["thumbs/long.mp4"] });
  assert.ok(!("files.json" in files), "a site without versions has no list");
});

test("what was fetched once is not fetched again, and after a build only what has changed is", async () => {
  const it = browser(built(LAB).files);
  const first = await visit(it, ""), lab = await visit(it, "lab/a/");
  assert.equal(Object.keys(first).length, 4);
  assert.equal(Object.keys(lab).length, 6);
  it.net.asked = [];
  assert.deepEqual([await visit(it, ""), await visit(it, "lab/a/")], [first, lab]);
  assert.deepEqual(it.net.asked, ["", "lab/a/"], "a page always comes from the network");

  it.net.files = built({ ...LAB, "js/b.js": "// b, in another version", "thumbs/a.webp": "another picture" }).files;
  it.net.asked = [];
  const then = await visit(it, "lab/a/");
  assert.deepEqual(it.net.asked.map((url) => url.replace(/=.*/, "")).sort(), ["files.json?v", "js/b.js?v", "lab/a/", "thumbs/a.webp?c"]);
  for (const [url, text] of Object.entries(then)) assert.equal(text, it.net.files[url.replace(/\?.*/, "")], `${url} is as the network has it`);
  assert.equal(new Set(it.holds().map((url) => url.replace(/\?.*/, ""))).size, it.holds().length, "one version of each");
});

test("keeping a lab takes what is already held, and nothing is there twice", async () => {
  const it = browser(built(LAB).files);
  await visit(it, "lab/a/");
  it.net.asked = [];
  await it.send({ keep: [`${AT}lab/a/`] });
  assert.deepEqual(it.net.asked, ["lab/a/"]);
  assert.equal(it.has().length, 7);
  assert.deepEqual(it.holds(), []);
  // The next version takes over whole, and the picture from before goes with the scripts from before.
  it.net.files = built({ ...LAB, "js/b.js": "// b 2", "thumbs/a.webp": "another picture" }).files;
  it.net.asked = [];
  await it.send({ keep: [`${AT}lab/a/`] });
  assert.deepEqual(it.net.asked.map((url) => url.replace(/=.*/, "")).sort(), ["files.json?v", "js/b.js?v", "lab/a/", "thumbs/a.webp?c"]);
  assert.equal(it.has().length, 7);
  it.net.up = false;
  for (const [url, text] of Object.entries(await visit(it, "lab/a/"))) assert.equal(text, it.net.files[url.replace(/\?.*/, "")]);
});

test("a lab is not kept with a script of another version, whichever half of an update has come, and the one that is kept stays whole", async () => {
  const old = built(LAB).files, now = built({ ...LAB, "js/b.js": "// b 2" }).files;
  const halves = { "the scripts and the list are old": { ...old, "lab/a/": now["lab/a/"] }, "the page is old": { ...now, "lab/a/": old["lab/a/"] }, "one script is old": { ...now, "js/b.js": old["js/b.js"] } };
  for (const [half, files] of Object.entries(halves)) {
    const fresh = browser(files);
    assert.deepEqual((await fresh.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }], half);
    assert.deepEqual(fresh.has(), [], half);
    if (half === "the page is old") continue; // it is the one that is kept
    const it = browser(old);
    await it.send({ keep: [`${AT}lab/a/`] });
    const was = it.has();
    it.net.files = files;
    await it.send({ keep: [`${AT}lab/a/`] });
    assert.deepEqual(it.has(), was, half);
    it.net.up = false;
    for (const [url, text] of Object.entries(await visit(it, "lab/a/"))) assert.equal(text, old[url.replace(/\?.*/, "")], half);
  }
});

test("a script that names something with a version of its own is the right one too", async () => {
  const WASM = "abcdef0123", its = { ...LAB, "js/b.js": `import "./kit.js"; fetch("engine.wasm?v=${WASM}"); // b`, "js/engine.wasm": "an engine" };
  const old = built(its).files, now = built({ ...its, "js/kit.js": "// kit 2" }).files, other = built({ ...its, "js/b.js": its["js/b.js"].replace(WASM, "0123456789") }).files;
  const inner = (name) => JSON.parse(old["files.json"]).files[name].split(" ").slice(1);
  assert.deepEqual([inner("js/a.js").length, inner("js/b.js").length], [1, 2]);
  const it = browser(old);
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
  it.net.files = now;
  it.net.asked = [];
  await visit(it, "lab/a/");
  assert.deepEqual(it.net.asked.filter((url) => url.includes("b.js")), [], "made from the one that is there");
  const wrong = browser({ ...now, "js/b.js": other["js/b.js"] });
  assert.deepEqual((await wrong.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }]);
});

test("a script in which two versions have changed places is not the right one, kept or made from an earlier one", async () => {
  const WASM = "abcdef0123", code = `import "./kit.js"; fetch("engine.wasm?v=${WASM}"); // b`, its = { ...LAB, "js/b.js": code, "js/engine.wasm": "an engine" };
  const old = built(its).files, now = built({ ...its, "js/kit.js": "// kit 2" }).files;
  const swapped = (files) => { const [a, b] = files["js/b.js"].match(/\?v=[0-9a-f]{10}/g); assert.notEqual(a, b); return { ...files, "js/b.js": files["js/b.js"].replace(a, "#").replace(b, a).replace("#", b) }; };
  const it = browser(swapped(old));
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }]);
  it.net.files = old;
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
  it.net.files = swapped(now); // the sum of this one goes by what was built, not by what came
  const b = (await visit(it, "lab/a/")), name = Object.keys(b).find((url) => url.includes("js/b.js"));
  assert.equal(b[name], now["js/b.js"], "made from the one that is there");
});

test("a script with a bare ?v= or a short one in it goes by all that it holds, and one that has them where the versions were is not the right one", async () => {
  const WASM = "abcdef0123", code = `import "./kit.js"; fetch("engine.wasm?v=${WASM}"); // b`, its = { ...LAB, "js/b.js": code, "js/engine.wasm": "an engine" };
  const keeps = async (files) => (await browser(files).send({ keep: [`${AT}lab/a/`] }))[0].kept;
  const inner = (files) => JSON.parse(files["files.json"]).files["js/b.js"].split(" ").length - 1;
  const old = built(its).files, bare = (files) => ({ ...files, "js/b.js": files["js/b.js"].replace(/\?v=[0-9a-f]{10}/, "?v=") });
  assert.deepEqual([inner(old), await keeps(old), await keeps(bare(old))], [2, 1, 0]);
  assert.equal(await keeps({ ...old, "js/b.js": old["js/b.js"].replace(/(wasm\?v=)[0-9a-f]{10}/, "$11") }), 0, "the place that the sum leaves for the second one");
  for (const literal of ["old.wasm?v=1", "old.wasm?v="]) {
    const odd = built({ ...its, "js/b.js": `${code} fetch("${literal}")` }).files;
    assert.deepEqual([inner(odd), await keeps(odd), await keeps(bare(odd))], [0, 1, 0], literal);
    const next = browser(odd), now = built({ ...its, "js/b.js": `${code} fetch("${literal}")`, "js/kit.js": "// kit 2" }).files;
    await next.send({ keep: [`${AT}lab/a/`] });
    next.net.files = now;
    next.net.asked = [];
    await visit(next, "lab/a/");
    assert.deepEqual(next.net.asked.filter((url) => url.includes("b.js")), [], "still made from the one that is there");
  }
});

test("a table that a page says it needs, by its version, is in the list and kept with the page", async () => {
  const page = '<meta name="offline" content="../../data.json?v=1111111111 ../../sky.dat?v=1111111111"><script src="../../js/kit.js"></script>';
  const { files } = built({ "lab/a/index.html": page, "js/kit.js": "// kit", "data.json": "[1]", "sky.dat": "stars" });
  assert.deepEqual(Object.keys(JSON.parse(files["files.json"]).files).sort(), ["data.json", "js/kit.js", "sky.dat"]);
  const it = browser(files);
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
  assert.ok(it.has().some((name) => name.startsWith("data.json?v=")));
  const wrong = browser({ ...files, "data.json": "[2]" });
  assert.deepEqual((await wrong.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }]);
});

test("a file whose name is written with % in an address is found in the list", async () => {
  const { files } = built({ "lab/a/index.html": '<script src="../../js/my%20script.js"></script><meta name="offline" content="../../the%20sky.dat?v=1111111111">', "js/my script.js": "// mine", "the sky.dat": "stars" });
  const it = browser(Object.fromEntries(Object.entries(files).map(([name, text]) => [name === "files.json" ? name : encodeURI(name), text])));
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
  assert.equal(it.has().filter((name) => name.includes("%20")).length, 2);
});

test("a script that opens with a byte order mark is the right one too, and is made anew from the one that is there", async () => {
  const its = { ...LAB, "js/a.js": `\uFEFF${LAB["js/a.js"]}` }, it = browser(built(its).files);
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
  it.net.files = built({ ...its, "js/b.js": "// b 2" }).files;
  it.net.asked = [];
  await it.ask(`js/${named(it.net.files["lab/a/"], "a.js")}`);
  assert.deepEqual(it.net.asked.filter((url) => url.includes("a.js")), []);
});

test("another site's version stays as it is, also where this one's change with a font", () => {
  const FAR = "https://cdn.example/lib.js?v=1111111111", files = built({ ...LAB, "lab/a/index.html": `<script src="${FAR}"></script><script src="//cdn.example/b.js?v=2222222222"></script>${LAB["lab/a/index.html"]}`, "js/b.js": `import "${FAR}"; import "./kit.js";` }).files;
  for (const name of ["lab/a/", "js/b.js"]) assert.ok(files[name].includes(`"${FAR}"`), name);
  assert.ok(files["lab/a/"].includes('"//cdn.example/b.js?v=2222222222"'));
  const { marks, files: list } = JSON.parse(files["files.json"]);
  assert.equal(marks.length, 1);
  assert.equal(list["js/b.js"].split(" ")[1], marks[0]);
});

test("a kit's own test hears of a mark that is wrong, a file that is gone and a page without the worker", async () => {
  const out = mkdtempSync(join(tmpdir(), "held-"));
  try {
    for (const [file, text] of Object.entries({ ...LAB, "index.html": `<body>${LAB["index.html"]}</body>`, "lab/a/index.html": `<body>${LAB["lab/a/index.html"]}</body>` })) { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), text); }
    fresh(out);
    lasting(out, { alone: true });
    const { all, wrong } = await held(out);
    assert.deepEqual([all.length, wrong], [3, []]);
    writeFileSync(join(out, "thumbs/a.webp"), "another picture");
    rmSync(join(out, "fonts/one.woff2"));
    writeFileSync(join(out, "index.html"), readFileSync(join(out, "index.html"), "utf8").replace(/<script data-up[\s\S]*?<\/script>/, ""));
    assert.deepEqual((await held(out)).wrong.sort(), ["fonts/one.woff2 in pages.css: is not there", "index.html does not ask for the worker", "thumbs/a.webp in lab/a/index.html: has the mark of something else", "thumbs/a.webp in lab/a/index.html: is fetched again"]);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test("a wrong script that an earlier worker had kept is fetched again", async () => {
  const now = built(LAB).files, it = browser(now), script = named(now["js/a.js"], "b.js");
  const kept = new Map([[`${AT}js/${script}`, new Response("// of another version", { headers: { "content-type": "text/javascript" } })]]);
  it.stores.set("physics-kits-offline /QMKit/", kept);
  assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
  assert.equal(await it.get(`js/${script}`), now["js/b.js"]);
});

test("while the list of sums can't be had nothing new is kept, what is kept stays whole, and only a site that has none is kept as it comes", async () => {
  const old = built(LAB).files, now = built({ ...LAB, "js/b.js": "// b 2" }).files, wrong = { ...now, "js/b.js": old["js/b.js"] };
  const troubles = { "500": { broken: new Response("{}", { status: 500 }) }, "500 with the list": { broken: new Response(now["files.json"], { status: 500 }) }, "no words of a list": { broken: new Response("<html>") },
    "another kind of list": { broken: new Response("null") }, "no network for it": { down: "files.json" } };
  for (const [trouble, how] of Object.entries(troubles)) for (const files of [wrong, now]) {
    const fresh = browser(files);
    Object.assign(fresh.net, how);
    assert.deepEqual((await fresh.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }], trouble);
    assert.deepEqual(fresh.has(), [], trouble);
    const it = browser(old);
    await it.send({ keep: [`${AT}lab/a/`] });
    const was = it.has();
    Object.assign(it.net, { files, ...how });
    await it.send({ keep: [`${AT}lab/a/`] });
    assert.deepEqual(it.has(), was, trouble);
  }
  const list = JSON.parse(now["files.json"]); // a list of this version that says nothing of a script
  delete list.files["js/b.js"];
  for (const files of [wrong, now]) {
    const it = browser({ ...files, "files.json": JSON.stringify(list) });
    assert.deepEqual((await it.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 0, of: 1, failed: 1 }]);
    assert.deepEqual(it.has(), []);
  }
  const { "files.json": _, ...bare } = now, none = browser(bare); // 404
  assert.deepEqual((await none.send({ keep: [`${AT}lab/a/`] })).slice(0, 1), [{ kept: 1, of: 1, failed: 0 }]);
});

test("a file that is not what its mark says is passed on and never held", async () => {
  const old = built(LAB).files, now = built({ ...LAB, "js/b.js": "// b 2", "thumbs/a.webp": "another picture" }).files;
  const it = browser(old);
  const picture = `thumbs/${named(old[""], "a.webp")}`, script = `js/${named(old["js/a.js"], "b.js")}`;
  it.net.files = now; // a page of the old version is open, and the site has moved on: the address is an old one, and what comes is new
  assert.equal(await it.get(picture), "another picture");
  assert.equal(await it.get(script), "// b 2");
  await it.settled();
  assert.deepEqual(it.holds(), []);
  it.net.files = old; // and then somebody takes the change back
  assert.equal(await it.get(picture), "a picture");
  assert.equal(await it.get(script), "// b");
});

test("a film comes in the ranges that a browser asks for, out of one download", async () => {
  const { files } = built(LAB), it = browser(files), film = `thumbs/${named(files[""], "a.mp4")}`, size = LAB["thumbs/a.mp4"].length;
  const range = async (bytes) => { const answer = await it.ask(film, { headers: { range: `bytes=${bytes}` } }); return [answer.status, answer.headers.get("content-range"), await answer.text()]; };
  assert.deepEqual(await Promise.all([range("0-1"), range("0-"), range("-4")]), [[206, `bytes 0-1/${size}`, "01"], [206, `bytes 0-${size - 1}/${size}`, LAB["thumbs/a.mp4"]], [206, `bytes ${size - 4}-${size - 1}/${size}`, "film"]]);
  await it.settled();
  assert.deepEqual(it.net.asked, [film]);
  it.net.up = false;
  assert.deepEqual(await range("2-4"), [206, `bytes 2-4/${size}`, "234"]);
  assert.deepEqual(await range("0-999"), [206, `bytes 0-${size - 1}/${size}`, LAB["thumbs/a.mp4"]]);
  assert.deepEqual((await range("99-")).slice(0, 2), [416, `bytes */${size}`]);
});

test("the oldest files make room, and what is larger than a quarter of it is not held", async () => {
  const pictures = Object.fromEntries(["a", "b", "c", "d", "e", "big"].map((name) => [`${name}.webp`, name.repeat(name === "big" ? 40 : 90)]));
  const { files } = built({ "index.html": Object.keys(pictures).map((name) => `<img src="${name}">`).join(""), ...pictures });
  const it = browser(files, { room: 400 });
  const inTurn = async (it) => { for (const name of Object.keys(pictures)) { await it.get(named(files[""], name)); await it.settled(); } }; // which of several at once is held first is anybody's guess
  await inTurn(it);
  assert.deepEqual(it.holds().map((url) => url.replace(/\?.*/, "")), ["b.webp", "c.webp", "d.webp", "e.webp"]);
  const small = browser(files, { navigator: { storage: { estimate: async () => ({ quota: 2200 }) } } });
  await inTurn(small);
  assert.deepEqual(small.holds().map((url) => url.replace(/\?.*/, "")), ["e.webp", "big.webp"], "a tenth of what the browser gives all sites here");
});

test("a film that the browser's own store has as a range is held if that is all of it, and otherwise the page's own request stands", async () => {
  const { files } = built(LAB), film = `thumbs/${named(files[""], "a.mp4")}`, words = LAB["thumbs/a.mp4"], size = words.length;
  const ranged = (last) => () => new Response(words.slice(0, last + 1), { status: 206, headers: { "content-type": "video/mp4", "content-length": String(last + 1), "content-range": `bytes 0-${last}/${size}` } });
  const ask = async (it, bytes) => { const answer = await it.ask(film, { headers: { range: `bytes=${bytes}` } }); return [answer.status, answer.headers.get("content-range"), await answer.text()]; };
  for (const bytes of ["0-", "0-1", "3-"]) {
    const it = browser(files);
    it.net.ranged = ranged(size - 1);
    const [a, b] = bytes.split("-").map((n) => n && Number(n));
    assert.deepEqual(await ask(it, bytes), [206, `bytes ${a}-${b || size - 1}/${size}`, words.slice(a, b ? b + 1 : undefined)], bytes);
    await it.settled();
    assert.deepEqual(it.holds(), [film], bytes);
  }
  const before = browser(files);
  before.net.ranged = ranged(size - 1);
  before.net.had.add(film);
  await before.send({ seen: [AT + film] });
  assert.deepEqual([before.holds(), before.net.asked], [[film], []], "one that the page had before the worker was there");
  const short = browser(files);
  Object.assign(short.net, { ranged: ranged(2), ranges: [] });
  await ask(short, "0-2");
  await short.settled();
  assert.deepEqual([short.holds(), short.net.ranges], [[], [null, "bytes=0-2"]]);
});

test("where a browser refuses its storage, or has no room, everything comes from the network", async () => {
  const { files } = built(LAB), it = browser(files), first = await visit(browser(files), "");
  it.net.refuses = true;
  assert.deepEqual(await visit(it, ""), first);
  assert.deepEqual(await visit(it, ""), first);
  it.net.ranges = [];
  await it.ask(`thumbs/${named(files[""], "a.mp4")}`, { headers: { range: "bytes=0-1" } });
  assert.deepEqual(it.net.ranges, ["bytes=0-1"], "a film is not fetched whole for two bytes of it");
  const full = browser(files);
  await full.send({ list: true });
  const open = full.stores.set("physics-kits-files /QMKit/", Object.assign(new Map(), { set() { throw new DOMException("full", "QuotaExceededError"); } }));
  assert.ok(open);
  assert.deepEqual(await visit(full, ""), first);
  full.net.asked = [];
  assert.deepEqual(await visit(full, ""), first);
  assert.deepEqual(full.net.asked.filter((url) => url.includes("mp4")).length, 1);
});

test("for someone who saves data nothing is fetched that the page did not ask for", async () => {
  const { files } = built(LAB), it = browser(files, { navigator: { connection: { saveData: true } } }), film = `thumbs/${named(files[""], "a.mp4")}`;
  await it.ask(film, { headers: { range: "bytes=0-1" } });
  await it.get(`thumbs/${named(files[""], "a.webp")}`);
  await it.get(named(files[""], "pages.css"));
  await it.settled();
  assert.equal(it.net.asked.length, 3);
  assert.deepEqual(it.holds().map((url) => url.replace(/\?.*/, "")), ["thumbs/a.webp"]);
  // Nor the list of sums, with scripts of an earlier version there.
  const navigator = {};
  const later = browser(files, { navigator });
  await visit(later, "lab/a/");
  navigator.connection = { saveData: true };
  later.net.files = built({ ...LAB, "js/b.js": "// b 2" }).files;
  later.net.asked = [];
  await visit(later, "lab/a/");
  assert.ok(!later.net.asked.some((url) => url.startsWith("files.json")), later.net.asked.join());
});

test("the files that a page came with before the worker are taken from the browser's own store, and never fetched for that", async () => {
  const { files } = built(LAB), it = browser(files), picture = `thumbs/${named(files[""], "a.webp")}`, style = named(files[""], "pages.css");
  it.net.had.add(picture);
  await it.send({ seen: [AT + picture, AT + style, "https://kits.example/SRKit/a.webp?c=0123456789", `${AT}thumbs/a.webp`] });
  assert.deepEqual([it.holds(), it.net.asked], [[picture], []]);
});

test("every page tells the worker which marked files it came with", async () => {
  const marked = [`${AT}a.js?v=${ONE}`, `${AT}a.webp?c=0123456789`];
  assert.deepEqual((await open({})).seen, marked);
  assert.deepEqual((await open({ cards: ["a"] })).seen, marked);
  const late = await open({});
  late.come(`${AT}long.bin?c=0123456789`);
  late.come(`${AT}b.webp?c=0123456789`, 12); // by way of the worker, which has it already
  late.come(`${AT}b.png`);
  assert.deepEqual(late.seen, [...marked, `${AT}long.bin?c=0123456789`], "one that was still on its way, once it is there");
});

test("a page without offline() gets holds.js where the site has the worker, but for frames, documentation and pages that lead on", async () => {
  const words = "<body>a lab</body>", it = built({ "index.html": words, "lab/a/index.html": words, "embed/a/index.html": words, "docs/index.html": words, "demo/index.html": '<meta http-equiv="refresh" content="0;url=../"><body></body>' }, { alone: true }).files;
  assert.equal(it["sw.js"], worker());
  assert.match(it[""], /a lab<script data-up="">[\s\S]+<\/script>\n<\/body>$/);
  assert.match(it["lab/a/"], /<script data-up="\.\.\/\.\.\/">/);
  for (const other of ["embed/a/", "docs/", "demo/"]) assert.doesNotMatch(it[other], /data-up/);
  const own = `<body><script>navigator.serviceWorker.register("sw.js")</script></body>`, mixed = built({ "sw.js": worker(), "index.html": own, "lab/big/index.html": words }).files;
  assert.equal(mixed[""], own, "one that has the worker already");
  assert.match(mixed["lab/big/"], /data-up="\.\.\/\.\.\/"/);
  assert.equal(built({ "index.html": words }).files[""], words, "no worker, no script that asks for it");

  const files = observed([`${AT}a.webp?c=0123456789`, `${AT}a.png`]);
  const asked = [], sent = [], another = () => { const it = { postMessage: (data) => it === its.active && sent.push(JSON.parse(JSON.stringify(data))) }; return it; }, its = { active: null }, run = (more = {}) => vm.runInNewContext(readFileSync(new URL("holds.js", import.meta.url), "utf8"), {
    URL, isSecureContext: true, location: { protocol: "https:", href: `${AT}lab/a/?speed=2` }, setTimeout: (f) => f(), addEventListener() {},
    document: { currentScript: { dataset: { up: "../../" } }, readyState: "complete" }, PerformanceObserver: files.PerformanceObserver,
    navigator: { serviceWorker: { register: async (url) => void asked.push(String(url)), ready: Promise.resolve(its) } }, ...more,
  });
  its.active = another();
  run();
  await new Promise((go) => setTimeout(go, 5));
  its.active = another(); // a new one, while the page is open, and the first hears nothing any more
  files.come(`${AT}run.bin.gz?c=0123456789`);
  files.come(`${AT}other.bin.gz?c=0123456789`, 12);
  assert.deepEqual([asked, sent], [[`${AT}sw.js`], [{ seen: [`${AT}a.webp?c=0123456789`] }, { seen: [`${AT}run.bin.gz?c=0123456789`] }]]);
  run({ location: { protocol: "file:", href: "file:///a.html" } });
  run({ navigator: {} });
  assert.equal(asked.length, 1);
});
