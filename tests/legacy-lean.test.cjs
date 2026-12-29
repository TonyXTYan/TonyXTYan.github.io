const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const [suffix, target] of [['', ''], ['map/', 'explorer/']]) {
  test('Preserve saved links under /lean/' + suffix, () => {
    const html = fs.readFileSync(path.join(__dirname, '../lean', suffix, 'index.html'), 'utf8');
    const to = '/physlib_Extensions/' + target;
    assert.ok(html.includes('href="' + to + '"'));
    assert.ok(html.includes('rel="canonical" href="https://tonyxtyan.github.io' + to + '"'));
    assert.ok(html.includes('http-equiv="refresh" content="0; url=' + to + '"'));
    const script = html.match(/<script>(.*?)<\/script>/s)[1];
    let url;
    const location = {search: '?theme=light', hash: '#map/foundations', replace: value => { url = value; }};
    vm.runInNewContext(script, {location});
    assert.equal(url, to + location.search + location.hash);
  });
}

test('The portfolio links to the project and advertises its sitemap', () => {
  const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
  const home = read('index.html');
  assert.ok(home.includes('href="/physlib_Extensions/"'));
  assert.ok(home.includes('href="/physlib_Extensions/explorer/"'));
  assert.ok(!home.includes('href="/lean/'));
  assert.ok(read('robots.txt').includes('Sitemap: https://tonyxtyan.github.io/physlib_Extensions/sitemap.xml'));
  assert.ok(!read('sitemap.xml').includes('/lean/'));
});
