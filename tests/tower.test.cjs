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
  const nodes = data.nodes.map(([name, lib, kind, m, summary], i) => ({
    i, name, lib, kind, summary, module: data.modules[m], ext: lib >= 6, catalogue: false, depth: 0, out: [], inc: []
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
  TOWER_FLAGSHIPS, towerCone, towerDepends, towerSample, towerCollapse, towerSafe, towerRunOpen, towerMaxDamage, towerImpactText, towerIsGuest, towerTarget, towerView
} = context;
const nodes = graphFromSnapshot();
const byName = new Map(nodes.map(n => [n.name, n]));

test('the map page loads the tower module beside the existing views', () => {
  const html = read('index.html');
  assert.match(html, /src="tower\.js"/);
  assert.match(html, /id="towercanvas"/);
  assert.match(read('proofs.js'), /\['tower','Tower'\]/);
  assert.match(read('app.js'), /state\.layout==='tower'/);
  assert.match(read('tower.js'), /Click a block to pull it/);
  assert.match(read('tower.js'), /towerPull\(id\)/);
  assert.match(read('tower.js'), /Read statement/);
  assert.match(read('app.js'), /Click a block to pull it/);
  assert.match(read('tower.js'), /function towerTarget\(\)\{return towerView\.hover>=0\?towerView\.hover:towerView\.focus\}/);
  assert.match(read('tower.js'), /act==='inspect'\)\{const id=towerTarget\(\)/);
  assert.match(read('tower.js'), /act==='pull'\)towerPull\(towerTarget\(\)\)/);
});

test('Pull block uses the same hovered target as the preview and Read statement', () => {
  const graph = [
    { i: 0, name: 'A', kind: 'theorem', module: 'M', out: [], inc: [], depth: 2 },
    { i: 1, name: 'B', kind: 'theorem', module: 'M', out: [], inc: [], depth: 1 },
    { i: 2, name: 'C', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 3, name: 'D', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 4, name: 'E', kind: 'theorem', module: 'M', out: [], inc: [], depth: 0 }
  ];
  const link = (a, b) => { graph[a].out.push(graph[b]); graph[b].inc.push(graph[a]); };
  link(0, 1); link(0, 2); link(1, 3);
  const remaining = towerSample(graph, 0);
  assert.equal(towerSafe(graph, remaining, 4, 0), true);
  towerView.hover = 4;
  towerView.focus = 0;
  assert.equal(towerTarget(), 4);
  assert.equal(towerCollapse(graph, remaining, towerTarget()).includes(0), false);
  towerView.hover = -1;
  assert.equal(towerTarget(), 0);
  towerView.hover = 4;
  towerView.focus = 4;
  assert.equal(towerTarget(), 4);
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
    assert.ok(sample.length >= Math.min(cone.size, 12) || cone.size < 12, name);
    for (const id of sample) {
      if (cone.has(id)) continue;
      assert.equal(towerIsGuest(nodes, boss.i, id), true, name + ' kept a non-guest outsider');
    }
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
  assert.ok(safe.length, 'Keep the boss needs at least one safe pull');
  for (const id of safe) {
    assert.equal(towerCollapse(nodes, remaining, id).includes(boss.i), false);
    assert.equal(towerIsGuest(nodes, boss.i, id), true);
  }
  const unsafe = remaining.filter(id => id !== boss.i && !towerSafe(nodes, remaining, id, boss.i));
  assert.ok(unsafe.length, 'CHSH should have at least one supporting lemma');
  for (const id of unsafe) assert.equal(towerDepends(nodes, boss.i, id), true);
  let standing = remaining.slice();
  for (const id of safe) standing = standing.filter(item => !towerCollapse(nodes, standing, id).includes(item));
  assert.ok(standing.includes(boss.i), 'safe pulls leave the boss standing');
  assert.equal(standing.some(id => towerSafe(nodes, standing, id, boss.i)), false);
  assert.equal(towerCollapse(nodes, standing, unsafe[0]).includes(boss.i), true);
  const lost = standing.filter(id => !towerCollapse(nodes, standing, unsafe[0]).includes(id));
  assert.equal(lost.includes(boss.i), false);
  assert.equal(towerRunOpen('jenga', lost, boss.i), false);
  assert.equal(towerRunOpen('sandbox', lost, boss.i), true);
  assert.equal(towerRunOpen('jenga', standing, boss.i), true);
  const best = towerMaxDamage(nodes, remaining, boss.i);
  assert.ok(best.id !== boss.i);
  assert.equal(towerDepends(nodes, boss.i, best.id), true);
  assert.equal(best.drops, towerCollapse(nodes, remaining, best.id).length);
  for (const id of remaining) {
    if (id === boss.i || !towerDepends(nodes, boss.i, id)) continue;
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
  assert.ok(remaining.length >= 15 && remaining.length <= 42);
  const pulled = remaining.find(id => id !== boss.i && towerDepends(nodes, boss.i, id));
  const fallen = towerCollapse(nodes, remaining, pulled);
  for (const id of fallen) {
    assert.equal(id === pulled || towerDepends(nodes, id, pulled), true);
  }
  const outsider = nodes.find(n => !cone.has(n.i) && n.kind === 'theorem' && !remaining.includes(n.i));
  assert.equal(remaining.includes(outsider.i), false);
});

test('a dependency-free boss still has a safe neighbour and Reveal has nothing to rank', () => {
  const boss = byName.get('PhyslibColdAtoms.hasSum_log');
  assert.ok(boss);
  const remaining = towerSample(nodes, boss.i);
  assert.ok(remaining.includes(boss.i));
  const safe = remaining.filter(id => towerSafe(nodes, remaining, id, boss.i));
  assert.ok(safe.length, 'nearby results should give Keep the boss a safe move');
  assert.equal(towerMaxDamage(nodes, remaining, boss.i).id, null);
  assert.equal(towerMaxDamage(nodes, [boss.i], boss.i).id, null);
});

test('Keep the boss fixture has one safe guest and one supporting lemma', () => {
  const graph = [
    { i: 0, name: 'A', kind: 'theorem', module: 'M', out: [], inc: [], depth: 2 },
    { i: 1, name: 'B', kind: 'theorem', module: 'M', out: [], inc: [], depth: 1 },
    { i: 2, name: 'C', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 3, name: 'D', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 4, name: 'E', kind: 'theorem', module: 'M', out: [], inc: [], depth: 0 }
  ];
  const link = (a, b) => { graph[a].out.push(graph[b]); graph[b].inc.push(graph[a]); };
  link(0, 1); link(0, 2); link(1, 3);
  const remaining = towerSample(graph, 0);
  assert.equal(remaining.join(','), '0,1,2,3,4');
  assert.equal(towerSafe(graph, remaining, 4, 0), true);
  assert.equal(towerSafe(graph, remaining, 1, 0), false);
  assert.equal(towerCollapse(graph, remaining, 4).includes(0), false);
  assert.equal(towerCollapse(graph, remaining, 1).includes(0), true);
  const afterSafe = remaining.filter(id => id !== 4);
  assert.equal(afterSafe.some(id => towerSafe(graph, afterSafe, id, 0)), false);
  assert.equal(towerMaxDamage(graph, remaining, 0).id !== 4, true);
  assert.equal(towerMaxDamage(graph, [0], 0).id, null);
  const lost = remaining.filter(id => !towerCollapse(graph, remaining, 1).includes(id));
  assert.equal(lost.includes(0), false);
  assert.equal(lost.includes(4), true);
  assert.equal(towerRunOpen('jenga', lost, 0), false);
});

test('Reveal keeps the pre-pull optimum after the player chooses that lemma', () => {
  const graph = [
    { i: 0, name: 'A', kind: 'theorem', module: 'M', out: [], inc: [], depth: 2 },
    { i: 1, name: 'B', kind: 'theorem', module: 'M', out: [], inc: [], depth: 1 },
    { i: 2, name: 'C', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 3, name: 'D', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 4, name: 'E', kind: 'theorem', module: 'M', out: [], inc: [], depth: 0 }
  ];
  const link = (a, b) => { graph[a].out.push(graph[b]); graph[b].inc.push(graph[a]); };
  link(0, 1); link(0, 2); link(1, 3);
  const start = towerSample(graph, 0);
  const opening = towerMaxDamage(graph, start, 0);
  assert.equal(opening.id, 3);
  assert.equal(opening.drops, 3);
  const standing = start.filter(id => !towerCollapse(graph, start, 3).includes(id));
  assert.equal(standing.join(','), '2,4');
  const afterPull = towerMaxDamage(graph, start, 0);
  assert.equal(afterPull.id, opening.id);
  assert.equal(afterPull.drops, opening.drops);
  assert.equal(towerMaxDamage(graph, standing, 0).id, 2);
  assert.match(read('tower.js'), /towerView\.mode=b\.dataset\.towerMode;towerReset\(\)/);
  assert.match(read('tower.js'), /towerView\.challenge\.length\?towerView\.challenge:towerView\.remaining/);
});
