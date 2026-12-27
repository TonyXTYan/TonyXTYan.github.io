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
  TOWER_FLAGSHIPS, towerCone, towerDepends, towerSample, towerCollapse, towerImpactText, towerTarget, towerView
} = context;
const nodes = graphFromSnapshot();
const byName = new Map(nodes.map(n => [n.name, n]));

test('the map page loads the tower module beside the existing views', () => {
  const html = read('index.html');
  const tower = read('tower.js');
  assert.match(html, /src="tower\.js"/);
  assert.match(html, /id="towercanvas"/);
  assert.match(read('proofs.js'), /\['tower','Tower'\]/);
  assert.match(read('app.js'), /state\.layout==='tower'/);
  assert.match(tower, /Click a block to pull it/);
  assert.match(tower, /towerPull\(id\)/);
  assert.match(tower, /Read statement/);
  assert.match(read('app.js'), /Click a block to pull it/);
  assert.match(tower, /function towerTarget\(\)\{return towerView\.hover>=0\?towerView\.hover:towerView\.focus\}/);
  assert.match(tower, /act==='inspect'\)\{const id=towerTarget\(\)/);
  assert.match(tower, /act==='pull'\)towerPull\(towerTarget\(\)\)/);
  assert.doesNotMatch(tower, /Keep the boss|One-pull max|data-tower-mode|Reveal|towerGuestIds|towerIsGuest/);
  const key = tower.slice(tower.indexOf('function towerKey'), tower.indexOf('function towerLaunch'));
  assert.ok(key.indexOf("e.key==='u'||e.key==='U'") < key.indexOf('if(!live.length)return'));
  assert.ok(key.indexOf("e.key==='r'||e.key==='R'") < key.indexOf('if(!live.length)return'));
});

test('Undo and Reset stay available after the last block falls', () => {
  const tower = read('tower.js');
  const key = tower.slice(tower.indexOf('function towerKey'), tower.indexOf('function towerLaunch'));
  assert.match(key, /if\(e\.key==='u'\|\|e\.key==='U'\)\{e\.preventDefault\(\);towerUndo\(\);return\}/);
  assert.match(key, /if\(e\.key==='r'\|\|e\.key==='R'\)\{e\.preventDefault\(\);towerReset\(\);return\}/);
  assert.ok(key.indexOf('towerUndo()') < key.indexOf('if(!live.length)return'));
  assert.ok(key.indexOf('towerReset()') < key.indexOf('if(!live.length)return'));
  const boss = byName.get('PhyslibColdAtoms.hasSum_log');
  const remaining = towerSample(nodes, boss.i);
  assert.equal(remaining.join(','), String(boss.i));
  assert.equal(towerCollapse(nodes, remaining, boss.i).join(','), String(boss.i));
});

test('Pull block uses the same hovered target as the preview and Read statement', () => {
  const graph = [
    { i: 0, name: 'A', kind: 'theorem', module: 'M', out: [], inc: [], depth: 2 },
    { i: 1, name: 'B', kind: 'theorem', module: 'M', out: [], inc: [], depth: 1 },
    { i: 2, name: 'C', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 3, name: 'D', kind: 'def', module: 'M', out: [], inc: [], depth: 0 }
  ];
  const link = (a, b) => { graph[a].out.push(graph[b]); graph[b].inc.push(graph[a]); };
  link(0, 1); link(0, 2); link(1, 3);
  const remaining = towerSample(graph, 0);
  assert.equal(remaining.join(','), '0,1,2,3');
  towerView.hover = 1;
  towerView.focus = 0;
  assert.equal(towerTarget(), 1);
  assert.equal(towerCollapse(graph, remaining, towerTarget()).includes(0), true);
  towerView.hover = -1;
  assert.equal(towerTarget(), 0);
  towerView.hover = 1;
  towerView.focus = 1;
  assert.equal(towerTarget(), 1);
});

test('flagship theorems are in the snapshot and raise a readable tower', () => {
  assert.equal(TOWER_FLAGSHIPS.length >= 6, true);
  const libs = new Set();
  for (const [name] of TOWER_FLAGSHIPS) {
    const boss = byName.get(name);
    assert.ok(boss, name);
    libs.add(boss.lib);
    const cone = towerCone(nodes, boss.i);
    const sample = towerSample(nodes, boss.i);
    assert.ok(cone.size >= 20, name + ' cone ' + cone.size);
    assert.ok(boss.depth >= 4, name + ' depth ' + boss.depth);
    assert.ok(cone.has(boss.i), name);
    assert.ok(sample.includes(boss.i), name);
    assert.ok(sample.length <= 42, name + ' sample ' + sample.length);
    assert.ok(sample.length >= Math.min(cone.size, 12) || cone.size < 12, name);
    for (const id of sample) {
      assert.equal(cone.has(id), true, name + ' kept a block outside the Lean cone');
      assert.equal(id === boss.i || towerDepends(nodes, boss.i, id), true, name + ' kept a non-dependency');
    }
  }
  assert.deepEqual([...libs].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
  assert.ok(TOWER_FLAGSHIPS.some(([name]) => name.includes('.GR.')), 'flagships include a general-relativity theorem');
  assert.match(read('tower.js'), /Search any theorem/);
  assert.match(read('app.js'), /data-tower-act="search"/);
  assert.match(read('tower.js'), /cone \$\{fmt\(towerCone\(nodes,n\.i\)\.size\)\} · depth/);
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
  for (const id of remaining) assert.equal(cone.has(id), true);
  const pulled = remaining.find(id => id !== boss.i && towerDepends(nodes, boss.i, id));
  const fallen = towerCollapse(nodes, remaining, pulled);
  for (const id of fallen) {
    assert.equal(id === pulled || towerDepends(nodes, id, pulled), true);
  }
  const outsider = nodes.find(n => !cone.has(n.i) && n.kind === 'theorem' && !remaining.includes(n.i));
  assert.equal(remaining.includes(outsider.i), false);
});

test('a dependency-free boss raises a tower of only itself', () => {
  const boss = byName.get('PhyslibColdAtoms.hasSum_log');
  assert.ok(boss);
  const remaining = towerSample(nodes, boss.i);
  assert.equal(remaining.join(','), String(boss.i));
});

test('sampled towers contain only the boss and its Lean dependencies', () => {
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
  assert.equal(remaining.join(','), '0,1,2,3');
  assert.equal(remaining.includes(4), false);
  assert.equal(towerCollapse(graph, remaining, 1).includes(0), true);
  const lost = remaining.filter(id => !towerCollapse(graph, remaining, 1).includes(id));
  assert.equal(lost.includes(0), false);
  assert.equal(lost.includes(2), true);
});
