// The addresses that 404.html sends on.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const page = readFileSync(new URL("../404.html", import.meta.url), "utf8");

test("old and misspelt addresses go on to the kits", () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(page)[1];
  const lands = (pathname) => {
    let to = null;
    new Function("location", script)({ pathname, search: "?q=bell", hash: "", replace: (url) => { to = url; } });
    return to;
  };
  for (const path of ["/PhysicKit/", "/PhysicsKit/", "/PhysicKits/", "/physicskits/"]) assert.equal(lands(path), "/PhysicsKits/?q=bell", path);
  assert.equal(lands("/PhysicsKits/nothing"), null, "no loop");
  assert.equal(lands("/thermokit/"), "/ThermoKit/?q=bell");
});
