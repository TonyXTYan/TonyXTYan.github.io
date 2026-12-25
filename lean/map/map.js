'use strict';
{
  const $ = id => document.getElementById(id);
  const KIND = {t: 'theorem', d: 'definition', s: 'structure', i: 'instance', a: 'axiom'};
  const SHADES = [[100, '#1b2a63', '100 or more'], [10, '#4f66a3', '10 to 99'], [1, '#8c9cc4', '1 to 9'], [0, '#c0c8da', 'none']];
  const FADED = '#e4e6eb', BELOW = '#1d4ed8', ABOVE = '#c2410c';
  let D, uses, users, results, members, shape = null, picked = null, cursor = -1;

  // ---- Small helpers. Everything from the data goes in as text, never as HTML.

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k in node ? node[k] = v : node.setAttribute(k, v);
    node.append(...children.flat().filter(c => c != null));
    return node;
  }
  const count = (n, one, many = one + 's') => `${n.toLocaleString('en-AU')} ${n === 1 ? one : many}`;

  /** `code` and **bold** of a docstring; links keep only their words. */
  function prose(text) {
    const out = [];
    for (const part of text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').split(/(`[^`]+`|\*\*.+?\*\*)/)) {
      if (/^`.+`$/.test(part)) out.push(el('code', {}, part.slice(1, -1)));
      else if (/^\*\*.+\*\*$/s.test(part)) out.push(el('b', {}, ...prose(part.slice(2, -2))));
      else if (part) out.push(part);
    }
    return out;
  }
  const plain = text => text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\*\*|`/g, '');

  const libOf = n => D.libraries[D.areas[D.files[D.file[n]][0]][0]];
  const full = n => `${libOf(n).root}.${D.names[n]}`;
  const libOfFile = f => D.libraries[D.areas[D.files[f][0]][0]];
  const hashOf = {
    result: n => '#' + encodeURIComponent(full(n)),
    file: f => `#file-${libOfFile(f).root}.${D.files[f][1]}`,
    area: a => `#area-${D.libraries[D.areas[a][0]].root}.${D.areas[a][1]}`,
    library: l => `#library-${D.libraries[l].root}`,
  };
  const link = (type, i, text) => el('a', {href: hashOf[type](i)}, text);
  const page = f => `https://tonyxtyan.github.io/${libOfFile(f).repo}/${libOfFile(f).root}/${D.files[f][1].replaceAll('.', '/')}.html`;
  const longName = n => D.names[n].split(/(?<=[._])/).flatMap((s, i) => i ? [el('wbr'), s] : [s]);

  /** The words for a result: its summary if it has one, with its Lean name under it. */
  function entry(n) {
    const name = el('a', {href: hashOf.result(n)}, el('code', {}, longName(n)));
    const kind = D.kinds[n] === 't' ? null : el('span', {className: 'soft'}, ` ${KIND[D.kinds[n]]}`);
    return D.summaries[n] ? [...prose(D.summaries[n]), el('br'), name, kind] : [name, kind];
  }

  function reach(seeds, next) {
    const seen = new Uint8Array(D.names.length), queue = [...seeds];
    for (const s of seeds) seen[s] = 1;
    for (let i = 0; i < queue.length; i++) for (const m of next[queue[i]]) if (!seen[m]) { seen[m] = 1; queue.push(m); }
    for (const s of seeds) seen[s] = 0;
    return seen;
  }
  const total = marks => marks.reduce((a, b) => a + b, 0);

  // ---- The map

  const canvas = $('dots'), ctx = canvas.getContext('2d');

  /** How many dots wide each step is. The early steps hold most results, so they get more room, shared out one dot
      at a time to whichever step then makes the lanes flatter. */
  function widths(steps, room) {
    const lanes = D.areas.map((_, a) => { const c = new Array(steps).fill(0); for (const n of members.area[a]) c[D.depth[n]]++; return c; });
    const wide = new Array(steps).fill(1), power = 6;
    const load = lanes.map(c => c.reduce((sum, k) => sum + k ** power, 0));
    for (let spare = room - steps; spare > 0; spare--) {
      let best = 0, gain = -1;
      for (let s = 0; s < steps; s++) {
        const ease = wide[s] ** -power - (wide[s] + 1) ** -power;
        let g = 0;
        lanes.forEach((c, l) => { if (c[s]) g += load[l] ** (1 / power) - Math.max(0, load[l] - c[s] ** power * ease) ** (1 / power); });
        if (g > gain) { gain = g; best = s; }
      }
      const ease = wide[best] ** -power - (wide[best] + 1) ** -power;
      lanes.forEach((c, l) => { load[l] = Math.max(0, load[l] - c[best] ** power * ease); });
      wide[best]++;
    }
    return wide;
  }

  function layout() {
    const W = $('map').clientWidth, wide = W >= 760, left = wide ? 190 : 0, pitch = wide ? 5.5 : 3.4, gap = wide ? 4 : 1.2;
    const steps = Math.max(...D.depth) + 1, across = widths(steps, Math.floor((W - left - 6 - gap * steps) / pitch));
    const column = []; // the left edge of each step
    across.reduce((edge, k, s) => { column[s] = edge; return edge + k * pitch + gap; }, left + 3);
    const x = new Float32Array(D.names.length), y = new Float32Array(D.names.length), lanes = [];
    let top = 26;
    const labels = [];
    D.libraries.forEach((lib, l) => {
      const mine = results.filter(n => D.areas[D.files[D.file[n]][0]][0] === l), thm = mine.filter(n => D.kinds[n] === 't').length;
      labels.push(el('a', {className: 'lib', href: hashOf.library(l), style: `top:${top}px`}, lib.title, ' ',
        el('span', {className: 'n'}, count(thm, 'theorem'))));
      const start = top;
      top += 32;
      D.areas.forEach((area, a) => {
        if (area[0] !== l) return;
        const cells = Array.from({length: steps}, () => []);
        for (const n of members.area[a]) cells[D.depth[n]].push(n);
        const rows = Math.max(...cells.map((c, s) => Math.ceil(c.length / across[s]))), head = wide ? 0 : 24;
        const height = Math.max(rows * pitch, wide ? 20 : 6), mid = top + head + height / 2;
        labels.push(el('a', {href: hashOf.area(a), style: `top:${wide ? mid - 14 : top - 2}px;max-width:${wide ? left - 12 + 'px' : 'none'}`}, area[2]));
        cells.forEach((c, step) => {
          // the results that carry the most sit in the middle of their column
          c.sort((p, q) => D.above[q] - D.above[p] || p - q);
          const k = across[step], r = Math.ceil(c.length / k);
          c.forEach((n, i) => {
            const row = Math.floor(i / k), side = row % 2 ? -(row + 1) / 2 : row / 2, inRow = Math.min(k, c.length - row * k);
            x[n] = column[step] + (k / 2 + i % k - (inRow - 1) / 2) * pitch;
            y[n] = mid + (side + (r % 2 ? 0 : .5)) * pitch;
          });
        });
        lanes.push([top + head, height]);
        top += head + height + (wide ? 9 : 10);
      });
      top += 16;
      lanes.push([start - 5, 0]);
    });
    shape = {W, H: top, left, middle: column.map((edge, s) => edge + across[s] * pitch / 2), pitch, x, y, lanes, wide};
    $('labels').replaceChildren(...labels);
    canvas.style.height = top + 'px';
    const scale = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(top * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    mark();
    draw();
  }

  function draw() {
    const {W, H, middle, pitch, x, y, lanes, wide} = shape, r = pitch * .4;
    ctx.clearRect(0, 0, W, H);
    ctx.font = '13px "Times New Roman", Times, serif';
    ctx.textAlign = 'center';
    let last = -Infinity;
    middle.forEach((at, step) => {
      if (at - last < 26 || step > middle.length - 3 && step < middle.length - 1 && middle.at(-1) - at < 26) return;
      last = at;
      ctx.fillStyle = '#f0f1f4'; ctx.fillRect(at - .5, 18, 1, H - 18);
      ctx.fillStyle = '#555'; ctx.fillText(step, Math.max(5, Math.min(W - 8, at)), 12);
    });
    if (wide) { ctx.textAlign = 'left'; ctx.fillText('Steps from the start', 0, 12); }
    ctx.fillStyle = '#999';
    for (const [at, height] of lanes) if (!height && at > 30) ctx.fillRect(0, at, W, 1);

    const dot = (n, colour, size) => {
      ctx.beginPath();
      if (D.kinds[n] === 't') { ctx.arc(x[n], y[n], size, 0, 7); ctx.fillStyle = colour; ctx.fill(); }
      else { ctx.rect(x[n] - size + .4, y[n] - size + .4, 2 * size - .8, 2 * size - .8); ctx.strokeStyle = colour; ctx.lineWidth = 1; ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); }
    };
    if (!picked) {
      for (const n of results) dot(n, SHADES.find(s => D.above[n] >= s[0])[1], r);
    } else {
      const {seeds, seed, below, above} = picked;
      for (const n of results) if (!below[n] && !above[n] && !seed[n]) dot(n, FADED, r);
      if (seeds.length === 1) {
        const line = (list, colour) => {
          ctx.strokeStyle = colour; ctx.lineWidth = 1; ctx.globalAlpha = Math.max(.12, Math.min(.55, 12 / list.length));
          for (const m of list) {
            const [a, b] = [x[seeds[0]], x[m]];
            ctx.beginPath(); ctx.moveTo(a, y[seeds[0]]); ctx.bezierCurveTo((a + b) / 2, y[seeds[0]], (a + b) / 2, y[m], b, y[m]); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        };
        line(uses[seeds[0]], BELOW); line(users[seeds[0]], ABOVE);
      }
      for (const n of results) if (below[n]) dot(n, BELOW, r + .3); else if (above[n]) dot(n, ABOVE, r + .3);
      for (const n of seeds) dot(n, '#000', seeds.length === 1 ? r + 2.5 : r + .5);
    }
    if (cursor >= 0) { ctx.beginPath(); ctx.arc(x[cursor], y[cursor], r + 4.5, 0, 7); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke(); }
  }

  function mark() {
    for (const a of $('labels').children) a.getAttribute('href') === (picked && picked.label) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }

  function nearest(px, py, limit) {
    let best = -1, far = limit * limit;
    for (const n of results) { const d = (shape.x[n] - px) ** 2 + (shape.y[n] - py) ** 2; if (d < far) { far = d; best = n; } }
    return best;
  }
  const brief = n => plain(D.summaries[n]) || D.names[n];

  function tip(n) {
    const t = $('tip');
    t.hidden = n < 0;
    if (n < 0) return;
    t.replaceChildren(...(D.summaries[n] ? prose(D.summaries[n]) : [el('code', {}, longName(n))]), el('br'),
      el('span', {className: 'soft'}, `${KIND[D.kinds[n]]} in ${plain(D.files[D.file[n]][2])}`));
    const w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.max(0, Math.min(shape.W - w, shape.x[n] - w / 2)) + 'px';
    t.style.top = (shape.y[n] - h - 12 > 0 ? shape.y[n] - h - 12 : shape.y[n] + 12) + 'px';
  }
  const at = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  canvas.addEventListener('pointermove', e => { if (D && e.pointerType === 'mouse') tip(nearest(...at(e), 14)); });
  canvas.addEventListener('pointerleave', () => tip(-1));
  canvas.addEventListener('click', e => {
    if (!D) return;
    const n = nearest(...at(e), 22);
    cursor = -1; tip(-1);
    if (n >= 0) go(hashOf.result(n)); else if (picked) go('#');
  });
  canvas.addEventListener('blur', () => { cursor = -1; if (shape) { draw(); tip(-1); } });
  canvas.addEventListener('keydown', e => {
    if (!D) return;
    const way = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
    if (e.key === 'Enter' && cursor >= 0) { e.preventDefault(); go(hashOf.result(cursor)); }
    else if (e.key === 'Escape') go('#');
    if (!way) return;
    e.preventDefault();
    if (cursor < 0) cursor = picked && picked.seeds.length ? picked.seeds[0] : results[0];
    else {
      let best = -1, far = Infinity;
      for (const n of results) {
        const dx = shape.x[n] - shape.x[cursor], dy = shape.y[n] - shape.y[cursor];
        const along = dx * way[0] + dy * way[1], aside = Math.abs(dx * way[1]) + Math.abs(dy * way[0]);
        if (along > .5 && along + 3 * aside < far) { far = along + 3 * aside; best = n; }
      }
      if (best >= 0) cursor = best;
    }
    draw(); tip(cursor);
    $('now').textContent = `${brief(cursor)} (${KIND[D.kinds[cursor]]}). Enter picks it.`;
    const place = canvas.getBoundingClientRect().top + shape.y[cursor];
    if (place < 60 || place > innerHeight - 120) scrollBy(0, place - innerHeight / 2);
  });

  // ---- Lists whose links are drawn as arcs in the margin

  /** rows: [{id, body}], in an order where each builds only on rows above it. pairs: [user, used] by id. */
  function arcList(rows, pairs) {
    const box = el('div', {className: 'arcs'}), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    box.append(svg);
    const nodes = new Map(rows.map(({id, body}) => [id, el('div', {className: 'row'}, body)]));
    box.append(...nodes.values());
    const paths = pairs.map(([user, used]) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.append(p);
      return {p, user, used};
    });
    const place = () => {
      const gutter = innerWidth < 700 ? 44 : 110, H = box.offsetHeight;
      box.style.setProperty('--gutter', gutter + 'px');
      svg.setAttribute('width', gutter); svg.setAttribute('height', H);
      const mid = new Map([...nodes].map(([id, node]) => [id, node.offsetTop + Math.min(18, node.offsetHeight / 2)]));
      for (const {p, user, used} of paths) {
        const a = mid.get(used), b = mid.get(user), out = Math.max(2, gutter - 10 - Math.min(gutter - 14, 6 + Math.sqrt(Math.abs(b - a)) * gutter / 34));
        p.setAttribute('d', `M${gutter} ${a}C${out} ${a} ${out} ${b} ${gutter} ${b}`);
      }
    };
    const light = id => {
      box.classList.toggle('on', id != null);
      for (const node of nodes.values()) node.className = 'row';
      if (id != null) nodes.get(id).classList.add('here');
      for (const {p, user, used} of paths) {
        p.setAttribute('class', id == null ? '' : user === id ? 'below' : used === id ? 'above' : '');
        if (id == null) continue;
        if (user === id) nodes.get(used).classList.add('below');
        if (used === id) nodes.get(user).classList.add('above');
        if (user === id || used === id) svg.append(p);
      }
    };
    for (const [id, node] of nodes) {
      node.addEventListener('pointerenter', () => light(id));
      node.addEventListener('focusin', () => light(id));
    }
    box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') light(null); });
    box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) light(null); });
    new ResizeObserver(place).observe(box);
    return box;
  }

  /** Links between the files of an area, without those that a longer path already gives. */
  function fileLinks(area) {
    const own = new Set(members.files[area]), next = new Map([...own].map(f => [f, new Set()]));
    for (const n of members.area[area]) for (const m of uses[n]) if (D.file[m] !== D.file[n] && own.has(D.file[m])) next.get(D.file[n]).add(D.file[m]);
    const sorted = [], state = new Map();
    const visit = f => { if (state.has(f)) return; state.set(f, 1); [...next.get(f)].sort((a, b) => a - b).forEach(visit); sorted.push(f); };
    [...own].forEach(visit);
    const far = new Map(), pairs = [];
    for (const f of sorted) {
      const all = new Set();
      for (const g of next.get(f)) { all.add(g); for (const h of far.get(g) || []) all.add(h); }
      far.set(f, all);
      for (const g of next.get(f)) if (![...next.get(f)].some(h => h !== g && (far.get(h) || new Set()).has(g))) pairs.push([f, g]);
    }
    return {sorted, pairs};
  }

  // ---- The reference page of a file, at the commit that the links were made from

  const texts = new Map();
  function reference(f) {
    const lib = libOfFile(f), path = `${lib.root}/${D.files[f][1].replaceAll('.', '/')}.md`;
    const get = async (url, as) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r[as](); };
    if (D.text) {
      if (!texts.has(lib.repo)) texts.set(lib.repo, get(`${D.text}${lib.repo}.json`, 'json'));
      return texts.get(lib.repo).then(all => all[path]);
    }
    const url = `https://raw.githubusercontent.com/TonyXTYan/${lib.repo}/${lib.commit}/docs/${path}`;
    if (!texts.has(url)) texts.set(url, get(url, 'text').catch(e => { texts.delete(url); throw e; }));
    return texts.get(url);
  }

  /** What the reference says of one result: {words, statement, hypotheses, body}. */
  function section(text, name) {
    const from = text.indexOf(`\n### \`${name}\`\n`);
    if (from < 0) return null;
    const rest = text.slice(from + name.length + 9), end = rest.indexOf('\n### `'), own = end < 0 ? rest : rest.slice(0, end);
    const code = own.match(/```lean\n([\s\S]*?)\n```/);
    const tail = code ? own.slice(code.index + code[0].length) : '';
    return {
      words: (code ? own.slice(0, code.index) : own).trim(),
      statement: code && code[1],
      hypotheses: (tail.split('\nHypotheses:\n')[1] || '').split('\nDefinition:\n')[0].split('\n').filter(l => l.startsWith('- `')).map(l => l.slice(3, -1)),
      body: (tail.match(/\nDefinition:\n\n```lean\n([\s\S]*?)\n```/) || [])[1],
    };
  }
  function paragraphs(text) {
    return text.split(/\n\s*\n/).map(b => {
      if (/^\s*[*-] /.test(b)) return el('ul', {}, b.trim().split(/\n(?=\s*[*-] )/).map(i => el('li', {}, prose(i.replace(/^\s*[*-] /, '').replace(/\s+/g, ' ')))));
      if (/^#+ /.test(b)) return el('p', {}, el('b', {}, prose(b.replace(/^#+ /, ''))));
      if (/^```/.test(b)) return el('pre', {}, b.replace(/^```\w*\n?|\n?```$/g, ''));
      return el('p', {}, prose(b.replace(/\s+/g, ' ')));
    });
  }

  // ---- What the lower half shows

  const crumbs = (...links) => el('p', {className: 'crumb'}, links.flatMap((l, i) => i ? [' > ', l] : [l]));
  const cone = p => [el('span', {className: 'below'}, `Rests on ${count(total(p.below), 'result')}`), '. ',
    el('span', {className: 'above'}, `${count(total(p.above), 'result rests', 'results rest')} on it`), '.'];
  function toMap() {
    const a = el('a', {href: '#map'}, 'Back to the map');
    a.addEventListener('click', e => { e.preventDefault(); $('map').scrollIntoView(); $('dots').focus({preventScroll: true}); });
    return el('p', {}, a);
  }

  function grouped(list, mine) {
    const files = new Map();
    for (const n of list) { if (!files.has(D.file[n])) files.set(D.file[n], []); files.get(D.file[n]).push(n); }
    const order = [...files].sort((a, b) => (b[0] === mine) - (a[0] === mine) || b[1].length - a[1].length);
    return order.map(([f, ns]) => el('div', {}, el('h4', {}, f === mine ? 'This file' : link('file', f, prose(D.files[f][2]))), el('ul', {}, ns.map(n => el('li', {}, entry(n))))));
  }
  /** The first groups at once, the rest on request: a much used definition has hundreds of users. */
  function long(list, mine, holder) {
    const some = list.slice(0, 24);
    holder.append(...grouped(some, mine));
    if (list.length > some.length) {
      const more = el('button', {type: 'button'}, `Show all ${list.length.toLocaleString('en-AU')}`);
      const at = holder.children.length - grouped(some, mine).length;
      more.addEventListener('click', () => { [...holder.children].slice(at).forEach(c => c.remove()); const all = grouped(list, mine); holder.append(...all); all[0].querySelector('li:nth-child(1) a')?.focus({preventScroll: true}); });
      holder.append(more);
    }
  }

  function chain(n) {
    const out = [n];
    while (D.depth[n]) { n = uses[n].find(m => D.depth[m] === D.depth[n] - 1); out.push(n); }
    return out.reverse();
  }

  function showResult(n) {
    const f = D.file[n], a = D.files[f][0], thm = D.kinds[n] === 't';
    const said = el('div', {className: 'text'}, D.summaries[n] ? el('p', {}, prose(D.summaries[n])) : null);
    const formal = el('div', {className: 'formal'});
    const down = el('div', {className: 'side below'}, el('h3', {}, uses[n].length ? `Uses ${count(uses[n].length, 'result')}` : 'Uses no other result on the map'));
    if (D.stated[n].length) down.append(el('p', {className: 'soft'}, thm ? 'Named in its statement:' : 'Named in its definition:'));
    if (D.stated[n].length) { const box = el('div'); long(D.stated[n], f, box); down.append(box); }
    if (D.proved[n].length) { const box = el('div'); down.append(el('p', {className: 'soft'}, 'Used only in the proof:')); long(D.proved[n], f, box); down.append(box); }
    if (D.outsideUses[n].length) {
      const {repo, commit} = D.physlib;
      down.append(el('details', {}, el('summary', {}, `And ${count(D.outsideUses[n].length, 'name')} from Physlib`), el('ul', {},
        D.outsideUses[n].map(o => el('li', {}, el('a', {href: `${repo}/blob/${commit}/${D.outside[o][1].replaceAll('.', '/')}.lean`}, el('code', {}, D.outside[o][0])))))));
    }
    const up = el('div', {className: 'side above'}, el('h3', {}, users[n].length ? `Used directly by ${count(users[n].length, 'result')}` : 'No other result uses it yet'));
    if (users[n].length) long(users[n], f, up);
    const steps = chain(n);
    const way = steps.length < 3 ? null : el('details', {}, el('summary', {}, `A longest chain that leads to it, ${count(steps.length - 1, 'step')}`),
      el('ol', {className: 'text'}, steps.map(s => el('li', {}, entry(s)))));
    reference(f).then(text => {
      const s = section(text, full(n));
      if (!s) throw new Error('not on the page');
      if (s.words) said.replaceChildren(...paragraphs(s.words));
      formal.append(el('p', {className: 'soft'}, thm ? 'What is proved, as Lean prints it:' : 'As Lean prints it:'), el('pre', {tabIndex: 0}, s.statement));
      if (s.hypotheses.length) formal.append(el('p', {className: 'soft'}, 'It assumes:'), el('ul', {}, s.hypotheses.map(h => el('li', {}, el('code', {}, h)))));
      if (s.body) formal.append(el('details', {}, el('summary', {}, 'How it is defined'), el('pre', {tabIndex: 0}, s.body)));
    }).catch(() => formal.append(el('p', {className: 'soft'}, 'The full statement could not be loaded here. It is on the documentation page.')));
    return [
      el('h2', {}, el('code', {style: 'font-size:inherit'}, longName(n))),
      crumbs(link('library', D.areas[a][0], libOf(n).title), link('area', a, D.areas[a][2]), link('file', f, prose(D.files[f][2]))),
      said, formal,
      el('p', {}, `${KIND[D.kinds[n]][0].toUpperCase()}${KIND[D.kinds[n]].slice(1)}. `, el('a', {href: `${page(f)}#${encodeURIComponent(full(n))}`}, 'Documentation page'), ' | ',
        el('a', {href: `https://github.com/TonyXTYan/${libOf(n).repo}/blob/${libOf(n).commit}/${libOf(n).root}/${D.files[f][1].replaceAll('.', '/')}.lean`}, 'Lean source')),
      el('p', {}, ...cone(picked), D.depth[n] ? ` It is ${count(D.depth[n], 'step')} from the left edge of the map.` : ''),
      el('div', {className: 'two'}, down, up), way];
  }

  function showFile(f) {
    const a = D.files[f][0], mine = members.file[f], own = new Set(mine);
    const pairs = mine.flatMap(n => uses[n].filter(m => own.has(m)).map(m => [n, m]));
    // in the order of the Lean file, moved only if needed so that each stands below what it uses
    const rows = [], done = new Set(), put = n => { if (done.has(n)) return; done.add(n); uses[n].filter(m => own.has(m)).forEach(put); rows.push(n); };
    mine.forEach(put);
    const outer = marks => { const c = new Map(); for (const n of mine) for (const m of marks[n]) if (!own.has(m)) c.set(D.file[m], (c.get(D.file[m]) || 0) + 1); return [...c].sort((p, q) => q[1] - p[1]); };
    const near = (title, cls, list) => list.length ? el('details', {}, el('summary', {}, el('span', {className: cls}, `${title} ${count(list.length, 'other file')}`)),
      el('ul', {}, list.map(([g, k]) => el('li', {}, link('file', g, prose(D.files[g][2])), ` (${count(k, 'link')})`)))) : null;
    return [
      el('h2', {}, prose(D.files[f][2])),
      crumbs(link('library', D.areas[a][0], libOfFile(f).title), link('area', a, D.areas[a][2])),
      el('div', {className: 'text'}, el('p', {}, prose(D.files[f][3])), el('p', {}, el('a', {href: page(f)}, 'Documentation page')), el('p', {}, ...cone(picked))),
      near('Uses results of', 'below', outer(uses)), near('Used by', 'above', outer(users)),
      el('p', {className: 'text'}, `${count(mine.length, 'result')}, each below the ones it uses. The curves are the links between them; `,
        el('span', {className: 'below'}, 'blue'), ' is what a line uses, ', el('span', {className: 'above'}, 'orange'), ' is what uses it.'),
      arcList(rows.map(n => ({id: n, body: entry(n)})), pairs)];
  }

  function showArea(a) {
    const {sorted, pairs} = fileLinks(a);
    const tally = next => { const c = new Map(); for (const n of members.area[a]) for (const m of next[n]) { const b = D.files[D.file[m]][0]; if (b !== a) c.set(b, (c.get(b) || 0) + 1); } return [...c].sort((p, q) => q[1] - p[1]); };
    const say = (words, cls, list) => list.length ? el('p', {}, el('span', {className: cls}, words), ' ', list.flatMap(([b, k], i) => [i ? ', ' : '',
      link('area', b, D.areas[b][0] === D.areas[a][0] ? D.areas[b][2] : `${D.areas[b][2]} (${D.libraries[D.areas[b][0]].title})`), ` (${count(k, 'link')})`]), '.') : null;
    const thm = f => members.file[f].filter(n => D.kinds[n] === 't').length;
    return [
      el('h2', {}, D.areas[a][2]),
      crumbs(link('library', D.areas[a][0], D.libraries[D.areas[a][0]].title)),
      el('div', {className: 'text'}, say('Uses results of', 'below', tally(uses)), say('Used by', 'above', tally(users)),
        el('p', {}, `${count(sorted.length, 'file')}, each below the ones it builds on. A curve joins a file to the last ones it needs; those behind them are left out, because the chain already leads there.`)),
      arcList(sorted.map(f => ({id: f, body: [link('file', f, prose(D.files[f][2])), el('span', {className: 'soft'}, ` ${count(thm(f), 'theorem')}`)]})), pairs)];
  }

  function areaTable(areas) {
    return el('div', {className: 'wide'}, el('table', {}, el('tr', {}, el('th', {}, 'Area'), el('th', {className: 'num'}, 'Files'), el('th', {className: 'num'}, 'Theorems'), el('th', {className: 'num'}, 'Definitions')),
      areas.map(a => { const all = members.area[a], t = all.filter(n => D.kinds[n] === 't').length;
        return el('tr', {}, el('td', {}, link('area', a, D.areas[a][2])), el('td', {className: 'num'}, String(members.files[a].length)), el('td', {className: 'num'}, t.toLocaleString('en-AU')), el('td', {className: 'num'}, (all.length - t).toLocaleString('en-AU'))); })));
  }
  function showLibrary(l) {
    const lib = D.libraries[l];
    return [el('h2', {}, lib.title), el('p', {}, el('a', {href: `https://tonyxtyan.github.io/${lib.repo}/`}, 'Documentation'), ' | ', el('a', {href: `https://github.com/TonyXTYan/${lib.repo}`}, 'code')),
      el('p', {}, el('span', {className: 'below'}, `Rests on ${count(total(picked.below), 'result')} of the other libraries`), '. ',
        el('span', {className: 'above'}, `${count(total(picked.above), 'of their results rests', 'of their results rest')} on it`), '.'),
      areaTable(D.areas.map((_, a) => a).filter(a => D.areas[a][0] === l))];
  }
  function showStart() {
    const top = l => results.filter(n => D.kinds[n] === 't' && D.summaries[n] && D.areas[D.files[D.file[n]][0]][0] === l).sort((a, b) => D.above[b] - D.above[a]).slice(0, 4);
    return [el('h2', {}, 'The theorems that carry the most'),
      el('p', {className: 'text'}, 'In each library, of the theorems described in words, the four with the most results resting on them, directly or through others. They are often tools rather than the famous results, which tend to be where a chain ends.'),
      el('div', {className: 'wide'}, el('table', {}, el('tr', {}, el('th', {className: 'num'}, 'Rest on it'), el('th', {}, 'Theorem')),
        D.libraries.flatMap((lib, l) => [el('tr', {}, el('td'), el('td', {}, el('b', {}, lib.title))),
          ...top(l).map(n => el('tr', {}, el('td', {className: 'num'}, D.above[n].toLocaleString('en-AU')), el('td', {}, entry(n))))])))];
  }

  // ---- Choosing

  let place = location.hash;
  /** Shows the page of a hash and puts it in the address. Where the address can't be changed, the page still is. */
  function go(hash) {
    if (hash === '#') hash = '';
    place = hash;
    if (hash !== location.hash) try { history.pushState(null, '', hash || location.pathname + location.search); } catch { /* a frame without its own address */ }
    show();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || !D || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const below = $('detail').contains(a);
    go(a.getAttribute('href'));
    if (below) look(); // from the map itself the reader stays on the map
  });

  function show() {
    const raw = decodeURIComponent(place.slice(1)), detail = $('detail');
    let seeds = null, body, words;
    const find = (list, test) => { const i = list.findIndex(test); return i < 0 ? null : i; };
    const type = raw.match(/^(file|area|library)-(.*)$/), id = type ? type[2] : raw;
    picked = null;
    if (type) {
      const i = type[1] === 'file' ? find(D.files, (_, f) => `${libOfFile(f).root}.${D.files[f][1]}` === id)
        : type[1] === 'area' ? find(D.areas, a => `${D.libraries[a[0]].root}.${a[1]}` === id) : find(D.libraries, l => l.root === id);
      if (i != null) {
        seeds = type[1] === 'library' ? results.filter(n => D.areas[D.files[D.file[n]][0]][0] === i) : members[type[1]][i];
        body = () => ({file: showFile, area: showArea, library: showLibrary})[type[1]](i);
        words = {file: () => plain(D.files[i][2]), area: () => D.areas[i][2], library: () => D.libraries[i].title}[type[1]]();
      }
    } else if (raw) {
      const n = find(D.names, (_, k) => full(k) === raw);
      if (n != null) { seeds = [n]; body = () => showResult(n); words = brief(n); }
    }
    if (seeds) {
      const seed = new Uint8Array(D.names.length);
      for (const n of seeds) seed[n] = 1;
      picked = {seeds, seed, below: reach(seeds, uses), above: reach(seeds, users), label: '#' + (type ? raw : '')};
      const more = el('a', {href: '#detail'}, 'Details'), clear = el('a', {href: '#'}, 'Show all');
      more.addEventListener('click', e => { e.preventDefault(); look(); });
      $('now').replaceChildren(el('b', {}, words.length > 150 ? words.slice(0, 147) + '…' : words), el('br'), ...cone(picked), ' ', more, clear);
      document.title = `${type ? words : D.names[seeds[0]]} | Theorem map`;
    } else {
      const thm = D.kinds.split('t').length - 1, links = uses.reduce((a, u) => a + u.length, 0);
      $('now').textContent = `${count(thm, 'theorem')} and ${count(results.length - thm, 'definition')}, with ${count(links, 'link')} between them.` + (raw ? ` There is no "${raw}" on this map.` : '');
      document.title = 'Theorem map | Physics in Lean';
    }
    detail.replaceChildren(...(body ? [toMap(), ...body()] : showStart()).filter(Boolean));
    mark(); draw();
  }
  function look() { $('detail').scrollIntoView(); $('detail').focus({preventScroll: true}); }

  // ---- Search

  const q = $('q'), hits = $('hits');
  let found = [], chosen = -1;
  function search() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    chosen = -1; found = [];
    if (words.length && D) {
      const scored = [];
      for (const n of results) {
        const name = D.names[n].toLowerCase(), sum = plain(D.summaries[n]).toLowerCase(), file = plain(D.files[D.file[n]][2]).toLowerCase();
        let score = 0;
        for (const w of words) {
          const s = (sum.includes(w) ? 4 : 0) + (name.includes(w) ? 3 : 0) + (file.includes(w) ? 1 : 0);
          if (!s) { score = -1; break; }
          score += s;
        }
        if (score < 0) continue;
        if (name === words.join('') || name.endsWith('.' + words.join(''))) score += 20;
        if (sum.includes(words.join(' '))) score += 4;
        scored.push([score + (D.kinds[n] === 't' ? 1 : 0) + (/^\*\*/.test(D.summaries[n]) ? 2 : 0), n]);
      }
      found = scored.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 40).map(s => s[1]);
    }
    hits.replaceChildren(...(found.length ? found.map((n, i) => {
      const li = el('li', {id: 'hit' + i, role: 'option', ariaSelected: 'false'}, ...(D.summaries[n] ? prose(D.summaries[n]) : [el('code', {}, longName(n))]),
        el('span', {className: 'soft'}, `${D.names[n]}, in ${libOf(n).title}: ${plain(D.files[D.file[n]][2])}`));
      li.addEventListener('pointerdown', e => e.preventDefault());
      li.addEventListener('click', () => take(n));
      return li;
    }) : [el('li', {role: 'option', ariaDisabled: 'true'}, 'Nothing has all of these words.')]));
    open(words.length > 0);
  }
  function open(yes) { hits.hidden = !yes; q.setAttribute('aria-expanded', yes); if (!yes) q.removeAttribute('aria-activedescendant'); }
  function take(n) { open(false); go(hashOf.result(n)); look(); }
  q.addEventListener('input', search);
  q.addEventListener('focus', () => { if (q.value) search(); });
  q.addEventListener('blur', () => open(false));
  q.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!hits.hidden) e.preventDefault(); open(false); }
    if (e.key === 'Enter' && found.length) { e.preventDefault(); take(found[Math.max(0, chosen)]); }
    const step = {ArrowDown: 1, ArrowUp: -1}[e.key];
    if (!step || !found.length || hits.hidden) return;
    e.preventDefault();
    hits.children[chosen]?.setAttribute('aria-selected', 'false');
    chosen = (chosen + step + found.length) % found.length;
    hits.children[chosen].setAttribute('aria-selected', 'true');
    hits.children[chosen].scrollIntoView({block: 'nearest'});
    q.setAttribute('aria-activedescendant', 'hit' + chosen);
  });

  // ---- Start

  function furniture() {
    $('examples').hidden = !D.examples.length;
    for (const [n, label] of D.examples) { const a = link('result', n, label); $('examples').append(a, ' '); }
    const sign = (shape, text) => el('span', {}, shape, ' ', text);
    const mark = (colour, open) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 12); s.setAttribute('height', 12);
      const c = document.createElementNS('http://www.w3.org/2000/svg', open ? 'rect' : 'circle');
      for (const [k, v] of Object.entries(open ? {x: 2, y: 2, width: 8, height: 8, fill: '#fff', stroke: colour, 'stroke-width': 1.5} : {cx: 6, cy: 6, r: 5, fill: colour})) c.setAttribute(k, v);
      s.append(c); return s; };
    $('key').replaceChildren(sign(mark('#4f66a3'), 'theorem'), sign(mark('#4f66a3', true), 'definition'), el('span', {}, 'How many results rest on it:'), ...SHADES.toReversed().map(s => sign(mark(s[1]), s[2])));
    $('sources').append(el('tr', {}, el('th', {}, 'Library'), el('th', {}, 'Commit')), ...D.libraries.map(l => el('tr', {}, el('td', {}, el('a', {href: `https://github.com/TonyXTYan/${l.repo}`}, l.repo)),
      el('td', {}, el('a', {href: `https://github.com/TonyXTYan/${l.repo}/tree/${l.commit}`}, el('code', {}, l.commit.slice(0, 7)))))),
      el('tr', {}, el('td', {}, el('a', {href: D.physlib.repo}, 'Physlib (fork)')), el('td', {}, el('a', {href: `${D.physlib.repo}/tree/${D.physlib.commit}`}, el('code', {}, D.physlib.commit.slice(0, 7))))),
      el('tr', {}, el('td', {}, 'Map drawn on'), el('td', {}, new Date(D.made + 'T12:00').toLocaleDateString('en-AU', {day: 'numeric', month: 'long', year: 'numeric'}))));
  }

  fetch('data.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
    D = data;
    results = D.names.map((_, n) => n);
    uses = results.map(n => [...D.stated[n], ...D.proved[n]]);
    users = results.map(() => []);
    for (const n of results) for (const m of uses[n]) users[m].push(n);
    members = {file: D.files.map(() => []), area: D.areas.map(() => []), files: D.areas.map(() => [])};
    for (const n of results) { members.file[D.file[n]].push(n); members.area[D.files[D.file[n]][0]].push(n); }
    D.files.forEach((f, i) => members.files[f[0]].push(i));
    furniture();
    layout();
    show();
    for (const change of ['popstate', 'hashchange']) addEventListener(change, () => { if (location.hash !== place) { place = location.hash; show(); } });
    let width = $('map').clientWidth;
    new ResizeObserver(() => { if ($('map').clientWidth !== width) { width = $('map').clientWidth; layout(); } }).observe($('map'));
  }).catch(e => { $('now').textContent = 'The map could not be loaded. Each library also lists all its results on its own site, linked from Physics in Lean.'; console.error(e); });
}
