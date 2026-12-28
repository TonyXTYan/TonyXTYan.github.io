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

function makeEl(id) {
  const node = {
    id, hidden: false, innerHTML: '', textContent: '', value: 'off', placeholder: '', title: '',
    disabled: false, dataset: {}, style: {}, clientWidth: 960, clientHeight: 560, scrollTop: 0,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    querySelector() { return makeEl(id + '-child'); },
    querySelectorAll() { return []; },
    addEventListener() {},
    focus() {},
    setPointerCapture() {},
    getContext() {
      return {
        setTransform() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
        fill() {}, save() {}, restore() {}, translate() {}, rotate() {}, rect() {}, clip() {},
        bezierCurveTo() {}, strokeRect() {}, ellipse() {},
        fillText() {}, measureText(text) { return { width: String(text).length * 7 }; }
      };
    },
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 560 }; },
    scrollIntoView() {},
    closest() { return null; }
  };
  return node;
}

const elements = new Map();
const el = id => {
  if (!elements.has(id)) elements.set(id, makeEl(id));
  return elements.get(id);
};

const nodes = graphFromSnapshot();
const byName = new Map(nodes.map(n => [n.name, n]));
const idx = new Map(nodes.map(n => [n.name, n.i]));
const context = {
  console, Set, Map, Math, Date, URLSearchParams,
  performance: { now: () => Date.now() },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame() {},
  setTimeout, clearTimeout,
  document: {
    getElementById: el,
    body: { classList: { contains() { return false; }, add() {}, remove() {} } }
  },
  window: { innerWidth: 1200, innerHeight: 800, devicePixelRatio: 1 },
  location: { hash: '#map/tower' },
  el, nodes, idx,
  state: { layout: 'tower', towerRoot: '', sel: -1 },
  motion: { media: { matches: true } },
  repos: data.repos || [{ name: 'Cold atoms' }, { name: 'Quantum mechanics' }, { name: 'Quantum optics' }, { name: 'Relativity' }, { name: 'Statistical mechanics' }, { name: 'Electromagnetism' }],
  fmt: v => Number(v).toLocaleString('en-AU'),
  esc: x => String(x ?? ''),
  short: n => String(n.name || '').split('.').pop(),
  dot: () => '',
  kindLabel: k => k,
  inspect() {},
  closeInspector() {},
  updateURL() {},
  showLayout() {},
  search() {},
  mapBookmark: vm.runInNewContext(read('bookmarks.js') + '\nmapBookmark'),
  pairs: JSON.parse(read('data/pairs.json'))
};
context.Matter = require('../lean/map/vendor/matter.min.js');
vm.runInNewContext(read('tower.js'), context);
const {
  TOWER_FLAGSHIPS, towerCone, towerDepends, towerSample, towerSampledDepth, towerLongestChain,
  towerDirectDeps, towerNontrivialDeps, towerAltChain, towerKeystones, towerDiamondStats, towerPairIndex,
  towerCollapse, towerImpactText, towerSampleLabel, towerResolveRoot,
  towerTarget, towerView, towerPlacements, towerHasseEdges, towerSetRoot, towerPull, towerUndo, towerReset,
  towerHide, towerShow, towerKey, towerChain, towerCanPull
} = context;

function screenCorners(block) {
  const p = context.towerScreen(block);
  const c = Math.cos(p.rot), s = Math.sin(p.rot), hw = p.w / 2, hh = p.h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => ({
    x: p.x + lx * c - ly * s,
    y: p.y + lx * s + ly * c
  }));
}

function screenPenetration(a, b) {
  const ca = screenCorners(a), cb = screenCorners(b), axes = [];
  for (const corners of [ca, cb]) {
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4];
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
      axes.push({ x: -dy / len, y: dx / len });
    }
  }
  let best = Infinity;
  for (const axis of axes) {
    let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
    for (const p of ca) { const d = p.x * axis.x + p.y * axis.y; amin = Math.min(amin, d); amax = Math.max(amax, d); }
    for (const p of cb) { const d = p.x * axis.x + p.y * axis.y; bmin = Math.min(bmin, d); bmax = Math.max(bmax, d); }
    const overlap = Math.min(amax, bmax) - Math.max(amin, bmin);
    if (overlap <= 0) return 0;
    best = Math.min(best, overlap);
  }
  return best;
}

function raise(name) {
  context.state.layout = 'tower';
  context.state.towerRoot = '';
  context.location.hash = '#map/tower?root=' + encodeURIComponent(name);
  towerSetRoot(name, false, true);
}

test('the map page loads the tower module beside the existing views', () => {
  const html = read('index.html');
  const tower = read('tower.js');
  assert.match(html, /src="vendor\/matter\.min\.js"/);
  assert.match(html, /src="tower\.js"/);
  assert.ok(html.indexOf('vendor/matter.min.js') < html.indexOf('tower.js'));
  assert.match(html, /id="towercanvas"/);
  assert.match(html, /Enter or P pulls the focused block/);
  assert.match(read('proofs.js'), /\['tower','Tower'\]/);
  assert.match(read('app.js'), /state\.layout==='tower'/);
  assert.match(read('app.js'), /towerHide\(\)/);
  assert.match(tower, /Click a block to pull it/);
  assert.match(tower, /towerPull\(id\)/);
  assert.match(tower, /Read statement/);
  assert.match(read('app.js'), /Search any theorem/);
  assert.match(tower, /function towerTarget\(\)/);
  assert.match(tower, /act==='inspect'\)\{const id=towerTarget\(\)/);
  assert.match(tower, /act==='pull'\)\{if\(towerCanPull\(\)\)towerPull\(towerTarget\(\)\)\}/);
  assert.doesNotMatch(tower, /Keep the boss|One-pull max|data-tower-mode|Reveal|towerGuestIds|towerIsGuest/);
  assert.doesNotMatch(tower, /yaw|pitch|popup|towerRootName/);
  const key = tower.slice(tower.indexOf('function towerKey(e)'), tower.indexOf('function towerLaunch'));
  assert.ok(key.indexOf("e.key==='u'||e.key==='U'") < key.indexOf('if(!live.length)return'));
  assert.ok(key.indexOf("e.key==='r'||e.key==='R'") < key.indexOf('if(!live.length)return'));
  assert.match(key, /e\.ctrlKey\|\|e\.metaKey\|\|e\.altKey/);
  assert.match(read('style.css'), /#board\.tower-mode #stage \{ min-height:180px/);
  assert.doesNotMatch(read('style.css'), /#board\.tower-mode #stage \{ height:clamp\(360px,46vh,560px\) !important/);
});

test('Undo and Reset stay available after the last block falls', () => {
  const tower = read('tower.js');
  const key = tower.slice(tower.indexOf('function towerKey(e)'), tower.indexOf('function towerLaunch'));
  assert.match(key, /if\(e\.key==='u'\|\|e\.key==='U'\)\{e\.preventDefault\(\);towerUndo\(\);return\}/);
  assert.match(key, /if\(e\.key==='r'\|\|e\.key==='R'\)\{e\.preventDefault\(\);towerReset\(\);return\}/);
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
    const stats = towerDiamondStats(nodes, boss.i);
    assert.ok(cone.size >= 20, name + ' cone ' + cone.size);
    assert.ok(boss.depth >= 4, name + ' depth ' + boss.depth);
    assert.ok(stats.cyclo >= 50, name + ' diamonds ' + stats.cyclo);
    assert.ok(stats.conv >= 15, name + ' convergence ' + stats.conv);
    assert.ok(stats.multipath >= 15, name + ' multipath ' + stats.multipath);
    assert.ok(cone.has(boss.i), name);
    assert.ok(sample.includes(boss.i), name);
    assert.ok(sample.length <= Math.max(32, Math.min(cone.size, 32)), name + ' sample ' + sample.length);
    assert.ok(sample.length >= Math.min(cone.size, 24) || cone.size < 24, name + ' sample ' + sample.length);
    for (const id of sample) {
      assert.equal(cone.has(id), true, name + ' kept a block outside the Lean cone');
      assert.equal(id === boss.i || towerDepends(nodes, boss.i, id), true, name + ' kept a non-dependency');
    }
    const branches = towerNontrivialDeps(nodes, boss.i).filter(id => sample.includes(id));
    assert.ok(branches.length >= 1 || towerDirectDeps(nodes, boss.i).length === 0, name + ' kept no direct branch');
    const keys = towerKeystones(nodes, boss.i, 10).filter(id => sample.includes(id));
    assert.ok(keys.length >= 1, name + ' kept no shared keystone');
  }
  assert.deepEqual([...libs].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
  assert.ok(TOWER_FLAGSHIPS.some(([name]) => name.includes('.GR.')), 'flagships include a general-relativity theorem');
  assert.ok(TOWER_FLAGSHIPS.some(([name]) => towerPairIndex(name) >= 0), 'flagships include a theorem with an alternative proof');
  assert.equal(towerPairIndex('PhyslibStatisticalMechanics.IsDiscrete.entropy_le') >= 0, true);
  assert.match(read('tower.js'), /Search any theorem/);
  assert.match(read('app.js'), /data-tower-act="search"/);
  assert.match(read('tower.js'), /diamonds \$\{fmt\(stats\.cyclo\)\}/);
});

test('depth-band sampling keeps the boss chain and every depth of a deep flagship', () => {
  const boss = byName.get('PhyslibColdAtoms.DiluteGas.dilute_gas_energy');
  const cone = towerCone(nodes, boss.i);
  const sample = towerSample(nodes, boss.i);
  assert.ok(cone.size > 42);
  assert.ok(sample.length >= 24 && sample.length <= 32);
  const depths = towerSampledDepth(nodes, sample);
  const maxD = Math.max(...sample.map(id => depths.get(id) || 0));
  for (let d = 0; d <= maxD; d++) assert.equal([...depths.values()].includes(d), true, 'missing sampled depth ' + d);
  assert.equal(sample.includes(boss.i), true);
  const fermi = byName.get('PhyslibQuantumMechanics.ManyParticles.Fock.tendsto_g2_fermi');
  const fermiSample = towerSample(nodes, fermi.i);
  assert.ok(fermiSample.length >= 24 && fermiSample.length <= 32);
  assert.equal(fermiSample.includes(fermi.i), true);
  assert.equal(towerSampleLabel(30, 329), 'Showing 30 of 329 results');
});

test('sampled diamond-rich towers keep converging branches and shared keystones', () => {
  const boss = byName.get('PhyslibColdAtoms.DiluteGas.tendsto_trapGround');
  const sample = towerSample(nodes, boss.i);
  const stats = towerDiamondStats(nodes, boss.i);
  assert.ok(stats.cyclo > 1000);
  assert.ok(stats.conv > 100);
  const keys = towerKeystones(nodes, boss.i, 10);
  assert.ok(keys.length >= 4);
  assert.ok(keys.some(id => sample.includes(id)), 'sampled tower kept no shared keystone');
  const branches = towerNontrivialDeps(nodes, boss.i).filter(id => sample.includes(id));
  assert.ok(branches.length >= 1, 'sampled tower kept only one direct branch');
  const shared = sample.find(id => id !== boss.i && towerKeystones(nodes, boss.i, 20).includes(id));
  const single = sample.find(id => id !== boss.i && !keys.includes(id) && towerCollapse(nodes, sample, id).length === 1);
  if (shared != null && single != null) {
    assert.ok(towerCollapse(nodes, sample, shared).length > towerCollapse(nodes, sample, single).length);
  }
});

test('layout keeps lower depths underneath and uses readable block sizes', () => {
  const boss = byName.get('PhyslibColdAtoms.DiluteGas.dilute_gas_energy');
  const sample = towerSample(nodes, boss.i);
  towerView.boss = boss.i;
  towerView.w = 960;
  towerView.perRow = 0;
  const placed = towerPlacements(sample);
  const depths = towerSampledDepth(nodes, sample);
  const bossBlock = placed.blocks.find(b => b.id === boss.i);
  assert.ok(bossBlock);
  assert.ok(bossBlock.h >= 32);
  for (const block of placed.blocks) {
    assert.ok(block.h >= 32, nodes[block.id].name + ' height ' + block.h);
    assert.ok(block.w >= 88, nodes[block.id].name + ' width ' + block.w);
    if (block.id !== boss.i) assert.ok(block.y <= bossBlock.y, nodes[block.id].name + ' sits above the boss');
  }
  for (const upper of placed.blocks) {
    for (const lower of placed.blocks) {
      if (upper.id === lower.id) continue;
      const overlap = Math.abs(upper.x - lower.x) < (upper.w + lower.w) / 2 - 0.5;
      const flush = Math.abs((upper.y - upper.h / 2) - (lower.y + lower.h / 2)) < 0.6;
      if (overlap && flush) assert.ok(upper.y > lower.y, nodes[upper.id].name + ' should sit above ' + nodes[lower.id].name);
    }
  }
  const fewer = towerPlacements(sample.slice(0, 20));
  assert.ok(fewer.blocks.every(b => b.w >= 88 && b.h >= 32));
});

test('layout stays honest to Hasse supports and never rests a block on an unrelated neighbour', () => {
  const graph = [
    { i: 0, name: 'Boss', kind: 'theorem', module: 'M', out: [], inc: [], depth: 3 },
    { i: 1, name: 'Left', kind: 'theorem', module: 'M', out: [], inc: [], depth: 2 },
    { i: 2, name: 'Right', kind: 'theorem', module: 'M', out: [], inc: [], depth: 2 },
    { i: 3, name: 'Keystone', kind: 'theorem', module: 'M', out: [], inc: [], depth: 1 },
    { i: 4, name: 'Leaf', kind: 'def', module: 'M', out: [], inc: [], depth: 0 },
    { i: 5, name: 'Other', kind: 'def', module: 'M', out: [], inc: [], depth: 0 }
  ];
  const link = (a, b) => { graph[a].out.push(graph[b]); graph[b].inc.push(graph[a]); };
  link(0, 1); link(0, 2); link(1, 3); link(2, 3); link(3, 4); link(2, 5);
  const ids = [0, 1, 2, 3, 4, 5];
  const edges = towerHasseEdges(graph, ids).map(e => e.user + '>' + e.used).sort();
  assert.equal(edges.join(','), '0>1,0>2,1>3,2>3,2>5,3>4');
  assert.equal(edges.includes('0>3'), false);
  towerView.boss = 0;
  towerView.w = 960;
  const snapshot = context.nodes;
  context.nodes = graph;
  const placed = towerPlacements(ids);
  context.nodes = snapshot;
  const byId = new Map(placed.blocks.map(b => [b.id, b]));
  for (const upper of placed.blocks) {
    for (const lower of placed.blocks) {
      if (upper.id === lower.id || upper.y <= lower.y) continue;
      const overlap = Math.abs(upper.x - lower.x) < (upper.w + lower.w) / 2 - 1;
      const flush = Math.abs((upper.y - upper.h / 2) - (lower.y + lower.h / 2)) < 2;
      if (overlap && flush) assert.equal(towerDepends(graph, upper.id, lower.id), true, graph[upper.id].name + ' rests on unrelated ' + graph[lower.id].name);
    }
  }
  for (const edge of towerHasseEdges(graph, ids)) {
    const user = byId.get(edge.user), used = byId.get(edge.used);
    if (user && used) assert.ok(user.y + user.h / 2 > used.y + used.h / 2, graph[edge.user].name + ' should rise above ' + graph[edge.used].name);
  }
  const boss = byName.get('PhyslibQuantumOptics.chsh_bragg');
  const sample = towerSample(nodes, boss.i);
  towerView.boss = boss.i;
  const live = towerPlacements(sample);
  for (const upper of live.blocks) {
    for (const lower of live.blocks) {
      if (upper.id === lower.id || upper.y <= lower.y) continue;
      const overlap = Math.abs(upper.x - lower.x) < (upper.w + lower.w) / 2 - 1;
      const flush = Math.abs((upper.y - upper.h / 2) - (lower.y + lower.h / 2)) < 2;
      if (overlap && flush) assert.equal(towerDepends(nodes, upper.id, lower.id), true, nodes[upper.id].name + ' rests on unrelated ' + nodes[lower.id].name);
    }
  }
  const liveEdges = towerHasseEdges(nodes, sample);
  assert.ok(liveEdges.length >= 1);
  for (const edge of liveEdges) {
    assert.equal(towerDepends(nodes, edge.user, edge.used), true);
    for (const mid of sample) {
      if (mid === edge.user || mid === edge.used) continue;
      assert.equal(towerDepends(nodes, edge.user, mid) && towerDepends(nodes, mid, edge.used), false);
    }
  }
});

test('flagship towers are flush wooden stacks with only real Lean contacts', () => {
  const flush = (upper, lower) => {
    const overlap = Math.abs(upper.x - lower.x) < (upper.w + lower.w) / 2 - 0.5;
    const seam = Math.abs((upper.y - upper.h / 2) - (lower.y + lower.h / 2)) < 0.6;
    return overlap && seam;
  };
  for (const [name] of TOWER_FLAGSHIPS) {
    const boss = byName.get(name);
    const sample = towerSample(nodes, boss.i);
    towerView.boss = boss.i;
    towerView.w = 960;
    const placed = towerPlacements(sample);
    assert.equal(placed.blocks.length, sample.length, name + ' dropped a sampled block');
    for (let i = 0; i < placed.blocks.length; i++) {
      for (let j = i + 1; j < placed.blocks.length; j++) {
        const a = placed.blocks[i], b = placed.blocks[j];
        const overlap = Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.5 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 0.5;
        assert.equal(overlap, false, name + ' overlapped ' + nodes[a.id].name + ' and ' + nodes[b.id].name);
      }
    }
    const ground = Math.min(...placed.blocks.map(b => b.y - b.h / 2));
    let fanIn = 0, fanOut = 0;
    const carried = new Map();
    for (const upper of placed.blocks) {
      let supported = Math.abs((upper.y - upper.h / 2) - ground) < 0.6;
      let seats = 0;
      for (const lower of placed.blocks) {
        if (upper.id === lower.id || !flush(upper, lower)) continue;
        seats++;
        carried.set(lower.id, (carried.get(lower.id) || 0) + 1);
        assert.equal(towerDepends(nodes, upper.id, lower.id), true, name + ': ' + nodes[upper.id].name + ' rests on unrelated ' + nodes[lower.id].name);
        supported = true;
      }
      if (seats >= 2) fanIn++;
      assert.equal(supported, true, name + ': ' + nodes[upper.id].name + ' is floating');
    }
    for (const n of carried.values()) if (n >= 2) fanOut++;
    assert.ok(fanIn >= 1 || fanOut >= 1, name + ' has no multi-path contact');
    const up = new Map(placed.blocks.map(b => [b.id, []]));
    for (const lower of placed.blocks) {
      for (const upper of placed.blocks) {
        if (upper.id !== lower.id && flush(upper, lower)) up.get(lower.id).push(upper.id);
      }
      if (lower.id !== boss.i) assert.ok(up.get(lower.id).length >= 1, name + ': ' + nodes[lower.id].name + ' has nothing resting on it');
    }
    const reachesBoss = id => {
      const seen = new Set([id]), todo = [id];
      while (todo.length) {
        const cur = todo.pop();
        if (cur === boss.i) return true;
        for (const next of up.get(cur) || []) if (!seen.has(next)) { seen.add(next); todo.push(next); }
      }
      return false;
    };
    for (const block of placed.blocks) assert.equal(reachesBoss(block.id), true, name + ': ' + nodes[block.id].name + ' is not connected up to the boss');
  }
  assert.doesNotMatch(read('tower.js'), /towerDrawStruts|bezierCurveTo/);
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
  assert.ok(remaining.length >= 15);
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

test('surviving blocks keep their rigid pose after a pull, and Undo restores it', () => {
  const name = 'PhyslibQuantumOptics.chsh_bragg';
  raise(name);
  const before = new Map(towerView.blocks.map(b => [b.id, { x: b.x, y: b.y, w: b.w, h: b.h }]));
  const support = towerView.remaining.find(id => id !== towerView.boss && towerDepends(nodes, towerView.boss, id));
  const fallen = new Set(towerCollapse(nodes, towerView.remaining, support));
  towerPull(support);
  for (const id of towerView.remaining) {
    const prev = before.get(id);
    const block = towerView.blocks.find(b => b.id === id);
    assert.ok(prev && block, nodes[id].name);
    assert.equal(block.x, prev.x, nodes[id].name + ' moved sideways');
    assert.equal(block.y, prev.y, nodes[id].name + ' changed height');
    assert.equal(block.w, prev.w, nodes[id].name + ' changed width');
    assert.equal(block.h, prev.h, nodes[id].name + ' changed height size');
  }
  for (const id of fallen) assert.equal(towerView.blocks.some(b => b.id === id), false);
  assert.doesNotMatch(read('tower.js').slice(read('tower.js').indexOf('function towerBeginSettle'), read('tower.js').indexOf('function towerFinishPull')), /towerPlacements/);
  towerUndo();
  for (const [id, prev] of before) {
    const block = towerView.blocks.find(b => b.id === id);
    assert.ok(block, nodes[id].name + ' missing after undo');
    assert.equal(block.x, prev.x);
    assert.equal(block.y, prev.y);
    assert.equal(block.w, prev.w);
    assert.equal(block.h, prev.h);
  }
  towerPull(support);
  towerReset();
  for (const [id, prev] of before) {
    const block = towerView.blocks.find(b => b.id === id);
    assert.equal(block.x, prev.x);
    assert.equal(block.y, prev.y);
    assert.equal(block.w, prev.w);
    assert.equal(block.h, prev.h);
  }
});

test('broken blocks pop forward, shatter on the floor, and leave survivors fixed', () => {
  const previous = context.motion.media.matches;
  const motionField = context.el('motion');
  const previousMotion = motionField.value;
  context.motion.media.matches = false;
  motionField.value = 'on';
  const cases = [
    ['PhyslibQuantumOptics.chsh_bragg', 'outAmp'],
    ['PhyslibColdAtoms.DiluteGas.tendsto_trapGround', 'atomDensity_gasWave_le']
  ];
  try {
    for (const [root, shortName] of cases) {
      raise(root);
      towerView.w = 1176;
      towerView.h = 640;
      towerView.zoom = 1;
      towerView.fitWidth = 0;
      context.towerLayout();
      const pull = towerView.blocks.find(b => nodes[b.id].name.split('.').pop() === shortName);
      assert.ok(pull, shortName);
      const fallen = new Set(towerCollapse(nodes, towerView.remaining, pull.id));
      const before = new Map(towerView.blocks.filter(b => !fallen.has(b.id)).map(b => [b.id, {x: b.x, y: b.y, w: b.w, h: b.h}]));
      towerPull(pull.id);
      assert.equal(towerView.anim?.phase, 'out');
      const startX = pull.ox;
      let travelled = 0;
      let popped = false;
      let rose = false;
      let hitFloor = false;
      let shattered = false;
      let gen2 = false;
      let dust = false;
      let dustFell = false;
      let gen1Bounce = false;
      const shatteredIds = new Set();
      const startY = new Map();
      for (let frame = 0; frame < 360; frame++) {
        context.towerStep(1 / 60, frame * 16);
        travelled = Math.max(travelled, Math.hypot(pull.x - startX, pull.y - pull.oy));
        towerView.w = 1176;
        towerView.zoom = 1;
        if (towerView.anim) {
          for (const [id, pose] of before) {
            const block = towerView.blocks.find(b => b.id === id && b.state === 'stack');
            assert.ok(block, nodes[id].name + ' survivor disappeared');
            assert.equal(block.x, pose.x);
            assert.equal(block.y, pose.y);
            assert.equal(block.w, pose.w);
            assert.equal(block.h, pose.h);
          }
        }
        for (const block of towerView.blocks) {
          if (block.state === 'debris') {
            popped = true;
            const screenY = context.towerScreen(block).y;
            if (!startY.has(block)) startY.set(block, screenY);
            if (screenY < startY.get(block) - 18) rose = true;
            const floorY = Math.max(...screenCorners(block).map(p => p.y));
            if (floorY >= towerView.h - 22) hitFloor = true;
            assert.ok(screenY > -40, nodes[block.id].name + ' left the top of the stage');
          }
          if (block.state === 'shard' && block.gen === 1 && block.parentKey != null) shatteredIds.add(block.parentKey);
          if (block.state === 'shard') {
            shattered = true;
            hitFloor = true;
            if ((block.gen || 1) >= 2) gen2 = true;
            if (block.gen === 1 && block.body && block.body.velocity.y < 0) gen1Bounce = true;
            assert.ok(Array.isArray(block.poly) && block.poly.length >= 4, 'shard is not a jagged seam polygon');
          }
          if (block.state === 'dust') {
            dust = true;
            if (block.vy < 0) dustFell = true;
          }
        }
        if (!towerView.anim) break;
      }
      assert.ok(travelled > 24, shortName + ' pull-out was too short to see');
      assert.ok(popped, shortName + ' broken blocks never detached');
      assert.ok(rose, shortName + ' broken blocks never arced upward');
      assert.ok(hitFloor, shortName + ' broken blocks never reached the floor');
      assert.ok(shattered, shortName + ' floor impact never spawned wooden fragments');
      assert.ok(gen2, shortName + ' shards never split into smaller splinters');
      assert.ok(dust, shortName + ' splinters never crumbled into dust');
      assert.ok(gen1Bounce, shortName + ' gen-1 shards never hopped upward');
      assert.ok(dustFell, shortName + ' dust never fell downward');
      assert.equal(shatteredIds.size, fallen.size, shortName + ' did not shatter every broken block');
      assert.equal(towerView.anim, null);
      assert.equal(towerView.blocks.some(b => b.state === 'debris' || b.state === 'shard' || b.state === 'dust' || b.state === 'wait'), false);
      assert.equal(towerView.remaining.length, before.size);
    }
  } finally {
    context.motion.media.matches = previous;
    motionField.value = previousMotion;
    towerReset();
  }
});

test('Undo and Reset restore remaining blocks, clear impact, and rebuild the chain', () => {
  const name = 'PhyslibQuantumOptics.hom_visibility';
  raise(name);
  const original = towerView.remaining.slice();
  const support = original.find(id => id !== towerView.boss && towerDepends(nodes, towerView.boss, id));
  towerPull(support);
  assert.ok(towerView.remaining.length < original.length);
  assert.equal(towerView.history.length, 1);
  assert.ok(towerView.impact);
  towerUndo();
  assert.equal(towerView.remaining.join(','), original.join(','));
  assert.equal(towerView.history.length, 0);
  assert.equal(towerView.impact, '');
  assert.ok(towerView.chain.size >= 1);
  towerPull(support);
  towerReset();
  assert.equal(towerView.remaining.join(','), original.join(','));
  assert.equal(towerView.history.length, 0);
  assert.equal(towerView.focus, towerView.boss);
  assert.ok(towerView.chain.has(towerView.boss));
});

test('hiding the tower mid-pull commits the collapse instead of freezing debris', () => {
  const name = 'PhyslibQuantumOptics.hom_visibility';
  raise(name);
  const support = towerView.remaining.find(id => id !== towerView.boss && towerDepends(nodes, towerView.boss, id));
  const fallen = towerCollapse(nodes, towerView.remaining, support);
  towerView.history.push({ remaining: towerView.remaining.slice(), fallen: towerView.fallen.slice() });
  towerView.anim = { kind: 'pull', id: support, fallen, t: 40, dur: 280, phase: 'out' };
  towerHide();
  assert.equal(towerView.anim, null);
  assert.equal(towerView.remaining.includes(support), false);
  for (const id of fallen) assert.equal(towerView.remaining.includes(id), false);
  assert.equal(towerView.history.length, 1);
});

test('returning to the same tower root preserves remaining blocks and undo history', () => {
  const name = 'PhyslibQuantumOptics.hom_visibility';
  raise(name);
  const support = towerView.remaining.find(id => id !== towerView.boss && towerDepends(nodes, towerView.boss, id));
  towerPull(support);
  const remaining = towerView.remaining.slice();
  const history = towerView.history.length;
  context.state.layout = 'grid';
  towerHide();
  context.state.layout = 'tower';
  context.location.hash = '#map/tower?root=' + encodeURIComponent(name);
  towerShow();
  assert.equal(towerView.remaining.join(','), remaining.join(','));
  assert.equal(towerView.history.length, history);
  towerSetRoot(name);
  assert.equal(towerView.remaining.join(','), remaining.join(','));
  assert.equal(towerView.history.length, history);
});

test('modifier keys do not undo, reset, or pull, and unknown roots resolve or clear', () => {
  const name = 'PhyslibQuantumOptics.hom_visibility';
  raise(name);
  const support = towerView.remaining.find(id => id !== towerView.boss && towerDepends(nodes, towerView.boss, id));
  towerPull(support);
  const remaining = towerView.remaining.slice();
  const history = towerView.history.length;
  towerKey({ key: 'u', ctrlKey: true, preventDefault() {} });
  towerKey({ key: 'r', metaKey: true, preventDefault() {} });
  towerKey({ key: 'p', altKey: true, preventDefault() {} });
  towerKey({ key: 'Enter', repeat: true, preventDefault() {} });
  assert.equal(towerView.remaining.join(','), remaining.join(','));
  assert.equal(towerView.history.length, history);
  towerView.focus = -1;
  towerView.hover = -1;
  towerKey({ key: 'Enter', preventDefault() { throw new Error('pulled with nothing selected'); } });
  assert.equal(towerView.remaining.join(','), remaining.join(','));
  assert.equal(towerResolveRoot('PhyslibColdAtoms.ContDiffAt.twiceDiffAt'), 'ContDiffAt.twiceDiffAt');
  assert.equal(towerResolveRoot('Definitely.Not.A.Theorem'), '');
  towerSetRoot('Definitely.Not.A.Theorem', false, true);
  assert.equal(towerView.boss, -1);
  assert.equal(towerView.missingRoot, 'Definitely.Not.A.Theorem');
  towerSetRoot('', false, true);
  assert.equal(towerView.missingRoot, 'Definitely.Not.A.Theorem');
});

function uniqueBlockIds() {
  const ids = towerView.blocks.map(b => b.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate block ids: ' + ids.join(','));
  assert.equal(towerView.blocks.length, towerView.remaining.length);
}

test('Reset then a pull never draws a theorem twice', () => {
  raise('PhyslibQuantumOptics.chsh_bragg');
  towerReset();
  const splitter = towerView.remaining.find(id => nodes[id].name.split('.').pop() === 'BeamSplitter');
  assert.ok(splitter != null);
  towerPull(splitter);
  uniqueBlockIds();
});

test('pulling the boss and resizing keeps one block per remaining theorem', () => {
  raise('PhyslibQuantumMechanics.Entropy.entropy_le');
  const boss = towerView.boss;
  towerPull(boss);
  const before = towerView.blocks.filter(b => b.state === 'stack').map(b => ({id: b.id, x: b.x, y: b.y}));
  towerView.resize();
  uniqueBlockIds();
  for (const pose of before) {
    const block = towerView.blocks.find(b => b.id === pose.id && b.state === 'stack');
    assert.ok(block, nodes[pose.id].name);
    assert.equal(block.x, pose.x);
    assert.equal(block.y, pose.y);
  }
});

test('collapse keeps the stage height steady and reports the drop immediately', () => {
  const previous = context.motion.media.matches;
  const motionField = context.el('motion');
  const previousMotion = motionField.value;
  context.motion.media.matches = false;
  motionField.value = 'on';
  try {
    raise('PhyslibQuantumOptics.chsh_bragg');
    towerView.resize();
    const height = towerView.h;
    const pull = towerView.blocks.find(b => nodes[b.id].name.split('.').pop() === 'outAmp');
    towerPull(pull.id);
    assert.match(context.towerStatus(), /^Dropping \d+ blocks/);
    for (let frame = 0; frame < 30; frame++) context.towerStep(1 / 60, frame * 16);
    assert.equal(towerView.h, height);
    towerUndo();
    assert.equal(towerView.h, height);
    towerPull(pull.id);
    for (let frame = 0; frame < 30; frame++) context.towerStep(1 / 60, frame * 16);
    towerReset();
    towerView.resize();
    assert.equal(towerView.h, height);
  } finally {
    context.motion.media.matches = previous;
    motionField.value = previousMotion;
    towerReset();
  }
});

test('Fit updates the zoom label after a zoom-in', () => {
  raise('PhyslibQuantumOptics.chsh_bragg');
  towerView.zoomBy(1.25);
  towerView.fit();
  assert.equal(context.el('zoom').textContent, Math.round(towerView.zoom * 100) + '%');
});

test('dragging a block stays inside its clearance and does not overlap neighbours', () => {
  raise('PhyslibQuantumOptics.chsh_bragg');
  towerView.w = 1176;
  towerView.h = 640;
  towerView.zoom = 1;
  context.towerLayout();
  const block = towerView.blocks.find(b => nodes[b.id].name.split('.').pop() === 'outAmp');
  const p = context.towerScreen(block);
  context.towerPointerDown({button: 0, pointerId: 1, pointerType: 'mouse', clientX: p.x, clientY: p.y});
  context.towerPointerMove({clientX: p.x + 80, clientY: p.y, pointerId: 1});
  assert.ok(Math.abs(block.x - block.ox) <= 12.01);
  for (const other of towerView.blocks) {
    if (other.id === block.id) continue;
    const depth = screenPenetration(block, other);
    assert.ok(depth < 1, nodes[block.id].name + ' overlapped ' + nodes[other.id].name);
  }
  context.towerPointerCancel();
});

test('jagged seams tile a wooden block and keep child shards on the parent', () => {
  const area = poly => {
    let sum = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return Math.abs(sum) / 2;
  };
  const inside = (poly, x, y) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1e-9) + a.x) hit = !hit;
    }
    return hit;
  };
  for (const [w, h, count] of [[240, 28, 4], [160, 28, 3], [80, 28, 2], [28, 80, 2]]) {
    const vertical = w >= h;
    const polys = context.towerFracturePolys(w, h, 17, count, vertical);
    assert.equal(polys.length, count);
    const total = polys.reduce((sum, poly) => sum + area(poly), 0);
    assert.ok(Math.abs(total - w * h) < 1, 'seam pieces left a gap or overlap: ' + total + ' vs ' + (w * h));
    for (const poly of polys) {
      assert.ok(poly.length >= 4, 'seam piece is not jagged');
      assert.ok(area(poly) > 8, 'seam piece collapsed into a needle');
    }
    for (let x = -w / 2 + 1; x < w / 2; x += 3) {
      for (let y = -h / 2 + 1; y < h / 2; y += 3) {
        const hits = polys.filter(poly => inside(poly, x, y)).length;
        assert.ok(hits <= 1, 'seam pieces overlapped at ' + x + ',' + y);
      }
    }
  }
  const parent = context.towerFracturePolys(160, 28, 21, 3, true)[1];
  const halves = context.towerSplitPoly(parent, true, 9);
  assert.equal(halves.length, 2);
  assert.ok(Math.abs(halves.reduce((sum, poly) => sum + area(poly), 0) - area(parent)) < 2);
});

test('hover chains walk omitted nodes and Pull stays disabled for blocks that already fell', () => {
  const name = 'PhyslibColdAtoms.DiluteGas.dilute_gas_energy';
  raise(name);
  const sample = towerView.remaining.slice();
  const omitted = [...towerCone(nodes, towerView.boss)].find(id => !sample.includes(id));
  assert.ok(omitted != null);
  const visible = sample.find(id => id !== towerView.boss && towerDepends(nodes, id, omitted));
  if (visible != null) {
    towerView.remaining = sample;
    const chain = towerChain(visible);
    assert.equal(chain.has(visible), true);
  }
  const support = sample.find(id => id !== towerView.boss);
  towerPull(support);
  towerView.hover = support;
  towerView.focus = support;
  assert.equal(towerCanPull(support), false);
});
