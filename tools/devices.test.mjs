// devices.mjs against stand-ins: a browser that is asked, a safaridriver and a Chrome that answer as the real ones are written to. No browser runs here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { chromePage, sweep, webdriver, wrong } from "./devices.mjs";

const line = (name, more = {}) => ({ lab: `QMKit/${name}`, title: name, fps: 60, errors: [], ...more });

test("a kit's front page goes through its labs, and the one that hangs is told, and not the one before it", async () => {
  const names = ["bell", "gpu", "golf", "cat", "carpet"], went = [];
  let state = { run: "another", step: 9, done: true, about: {}, names: ["old"], results: [{ ...line("old"), lab: "SRKit/old" }] }, asked = 0, opened = 0; // what the page before had found
  const it = {
    async go(url) {
      const { searchParams } = new URL(url), only = searchParams.get("only");
      went.push(url.replace(/speed=[^&]+/, "speed"));
      asked = -2;
      const next = { run: searchParams.get("speed"), step: 0, done: false, about: { rate: 120 }, names: only ? only.split(",") : names, results: [] };
      setTimeout(() => (state = next), 5);
    },
    async ask() {
      if (asked++ < 0) return JSON.stringify(state);
      const next = state.now = state.names[state.k ??= 0];
      if (next === "golf") return new Promise(() => {}); // the page hangs, and answers nothing at all
      if (next === "cat" && state.step++ < 40) return JSON.stringify(state); // slow, but something is done all the time
      if (next !== "gpu") state.results.push(line(next)); // a page that is no lab leaves no line
      if (++state.k === state.names.length) state.done = true;
      return JSON.stringify(state);
    },
  };
  const browser = async (anew) => { if (anew) opened++; return it; };
  const said = [];
  const { about, results } = await sweep(browser, { site: "https://a.b/", kit: "QMKit", query: "&seconds=1", patience: 60, look: 2, say: ({ lab }) => said.push(lab) });
  assert.deepEqual(went, ["", "&only=gpu", "&only=golf,cat,carpet", "&only=golf", "&only=cat,carpet"].map((some) => `https://a.b/QMKit/?speed&seconds=1${some}`));
  assert.equal(opened, 4, "a browser that hangs is given up");
  assert.deepEqual(results.map(({ lab, error }) => [lab, error]), [["QMKit/bell", undefined], ["QMKit/golf", "nothing came for 0.06 s"], ["QMKit/cat", undefined], ["QMKit/carpet", undefined]]);
  assert.deepEqual([about.rate, said], [120, results.map(({ lab }) => lab)]);
  await assert.rejects(sweep(async () => ({ go: async () => {}, ask: async () => null }), { site: "https://a.b/", kit: "X", patience: 10, look: 2 }), /has no test of its labs/);
});

test("what is wrong with a lab is an error, or too few frames", () => {
  assert.equal(wrong(line("a"), 45), null);
  assert.equal(wrong(line("a", { fps: 30 }), 45), "up to 30 pictures a second, by the browser alone");
  assert.equal(wrong(line("a", { pictures: 3 }), 45), "3 pictures a second", "though the browser could have drawn 60");
  assert.equal(wrong(line("a", { pictures: null }), 45), null);
  assert.equal(wrong(line("a", { fps: 30 }), 15), null);
  assert.equal(wrong(line("a", { errors: ["no light"] }), 45), "1 error: no light");
  assert.equal(wrong({ lab: "a", error: "did not start", errors: [] }, 45), "did not start");
});

const serve = async (hear, up) => {
  const server = createServer(hear);
  if (up) server.on("upgrade", up);
  await new Promise((go) => server.listen(0, "127.0.0.1", go));
  return { server, port: server.address().port };
};

test("safaridriver is spoken to in WebDriver", async () => {
  const heard = [];
  const { server, port } = await serve(async (ask, answer) => {
    let body = "";
    for await (const part of ask) body += part;
    heard.push([ask.method, ask.url, body && JSON.parse(body)]);
    const bad = body.includes("iPad");
    answer.writeHead(bad ? 500 : 200).end(JSON.stringify({ value: bad ? { error: "session not created", message: "no iPad is here" } : ask.url === "/session" ? { sessionId: "s1" } : ask.url.endsWith("/sync") ? 7 : null }));
  });
  try {
    const it = await webdriver(`http://127.0.0.1:${port}`, { browserName: "safari" });
    await it.go("https://a.b/");
    assert.equal(await it.ask("3 + 4"), 7);
    await it.end();
    assert.deepEqual(heard, [
      ["POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } }], ["POST", "/session/s1/url", { url: "https://a.b/" }],
      ["POST", "/session/s1/execute/sync", { script: "return (3 + 4)", args: [] }], ["DELETE", "/session/s1", ""],
    ]);
    await assert.rejects(webdriver(`http://127.0.0.1:${port}`, { "safari:deviceType": "iPad" }), /no iPad is here/);
  } finally { server.close(); }
});

test("Chrome is spoken to in its own protocol", async () => {
  const heard = [];
  let port = 0;
  const it = await serve((_, answer) => answer.end(JSON.stringify([{ type: "service_worker" }, { type: "page", webSocketDebuggerUrl: `ws://127.0.0.1:${port}/page` }])), (ask, line) => {
    line.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash("sha1").update(`${ask.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64")}\r\n\r\n`);
    line.on("data", (data) => { // short texts alone, which come masked and go back plain
      if ((data[0] & 15) === 8) return line.end();
      const size = data[1] & 127, at = size === 126 ? 4 : 2, long = size === 126 ? data.readUInt16BE(2) : size;
      const { id, method, params } = JSON.parse(Buffer.from(data.subarray(at + 4, at + 4 + long).map((v, i) => v ^ data[at + (i % 4)])).toString());
      heard.push([method, params]);
      const text = Buffer.from(JSON.stringify(method === "Page.navigate" && params.url === "bad" ? { id, error: { message: "no such page" } } : { id, result: { result: { value: 7 } } }));
      line.write(Buffer.concat([Buffer.from([129, text.length]), text]));
    });
  });
  port = it.port;
  try {
    const page = await chromePage(port);
    await page.go("https://a.b/");
    assert.equal(await page.ask("3 + 4"), 7);
    await assert.rejects(page.go("bad"), /no such page/);
    await page.end();
    assert.deepEqual(heard.slice(0, 2), [["Page.navigate", { url: "https://a.b/" }], ["Runtime.evaluate", { expression: "(3 + 4)", returnByValue: true }]]);
  } finally { it.server.closeAllConnections(); it.server.close(); }
});
