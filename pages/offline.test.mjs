// The labs without a network: worker.js on a made-up site, with the parts of a browser that it needs.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { kept } from "./kept.mjs";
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
const [ONE, TWO] = ["1111111111", "2222222222"];

/** A browser's worker for that site: `files` is what the network has, `up` whether there is one. */
function browser(files) {
  const stores = new Map([["somebody else's", new Map([["x", "y"]])]]);
  const heard = {}, tabs = [], net = { files, up: true, slow: 0, asked: [] };
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const its = stores.get(name);
    return {
      match: async (it) => its.get(address(it))?.clone(), put: async (it, answer) => void its.set(address(it), answer),
      keys: async () => [...its.keys()].map((url) => new Asked(url)), delete: async (it) => its.delete(address(it)),
    };
  };
  const fetch = async (request) => {
    const url = request.url ?? request;
    net.asked.push(url.replace(AT, ""));
    if (net.slow) await new Promise((go) => setTimeout(go, net.slow));
    if (!net.up) throw new TypeError("no network");
    const file = url.replace(AT, "").replace(/(\/|^)\?(?!v=).*$/, "$1");
    const text = net.files[file] ?? net.files[file.replace(/\?.*$/, "")];
    if (text === undefined) return new Response("not here", { status: 404 });
    return new Response(text, { headers: { "content-type": TYPES[/\.(\w+)(\?|$)/.exec(file)?.[1] ?? "html"] ?? "" } });
  };
  const self = { registration: { scope: AT }, clients: { claim: async () => {}, matchAll: async () => tabs }, skipWaiting: async () => {}, addEventListener: (type, f) => (heard[type] = f) };
  vm.runInNewContext(worker().replace("PATIENCE = 4000", "PATIENCE = 30"), { self, caches: { open }, fetch, URL, Response, Promise, Set, Map, setTimeout, clearTimeout });
  const send = async (data, source) => {
    const all = [], waits = [];
    heard.message({ data, source, ports: [{ postMessage: (it) => all.push(JSON.parse(JSON.stringify(it))) }], waitUntil: (it) => waits.push(it) });
    await Promise.all(waits);
    return all;
  };
  /** What a page gets for an address, or null where the worker leaves it to the browser. */
  const get = async (file, { mode = "no-cors", headers = {}, method = "GET" } = {}) => {
    let answer = null;
    heard.fetch({ request: { url: /^https:/.test(file) ? file : AT + file, mode, method, headers: new Headers(headers) }, respondWith: (it) => (answer = it) });
    return answer && (await answer).text();
  };
  const has = () => [...(stores.get("physics-kits-offline /QMKit/")?.keys() ?? [])].map((it) => it.replace(AT, "")).sort();
  return { net, stores, tabs, send, get, has };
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

/** Runs offline.js on a page: `cards` are the labs of its list, and `pages` what the worker says is kept. */
async function open({ cards = [], pages = [], online = true, saveData = false, protocol = "https:", bound = false }) {
  const sent = [], heard = {}, told = { textContent: "" }, button = { hidden: true, disabled: false, addEventListener: (_, f) => (button.press = f) };
  const list = cards.map((name) => ({ away: false, querySelector: (it) => (it === "a" ? { href: `${AT}lab/${name}/?speed=1` } : name === "far" ? {} : null), classList: { toggle: (_, on) => void (list.find((it) => it.name === name).away = on) }, name }));
  let kept = pages.map((name) => `${AT}${name}`);
  const active = { postMessage: (message, [port]) => {
    sent.push(message);
    if (message.keep) { kept = [...new Set([...kept, ...message.keep])]; message.keep.forEach((_, i) => port.hear({ kept: i + 1, of: message.keep.length, failed: 0 })); }
    port.hear({ pages: kept });
  } };
  class MessageChannel { constructor() { this.port1 = {}; this.port2 = { hear: (data) => this.port1.onmessage({ data }) }; } }
  const asked = [];
  const navigator = { onLine: online, connection: { saveData }, serviceWorker: { register: async (url) => void asked.push(String(url)), ready: Promise.resolve({ active }) } };
  const document = {
    currentScript: { dataset: { up: cards.length ? "" : "../../" } }, readyState: "complete",
    documentElement: { innerHTML: `<script src="a.js?v=${ONE}">` },
    querySelector: (it) => it.startsWith("meta") ? (bound ? {} : null) : (cards.length ? { ".kits .keep": button, ".kits .kept": told }[it] : null) ?? null, querySelectorAll: () => list,
  };
  vm.runInNewContext(readFileSync(new URL("offline.js", import.meta.url), "utf8"), {
    document, navigator, MessageChannel, URL, isSecureContext: true, location: { protocol, href: `${AT}${cards.length ? "?show=list" : "lab/a/?speed=2"}` },
    setTimeout: (f) => f(), addEventListener: (type, f) => (heard[type] = f),
  });
  await new Promise((go) => setTimeout(go, 5));
  return { get sent() { return JSON.parse(JSON.stringify(sent)); }, asked, told, button, list, heard, navigator };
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
