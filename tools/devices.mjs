// Tests every lab of the kits on this Mac's own browsers, and on an iPhone or iPad that hangs on its cable: that each opens without an error, and how many pictures a second it has.
//
//     node tools/devices.mjs                               Chrome, Safari and a phone or tablet, whichever of them is there, and all three kits
//     node tools/devices.mjs --on iphone --kits QMKit      one device, one kit
//     node tools/devices.mjs --only bell,golf --levels all --controls
//
//     --on chrome,safari,iphone,ipad   what to test on
//     --kits QMKit,SRKit,GRKit         which kits
//     --only NAMES                     these labs alone
//     --levels all                     every level of graphics, and not only automatic
//     --controls                       moves every slider to both ends too
//     --seconds 2                      how long each lab is watched
//     --limit 45                       new pictures a second that a lab has to have. 15 on the oldest computer that the labs are meant for
//     --site https://tonyxtyan.github.io/    where the kits are: a copy on this computer does as well, but a phone has to reach it
//     --out FILE                       where the results go: a line of JSON for each lab, ours to read and for no repository
//
// It ends with an error if a lab has one, or stays under the limit. Nothing is installed and nothing is sent anywhere. It needs Node 22 or later.
//
// Before the first time. Safari: `safaridriver --enable`, which asks for the Mac's password. An iPhone or iPad: Settings, Apps, Safari, Advanced, Remote Automation on. It hangs on
// a cable, trusts this Mac and is unlocked when the test begins. The front page of each kit does the measuring, pages/speed.js, so any other device can do it by hand: the button
// "Test all labs on this device" at the bottom of that page, and "Save the results" after it.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const free = () => new Promise((done) => {
  const it = createServer().listen(0, "127.0.0.1", () => { const { port } = it.address(); it.close(() => done(port)); });
});
/** What comes of it, or an error after `ms`: a page that hangs answers nothing at all. */
const soon = (it, ms = 15000) => {
  let late;
  return Promise.race([it, new Promise((_, no) => (late = setTimeout(() => no(new Error(`no answer in ${ms / 1000} s`)), ms)))]).finally(() => clearTimeout(late));
};
/** Tries until something comes of it, or tells the last trouble. */
async function patiently(f, ms = 15000) {
  for (const end = Date.now() + ms; ;) {
    try { return await f(); } catch (e) { if (Date.now() > end) throw e; }
    await sleep(200);
  }
}

// --- a browser each: { go(url), ask(expression), end() } ---------------------------------------------------------------------------------------------------------

/** Safari on this Mac or on a device, by Apple's safaridriver, which speaks WebDriver. */
export async function webdriver(at, capabilities) {
  const call = async (method, path, body) => {
    const answer = await fetch(`${at}${path}`, { method, ...(body && { body: JSON.stringify(body), headers: { "content-type": "application/json" } }) });
    const { value } = await answer.json();
    if (!answer.ok) throw new Error(value?.message || value?.error || `safaridriver answers ${answer.status}`);
    return value;
  };
  const { sessionId } = await call("POST", "/session", { capabilities: { alwaysMatch: capabilities } });
  const my = `/session/${sessionId}`;
  return {
    go: (url) => call("POST", `${my}/url`, { url }),
    ask: (expression) => call("POST", `${my}/execute/sync`, { script: `return (${expression})`, args: [] }),
    end: () => call("DELETE", my).catch(() => {}),
  };
}
const SAFARI = {
  safari: { browserName: "safari", platformName: "macOS" },
  iphone: { browserName: "safari", platformName: "iOS", "safari:deviceType": "iPhone", "safari:useSimulator": false },
  ipad: { browserName: "safari", platformName: "iOS", "safari:deviceType": "iPad", "safari:useSimulator": false },
};
async function safari(name) {
  const port = await free(), run = spawn("safaridriver", ["-p", String(port)], { stdio: "ignore" });
  const broken = new Promise((_, no) => run.on("error", () => no(new Error("there is no safaridriver here"))));
  broken.catch(() => {});
  try {
    await Promise.race([broken, patiently(() => fetch(`http://127.0.0.1:${port}/status`))]);
    const it = await webdriver(`http://127.0.0.1:${port}`, SAFARI[name]);
    return { ...it, end: async () => { await soon(it.end(), 5000).catch(() => {}); run.kill(); } };
  } catch (e) {
    run.kill();
    throw e;
  }
}

/** A page of Chrome, by its own protocol. */
export async function chromePage(port) {
  const pages = await patiently(async () => {
    const all = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter(({ type }) => type === "page");
    if (!all.length) throw new Error("Chrome opened no page");
    return all;
  });
  const line = new WebSocket(pages[0].webSocketDebuggerUrl);
  await new Promise((yes, no) => { line.onopen = yes; line.onerror = () => no(new Error("Chrome does not answer")); });
  const waiting = new Map();
  let n = 0;
  line.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const { yes, no } = waiting.get(id) ?? {};
    waiting.delete(id);
    if (error) no?.(new Error(error.message));
    else yes?.(result);
  };
  line.onclose = () => { for (const { no } of waiting.values()) no(new Error("Chrome was closed")); };
  const call = (method, params) => new Promise((yes, no) => { waiting.set(++n, { yes, no }); line.send(JSON.stringify({ id: n, method, params })); });
  return {
    go: (url) => call("Page.navigate", { url }),
    ask: async (expression) => (await call("Runtime.evaluate", { expression: `(${expression})`, returnByValue: true })).result.value,
    end: async () => line.close(),
  };
}
const CHROME = { darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"], win32: ["C:/Program Files/Google/Chrome/Application/chrome.exe"], linux: ["/usr/bin/google-chrome", "/usr/bin/chromium"] };
async function chrome() {
  const program = (CHROME[process.platform] ?? []).find(existsSync);
  if (!program) throw new Error("there is no Chrome here");
  const own = mkdtempSync(join(tmpdir(), "labs-chrome-")); // a profile of its own, so that nobody's extensions, tabs or choices have a part in this
  const run = spawn(program, ["--remote-debugging-port=0", `--user-data-dir=${own}`, "--no-first-run", "--no-default-browser-check", "--disable-backgrounding-occluded-windows", "--window-size=1440,900", "about:blank"], { stdio: "ignore" });
  const end = async () => {
    const gone = new Promise((done) => run.on("exit", done));
    run.kill();
    await Promise.race([gone, sleep(5000)]);
    rmSync(own, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  try {
    const port = await patiently(async () => Number(readFileSync(join(own, "DevToolsActivePort"), "utf8").split("\n")[0]));
    const it = await chromePage(port);
    return { ...it, end: async () => { await it.end(); await end(); } };
  } catch (e) {
    await end();
    throw e;
  }
}
const DEVICES = { chrome, safari: () => safari("safari"), iphone: () => safari("iphone"), ipad: () => safari("ipad") };

// --- the test ----------------------------------------------------------------------------------------------------------------------------------------------------

/**
 * Has the front page of a kit go through its labs, and gives `{ about, results }`. `browser()` gives the browser, and `browser(true)` a new one in its place. Where nothing is done for
 * `patience` ms, because a lab hangs or has taken the page with it, the lab that was open last has a new browser to itself, and the others go on after it. Only a lab that hangs alone is told
 * as one that does: the page may have hung before it could say that it was at the next one already.
 */
export async function sweep(browser, { site, kit, query = "", only = "", patience = 120000, look = 1500, say = () => {} }) {
  const results = [], due = [only ? only.split(",") : null]; // null is all that the page has
  let about = null;
  for (let n = 0; due.length; n++) {
    const its = due.shift(), it = await browser(n > 0);
    const run = `${kit}-${Date.now().toString(36)}-${n}`; // so that what an earlier page has found is never taken for this one's
    await soon(it.go(`${site}${kit}/?speed=${run}${query}${its ? `&only=${its.join(",")}` : ""}`), Math.max(patience, look));
    let state = null, step = -1, count = 0, since = Date.now();
    while (Date.now() - since < patience) {
      await sleep(look);
      const now = JSON.parse(await soon(it.ask("globalThis.labSpeed ? JSON.stringify(labSpeed) : null"), Math.max(patience / 4, look)).catch(() => null));
      if (now?.run !== run) continue;
      state = now;
      for (const one of state.results.slice(count)) say(one);
      count = state.results.length;
      if (state.done) break;
      if (state.step !== step) [step, since] = [state.step, Date.now()];
    }
    about ??= state?.about;
    results.push(...(state?.results ?? []));
    if (state?.done) continue;
    const names = state?.names ?? its;
    if (!names) throw new Error(`${site}${kit}/ has no test of its labs, or did not open`);
    const last = names.indexOf(state?.now), at = Math.max(last, 0) + (state?.results.some(({ lab }) => lab === `${kit}/${state.now}`) ? 1 : 0);
    if (names.length === 1) {
      results.push({ lab: `${kit}/${names[0]}`, title: names[0], error: `nothing came for ${patience / 1000} s`, errors: [] });
      say(results.at(-1));
    } else due.unshift(...[names.slice(at, at + 1), names.slice(at + 1)].filter((some) => some.length));
  }
  return { about, results };
}
/** The new pictures a second that a lab counted, or how often the browser could have drawn one that stood still or doesn't count. */
const rate = ({ fps, pictures }) => Math.min(fps, pictures ?? Infinity);
const told = (it) => (it.pictures == null ? `up to ${it.fps} pictures a second, by the browser alone` : `${rate(it)} pictures a second`);
/** What is wrong with a line of the results, in words, or null. */
export const wrong = (it, limit) => it.error || (it.errors.length ? `${it.errors.length} ${it.errors.length === 1 ? "error" : "errors"}: ${it.errors[0]}` : rate(it) < limit ? told(it) : null);

async function main() {
  const { values: { on, kits, site, only, levels, controls, seconds, limit, out } } = parseArgs({ options: {
    on: { type: "string", default: "chrome,safari,iphone,ipad" }, kits: { type: "string", default: "QMKit,SRKit,GRKit" }, site: { type: "string", default: "https://tonyxtyan.github.io/" },
    only: { type: "string", default: "" }, levels: { type: "string" }, controls: { type: "boolean" }, seconds: { type: "string", default: "2" }, limit: { type: "string", default: "45" },
    out: { type: "string", default: `labs-${new Date().toISOString().slice(0, 16).replace(":", "")}.jsonl` },
  } });
  const names = on.split(","), strange = names.find((name) => !DEVICES[name]);
  if (strange) throw new Error(`--on can be ${Object.keys(DEVICES).join(", ")}, not ${strange}`);
  const query = `&seconds=${Number(seconds) || 2}${levels ? `&levels=${levels}` : ""}${controls ? "&controls" : ""}`;
  const lines = [], file = resolve(out);
  mkdirSync(dirname(file), { recursive: true });
  let bad = 0, tested = 0;
  for (const name of names) {
    let browser;
    try { browser = await DEVICES[name](); } catch (e) {
      console.log(`${name}: left out, ${e.message}`);
      continue;
    }
    tested++;
    const give = async (anew) => {
      if (anew) {
        await browser.end();
        browser = await DEVICES[name]();
      }
      return browser;
    };
    try {
      for (const kit of kits.split(",")) {
        console.log(`${name}, ${kit}`);
        const say = (it) => {
          const why = wrong(it, Number(limit));
          if (why) bad++;
          console.log(`  ${why ? "✗" : "✓"} ${it.lab.split("/")[1]}${it.asked && levels ? ` on ${it.asked}` : ""}: ${why ?? `${told(it)}${it.level ? `, ${it.level}` : ""}`}`);
        };
        try {
          const { about, results } = await sweep(give, { site, kit, query, only, say });
          lines.push(...results.map((it) => ({ device: name, ...it, about })));
        } catch (e) {
          bad++;
          console.log(`  ✗ ${e.message}`);
        }
        writeFileSync(file, lines.map((it) => `${JSON.stringify(it)}\n`).join("")); // after each kit, so that a break costs only one
      }
    } finally { await browser.end(); }
  }
  console.log(tested ? `${lines.length} lines in ${file}, ${bad} of them with something wrong` : "Nothing was tested: none of these devices is here");
  process.exitCode = bad || !tested ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
