'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../lean/map');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const data = JSON.parse(read('data/index.json'));

function graphFromSnapshot() {
  const nodes = data.nodes.map(([name, lib, kind, , summary], i) => ({
    i, name, lib, kind, summary, ext: lib >= 6, catalogue: false, depth: 0, out: [], inc: []
  }));
  for (const [a, b] of data.edges) {
    nodes[a].out.push(nodes[b]);
    nodes[b].inc.push(nodes[a]);
  }
  const depth = n => n.depth || (n.depth = n.out.reduce((m, d) => Math.max(m, depth(d) + 1), 0));
  for (const n of nodes) depth(n);
  return nodes;
}

const context = { console, Set, Map, Math };
vm.runInNewContext(read('tower.js'), context);
const {
  TOWER_FLAGSHIPS, towerCone, towerDepends, towerSample, towerCollapse, towerSafe, towerMaxDamage, towerImpactText
} = context;
const nodes = graphFromSnapshot();
const byName = new Map(nodes.map(n => [n.name, n]));

test('the map page loads the tower module beside the existing views', () => {
  const html = read('index.html');
  assert.match(html, /src="tower\.js"/);
  assert.match(html, /id="towercanvas"/);
  assert.match(read('proofs.js'), /\['tower','Tower'\]/);
  assert.match(read('app.js'), /state\.layout==='tower'/);
});

test('flagship theorems are in the snapshot and raise a readable tower', () => {
  assert.equal(TOWER_FLAGSHIPS.length >= 6, true);
  for (const [name] of TOWER_FLAGSHIPS) {
    const boss = byName.get(name);
    assert.ok(boss, name);
    const cone = towerCone(nodes, boss.i);
    const sample = towerSample(nodes, boss.i);
    assert.ok(cone.has(boss.i), name);
    assert.ok(sample.includes(boss.i), name);
    assert.ok(sample.length <= 42, name + ' sample ' + sample.length);
    if (cone.size > 42) assert.ok(sample.length <= 30, name + ' sampled ' + sample.length);
    assert.ok(sample.length >= Math.min(cone.size, 12) || cone.size < 12, name);
    for (const id of sample) assert.ok(cone.has(id), name + ' kept a result outside the cone');
  }
});

test('pulling a lemma drops exactly the remaining results that depend on it', () => {
  const boss = byName.get('PhyslibQuantumOptics.hom_visibility');
  const remaining = towerSample(nodes, boss.i);
  for (const pulled of remaining) {
    const fallen = towerCollapse(nodes, remaining, pulled);
    assert.ok(fallen.includes(pulled));
    for (const id of remaining) {
      const depends = id === pulled || towerDepends(nodes, id, pulled);
      assert.equal(fallen.includes(id), depends, nodes[id].name + ' vs ' + nodes[pulled].name);
    }
    for (const id of fallen) {
      if (id !== pulled) assert.equal(towerDepends(nodes, id, pulled), true);
    }
  }
});

test('a safe Jenga pull never drops the boss, and max-damage finds a load-bearing lemma', () => {
  const boss = byName.get('PhyslibQuantumMechanics.CHSH.bell_chsh');
  const remaining = towerSample(nodes, boss.i);
  assert.equal(towerSafe(nodes, remaining, boss.i, boss.i), false);
  const safe = remaining.filter(id => towerSafe(nodes, remaining, id, boss.i));
  for (const id of safe) {
    assert.equal(towerCollapse(nodes, remaining, id).includes(boss.i), false);
  }
  const unsafe = remaining.filter(id => id !== boss.i && !towerSafe(nodes, remaining, id, boss.i));
  assert.ok(unsafe.length, 'CHSH should have at least one supporting lemma');
  for (const id of unsafe) assert.equal(towerDepends(nodes, boss.i, id), true);
  const best = towerMaxDamage(nodes, remaining, boss.i);
  assert.ok(best.id !== boss.i);
  assert.equal(best.drops, towerCollapse(nodes, remaining, best.id).length);
  for (const id of remaining) {
    if (id === boss.i) continue;
    assert.ok(towerCollapse(nodes, remaining, id).length <= best.drops);
  }
});

test('impact text names the boss when it falls and never invents extra drops', () => {
  const boss = byName.get('PhyslibQuantumMechanics.CHSH.bell_chsh');
  const remaining = towerSample(nodes, boss.i);
  const support = remaining.find(id => id !== boss.i && towerDepends(nodes, boss.i, id));
  const fallen = towerCollapse(nodes, remaining, support);
  const text = towerImpactText(fallen, nodes, boss.i);
  assert.match(text, /including bell_chsh/);
  assert.match(text, new RegExp('Broke ' + fallen.length + ' theorems'));
  const leaf = remaining.find(id => id !== boss.i && towerCollapse(nodes, remaining, id).length === 1);
  if (leaf != null) assert.equal(towerImpactText([leaf], nodes, boss.i), 'Pulled 1 block');
});

test('sampled towers keep every remaining collapse inside the Lean cone', () => {
  const boss = byName.get('PhyslibColdAtoms.DiluteGas.dilute_gas_energy');
  const cone = towerCone(nodes, boss.i);
  assert.ok(cone.size > 42);
  const remaining = towerSample(nodes, boss.i);
  assert.ok(remaining.length >= 15 && remaining.length <= 30);
  const pulled = remaining.find(id => id !== boss.i);
  const fallen = towerCollapse(nodes, remaining, pulled);
  for (const id of fallen) assert.ok(cone.has(id));
  const outsider = nodes.find(n => !cone.has(n.i) && n.kind === 'theorem');
  assert.equal(towerDepends(nodes, outsider.i, pulled) && remaining.includes(outsider.i), false);
});
