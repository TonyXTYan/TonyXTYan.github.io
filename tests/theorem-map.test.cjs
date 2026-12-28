'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../lean/map');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const data = file => JSON.parse(read('data/' + file + '.json'));
const old = JSON.parse(read('data.json'));
const {nodes, modules, edges} = data('index');
const results = nodes.map(([name, lib, , m]) => ({name, module: modules[m], ext: lib >= 6}));
const index = new Map(results.map(({name}, i) => [name, i]));
const resolve = vm.runInNewContext(read('bookmarks.js') + '\nmapBookmark');
const bookmark = key => resolve(encodeURIComponent(key), index, results);
const libraryOf = i => old.libraries[old.areas[old.files[i][0]][0]];

test('the explorer loads scripts, styles and records from the Pages directory', () => {
  for (const [, file] of read('index.html').matchAll(/(?:script defer src|link rel="stylesheet" href)="([^"]+)"/g)) {
    assert.match(file, /^(?:vendor\/)?[\w.-]+$/);
    assert.ok(read(file).length);
  }
  assert.equal(data('positions').length, nodes.length);
  assert.equal(data('areas').length, modules.length);
  assert.equal(index.size, nodes.length);
  for (const [i, j] of edges) assert.ok(nodes[i] && nodes[j]);
  for (let i = 0; i < nodes.length; i += 180) {
    const records = data('records/' + i / 180);
    assert.equal(records.length, Math.min(180, nodes.length - i));
    for (const r of records) assert.match(r.path, /\.lean$/);
  }
});

test('every former result opens its declaration or its pinned historical source', () => {
  let retired = 0;
  old.names.forEach((suffix, i) => {
    const lib = libraryOf(old.file[i]);
    const name = lib.root + '.' + suffix;
    const target = bookmark(name);
    assert.ok(target, name);
    if (target.archive) {
      const file = old.files[old.file[i]][1].replaceAll('.', '/');
      assert.equal(target.archive.name, name);
      assert.equal(target.archive.url.split('#')[0],
        'https://github.com/TonyXTYan/' + lib.repo + '/blob/' + lib.commit + '/' + lib.root + '/' + file + '.lean');
      assert.match(target.archive.url, /#L\d+$/);
      retired++;
    } else {
      const expected = index.has(name) ? name : suffix === 'ContDiffAt.twiceDiffAt' ? suffix : 'PhyslibStatisticalMechanics.' + suffix;
      assert.equal(results[target.result]?.name, expected, name);
    }
  });
  assert.equal(retired, 12);
  assert.equal(resolve('%E0', index, results), undefined);
});

test('old library, subject and module bookmarks still select the corresponding results', () => {
  for (const lib of old.libraries) assert.ok(bookmark('library-' + lib.root).items.size);
  for (const [i, area] of old.areas) assert.ok(bookmark('area-' + old.libraries[i].root + '.' + area).items.size);
  old.files.forEach(([, file], i) => {
    const name = libraryOf(i).root + '.' + file;
    const target = bookmark('file-' + name);
    assert.ok(target?.items.size, name);
    for (const entry of target.items) assert.equal(entry.module, target.name);
  });
});
