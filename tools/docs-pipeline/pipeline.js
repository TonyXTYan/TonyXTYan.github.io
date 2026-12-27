// Trusted compiler-owned enhancement. Source Markdown never supplies script.
(() => {
  'use strict';
  const script = document.currentScript;
  const root = new URL('.', script.src);
  const form = document.querySelector('.docs-search');
  const input = form.querySelector('input');
  const status = form.querySelector('.search-status');
  const results = form.querySelector('.search-results');
  const index = document.querySelector('.index-panel');
  const toc = document.querySelector('.page-toc details');
  const narrow = matchMedia('(max-width: 800px)');
  if (narrow.matches) { index.open = false; if (toc) toc.open = false; }
  let data, request = 0, timer;
  const fold = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase();
  function clear() {
    ++request; clearTimeout(timer); results.replaceChildren(); results.hidden = true;
    status.textContent = ''; document.querySelector('.sidebar nav').hidden = false;
  }
  function load() {
    if (!data) data = fetch(new URL('search-index.json', root)).then(r => {
      if (!r.ok) throw Error('Search index unavailable');
      return r.json();
    }).catch(e => { data = null; throw e; });
    return data;
  }
  function resultLink(row) {
    const url = new URL(row.route, root);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
    if (row.anchor) url.hash = row.anchor;
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = url.href; a.textContent = row.title; li.append(a);
    if (row.page) { const small = document.createElement('small'); small.textContent = row.page; li.append(small); }
    return li;
  }
  async function search() {
    const q = input.value.trim();
    if (!q) { clear(); return; }
    const ticket = ++request, tokens = fold(q).split(/\s+/).filter(Boolean);
    status.textContent = 'Searching…';
    try {
      const pages = await load();
      if (ticket !== request) return;
      const matches = [];
      const contains = value => tokens.every(t => fold(value).includes(t));
      for (const page of pages) {
        if (contains(page.title)) matches.push({...page, score:3});
        for (const s of page.sections) if (s.title !== page.title && contains(s.title))
          matches.push({route:page.route, anchor:s.anchor, title:s.title, page:page.title, score:2});
        if (!contains(page.title) && contains(page.text))
          matches.push({route:page.route, title:page.title, page:'Full-text match', score:1});
      }
      matches.sort((a,b) => b.score-a.score);
      results.replaceChildren(...matches.slice(0,50).map(resultLink).filter(Boolean));
      results.hidden = false; document.querySelector('.sidebar nav').hidden = true;
      status.textContent = matches.length ? matches.length+' matches'+(matches.length>50?' (first 50)':'') : 'No matches';
    } catch {
      if (ticket !== request) return;
      results.replaceChildren(); results.hidden=true; document.querySelector('.sidebar nav').hidden=false;
      status.textContent='Search unavailable. Browse the index below.';
    }
  }
  form.addEventListener('submit', e => { e.preventDefault(); clearTimeout(timer); search(); });
  input.addEventListener('input', () => { if (!input.value.trim()) clear(); else { ++request; clearTimeout(timer); timer=setTimeout(search,100); } });
  input.addEventListener('keydown',e => {
    if (e.key==='Escape') { e.preventDefault(); input.value=''; clear(); }
    if(e.key==='ArrowDown' && !results.hidden) { e.preventDefault(); results.querySelector('a')?.focus(); }
  });
  results.addEventListener('click', e => {
    const a=e.target.closest('a');
    if (a && new URL(a.href).pathname===location.pathname) { input.value=''; clear(); }
  });
  results.addEventListener('keydown',e=>{ if(e.key==='Escape') { e.preventDefault(); input.value=''; clear(); input.focus(); } });
  const query = new URLSearchParams(location.search).get('q');
  if(query){index.open=true;input.value=query;search();}
  // Keep the current page visible without scrolling the article.
  const current = document.querySelector('.sidebar [aria-current="page"]');
  if(current && !narrow.matches) {
    const side = document.querySelector('.sidebar');
    const a = current.getBoundingClientRect(), b = side.getBoundingClientRect();
    if(a.bottom>b.bottom) side.scrollTop += a.bottom-b.bottom+12;
  }
})();
