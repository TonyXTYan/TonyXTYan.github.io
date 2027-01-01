// How much a visitor downloads from a built site on a first visit, an hour later, and after the site was built again: counted, not timed.
//
//     node tools/visits.mjs SITE REBUILT [LAB]      two builds of one kit's site, the second with a change in it, and a lab to open, as in lab/bell/
//
// It is a model of a browser and of GitHub Pages, and not either of them. The browser has a store of its own, where a file is good for ten minutes, and the site's worker, sw.js, which runs here
// as it is. It comes 1.5 s after the first page, so that one page loads without it. Pages sends texts packed by gzip, answers 304 while the site is as it was, and after a build calls every
// file new. A film that plays is one request for all of it. Headers are not counted, and neither are the fonts of another site.

import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { gzipSync } from "node:zlib";

const AT = "https://kits.example/Kit/", MINUTE = 60e3;
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", webp: "image/webp", mp4: "video/mp4", wasm: "application/wasm", woff2: "font/woff2" };
const PACKED = /\.(?:html|js|mjs|css|json|svg|wasm)$/;
const bare = (url) => url.replace(/[?#].*$/, "");

/** One visitor. `first` is how many pictures a front page shows before somebody scrolls. */
export function visitor({ first = 8 } = {}) {
  let site, deploy = 0, now = 0, worker = null;
  const own = new Map(), stores = new Map(), wire = new Map(), packed = new Map();
  const size = (file) => packed.get(`${deploy} ${file}`) ?? packed.set(`${deploy} ${file}`, PACKED.test(file) ? gzipSync(readFileSync(file)).length : statSync(file).size).get(`${deploy} ${file}`);
  const count = (url, n) => { const end = /\.(\w+)$/.exec(bare(url))?.[1] ?? "html"; wire.set(end, (wire.get(end) ?? 0) + n); };
  /** What the browser's own store and the network make of a request. */
  const fetch = async (it, { cache = "default" } = {}) => {
    const url = it.url ?? String(it), file = join(site, bare(url).slice(AT.length).replace(/(^|\/)$/, "$1index.html"));
    if (!url.startsWith(AT)) return new Response("", { headers: { "content-type": "text/css" } });
    const has = own.get(url);
    if (cache === "only-if-cached") { if (!has || /\.mp4$/.test(bare(url))) throw new TypeError("not there"); return answer(has); } // a film came in pieces
    if (has && cache === "default" && now - has.at < 10 * MINUTE) return answer(has);
    if (!existsSync(file) || !statSync(file).isFile()) return new Response("", { status: 404 });
    if (has?.deploy === deploy) { has.at = now; return answer(has); } // 304
    const came = { bytes: readFileSync(file), at: now, deploy, type: TYPES[/\.(\w+)$/.exec(file)[1]] ?? "application/octet-stream" };
    own.set(url, came);
    count(url, size(file));
    return answer(came);
  };
  const answer = ({ bytes, type }) => new Response(bytes, { headers: { "content-type": type, "content-length": String(bytes.length) } });
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const its = stores.get(name), at = (it) => it.url ?? String(it);
    return {
      match: async (it) => its.get(at(it))?.clone(), put: async (it, answer) => void its.set(at(it), answer), delete: async (it) => its.delete(at(it)),
      keys: async (it) => [...its.keys()].filter((url) => !it || bare(url) === bare(at(it))).map((url) => ({ url })),
    };
  };
  const rest = [];
  const start = () => {
    const file = join(site, "sw.js");
    if (!existsSync(file)) return;
    const heard = {}, code = readFileSync(file, "utf8");
    const self = { registration: { scope: AT }, clients: { matchAll: async () => [], claim: async () => {} }, skipWaiting: async () => {}, addEventListener: (type, f) => (heard[type] = f) };
    vm.runInNewContext(code, { self, caches: { open }, fetch, crypto, URL, Response, Headers, TextEncoder, TextDecoder, Promise, Set, Map, setTimeout, clearTimeout });
    worker = { heard, code };
  };
  const settled = async () => { while (rest.length) await rest.shift(); };
  const ask = async (url, { mode = "no-cors", film = false } = {}) => {
    let its = null;
    const request = { url, mode, method: "GET", headers: new Headers(film ? { range: "bytes=0-" } : {}) };
    worker?.heard.fetch({ request, respondWith: (it) => (its = it), waitUntil: (it) => rest.push(it) });
    return (await its) ?? fetch(request);
  };
  const send = (data) => worker.heard.message({ data, ports: [{ postMessage() {} }], source: { id: 1 }, waitUntil: (it) => rest.push(it) });

  /** Opens a page, with its styles, scripts and what those import, and its pictures and films: all of them where somebody scrolls through. */
  const page = async (way, { scroll = true } = {}) => {
    const seen = new Set(), at = AT + way, here = worker, html = await (await ask(at, { mode: "navigate" })).text();
    const get = async (address, from, film) => {
      const url = new URL(address.replaceAll("&amp;", "&"), from).href.replace(/#.*$/, "");
      if (!url.startsWith(AT) || seen.has(url)) return;
      seen.add(url);
      const text = await (await ask(url, { film })).arrayBuffer();
      if (/\.(?:m?js|css)$/.test(bare(url))) await follow(new TextDecoder().decode(text), url);
    };
    const follow = async (text, from) => {
      for (const [, a, b, c] of text.matchAll(/(?:\bfrom|\bimport)\s*["'](\.[^"']+)["']|new URL\(["'](\.[^"']+)["'], import\.meta\.url|url\(\s*["']?([^"')]+\.woff2[^"')]*)/g)) await get(a ?? b ?? c, from);
    };
    const tags = html.replace(/(<script\b[^>]*>)[\s\S]*?(?=<\/script\b[^>]*>)/gi, "$1"), named = (pattern) => [...tags.matchAll(pattern)].map(([, it]) => it);
    for (const it of named(/<(?:link rel="(?:stylesheet|modulepreload)" |script\b[^>]*? )(?:href|src)="([^"]+)"/g)) await get(it, at);
    for (const [, its] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)) await follow(its, at);
    for (const it of named(/<meta name="offline" content="([^"]+)"/g)) if (it !== "none") for (const file of it.split(" ")) await get(file, at);
    // A picture for the dark is not fetched in the light.
    const pictures = [...tags.matchAll(/<(img|video)\b([^>]*)>/g)].filter(([, , more]) => !/when-dark/.test(more)).flatMap(([, tag, more]) => [[/ poster="([^"]+)"/.exec(more)?.[1]], [/ src="([^"]+)"/.exec(more)?.[1], tag === "video"]]).filter(([it]) => it);
    const show = async (its) => { for (const [it, film] of its) await get(it, at, film); };
    await show(pictures.slice(0, first));
    await settled();
    // offline.js
    const code = existsSync(join(site, "sw.js")) && readFileSync(join(site, "sw.js"), "utf8");
    if (code && worker?.code !== code) start();
    const script = /<script data-up="[^"]*">([\s\S]*?)<\/script>/.exec(html);
    if (worker && script) {
      const lab = /^lab\//.test(way), offline = /\bkeep\b/.test(script[1]) && !/<meta name="offline" content="none">/.test(tags);
      if (offline && (lab || [...(stores.get("physics-kits-offline /Kit/")?.keys() ?? [])].some((url) => url.endsWith("/")))) send({ keep: [at], marks: [] });
      if (!here && /\bseen\b/.test(worker.code)) send({ seen: [...seen] });
      await settled();
    }
    if (scroll) await show(pictures.slice(first));
    await settled();
  };
  return {
    page, later: (ms) => (now += ms), goes: (to) => { site = to; deploy++; },
    /** The bytes on the wire since the last time that this was asked, by the ends of the files' names. */
    bytes: () => { const its = Object.fromEntries([...wire].sort(([, a], [, b]) => b - a)); wire.clear(); return { all: Object.values(its).reduce((n, it) => n + it, 0), ...its }; },
    held: async () => Object.fromEntries(await Promise.all([...stores].map(async ([name, its]) => [name, (await Promise.all([...its.values()].map(async (it) => (await it.clone().arrayBuffer()).byteLength))).reduce((n, it) => n + it, 0)]))),
  };
}
/** The same person three times: the front page and a lab, an hour later again, and a day later, when the site has been built again. */
export async function visits(site, rebuilt, lab, options) {
  const it = visitor(options), out = [];
  const come = async () => { await it.page("", options); it.later(MINUTE); if (lab) await it.page(lab, options); out.push(it.bytes()); };
  it.goes(site);
  await come();
  it.later(60 * MINUTE);
  await come();
  it.later(24 * 60 * MINUTE);
  it.goes(rebuilt);
  await come();
  return { first: out[0], "an hour later": out[1], "after a build": out[2], held: await it.held() };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [site, rebuilt, lab] = process.argv.slice(2);
  if (!rebuilt) throw new Error("usage: node tools/visits.mjs SITE REBUILT [LAB]");
  const words = (its) => Object.entries(its).map(([end, n]) => `${end} ${(n / 1e6).toFixed(2)}`).join(", ");
  for (const [title, options] of [["the whole front page", { scroll: true }], ["its first screen", { scroll: false }]]) {
    console.log(`${title}${lab ? `, and ${lab}` : ""}, in MB`);
    for (const [when, its] of Object.entries(await visits(resolve(site), resolve(rebuilt), lab, options))) console.log(`  ${when.padEnd(14)} ${words(its)}`);
  }
}
