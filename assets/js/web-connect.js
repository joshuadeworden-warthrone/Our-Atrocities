/* Search across the topic webs, and "How are these connected?": a route between any two entries where every step has its own quote.
   Uses data/topics.json (already loaded by topic-webs.js) and data/web.json (loaded the first time it is needed). */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fold = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim(); };
  var ACTORS = { person: 1, corporation: 1, government: 1, organization: 1, military: 1, movement: 1 };
  var entries = [], archive = null, nodes = {}, keyOf = {};

  /* ---------- search ---------- */
  function learn(webs) {
    entries = [];
    Object.keys(webs).forEach(function (w) { Object.keys(webs[w].points).forEach(function (id) { var p = webs[w].points[id]; if (!webs[w].chain && !webs[w].index) entries.push({ ref: w + '/' + id, web: w, point: id, name: p.name, kind: p.kind, where: webs[w].title, open: p.open, person: p.person, ev: p.ev, says: p.says, find: fold(p.name) + ' ' + fold(p.says) }); }); });
  }
  function match(text, list, home) {
    var words = fold(text).split(' ').filter(Boolean); if (!words.length) return [];
    return list.map(function (e) {
      var name = fold(e.name); if (!words.every(function (w) { return e.find.indexOf(w) !== -1; })) return null;
      return [(name === words.join(' ') ? 60 : 0) + (name.indexOf(words.join(' ')) === 0 ? 30 : 0) + words.filter(function (w) { return name.indexOf(w) !== -1; }).length * 12 + (home && e.web === home ? 45 : 0), e];
    }).filter(Boolean).sort(function (a, b) { return b[0] - a[0] || a[1].name.localeCompare(b[1].name); }).map(function (x) { return x[1]; });
  }
  var made = 0;
  function finder(box, opt) { // a search box with a list of matches; opt: label, hint, list(), home(), choose(entry), change(matches)
    var id = 'tw-f' + (++made), cursor = -1, found = [];
    box.innerHTML = '<label for="' + id + '">' + esc(opt.label) + '</label><div class="web-combo"><input id="' + id + '" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="' + id + 'l" aria-autocomplete="list" placeholder="' + esc(opt.hint || '') + '"><ul id="' + id + 'l" class="tw-found" role="listbox" aria-label="Matches" hidden></ul></div>';
    var input = box.querySelector('input'), ul = box.querySelector('ul');
    function close() { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); if (opt.change) opt.change([]); }
    function show() {
      found = match(input.value, opt.list(), opt.home && opt.home()); cursor = -1; input.removeAttribute('aria-activedescendant');
      ul.innerHTML = found.slice(0, 9).map(function (e, i) { return '<li role="option" id="' + id + 'o' + i + '" aria-selected="false" data-i="' + i + '"><span>' + esc(e.name) + '</span><small>' + esc(opt.home && e.web === opt.home() ? 'In this web' : e.where) + '</small></li>'; }).join('') || (input.value.trim() ? '<li role="option" aria-disabled="true" aria-selected="false">Nothing matches. Try the Library for every record.</li>' : '');
      ul.hidden = !ul.innerHTML; input.setAttribute('aria-expanded', String(!ul.hidden)); if (opt.change) opt.change(found);
    }
    function take(i) { var e = found[i]; if (!e) return; input.value = ''; close(); opt.choose(e); }
    input.addEventListener('input', show); input.addEventListener('blur', function () { setTimeout(close, 150); });
    input.addEventListener('keydown', function (e) {
      var items = ul.querySelectorAll('[data-i]');
      if (e.key === 'Escape') { if (!ul.hidden) e.stopPropagation(); close(); }
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) { e.preventDefault(); if (cursor >= 0) items[cursor].setAttribute('aria-selected', 'false'); cursor = (cursor + (e.key === 'ArrowDown' ? 1 : items.length - (cursor < 0 ? 0 : 1))) % items.length; items[cursor].setAttribute('aria-selected', 'true'); items[cursor].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', items[cursor].id); }
      else if (e.key === 'Enter' && items.length) { e.preventDefault(); take(Math.max(0, cursor)); }
    });
    ul.addEventListener('pointerdown', function (e) { var li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); take(+li.dataset.i); } });
    return input;
  }

  /* ---------- one graph from the archive's links, the webs' threads and the records each point quotes ---------- */
  function join(a, b, step) { if (a === b) return; nodes[a].out.push([b, step]); nodes[b].out.push([a, step]); }
  function build(g, webs) {
    nodes = {}; keyOf = {}; var byName = {};
    g.nodes.forEach(function (n) { nodes[n.id] = { name: n.name, kind: n.kind, url: n.url, out: [] }; if (ACTORS[n.kind]) byName[n.kind + fold(n.name)] = n.id; });
    g.links.forEach(function (l) {
      join(l.a, l.b, { a: l.a, b: l.b, says: nodes[l.a].name + ' ' + l.rel + ' ' + nodes[l.b].name + '.', ev: l.ev.map(function (v) { return { q: v.q, s: v.s.map(function (i) { return g.sources[i]; }), rec: v.rec, who: v.who, review: v.review || l.review }; }) });
    });
    entries.forEach(function (e) { // the same person, company or government in two webs is one entry
      var known = e.person && nodes[e.person] ? e.person : ACTORS[e.kind] && (byName[e.kind + fold(e.name)]), key = known || (ACTORS[e.kind] ? 'name:' + e.kind + fold(e.name) : e.ref);
      if (!nodes[key]) { nodes[key] = { name: e.name, kind: e.kind, out: [] }; if (ACTORS[e.kind]) byName[e.kind + fold(e.name)] = key; }
      (nodes[key].refs = nodes[key].refs || []).push(e.ref); keyOf[e.ref] = key;
    });
    entries.forEach(function (e) {
      var key = keyOf[e.ref];
      e.ev.forEach(function (v) {
        var to = v.from === 'record' ? v.rec : v.from === 'person' ? v.who : null; if (!to) return;
        if (!nodes[to]) { if (v.from === 'person') return; nodes[to] = { name: v.name, kind: 'event', url: 'events/' + v.rec + '.html', out: [] }; }
        join(key, to, { a: key, b: to, says: v.from === 'record' ? 'The record “' + v.name + '” is quoted for “' + e.name + '”.' : 'A checked line about ' + nodes[to].name + ' is quoted for “' + e.name + '”.', ev: [v], quoted: 1 });
      });
    });
    Object.keys(webs).forEach(function (w) { if (!webs[w].index) webs[w].ties.forEach(function (t) { var a = keyOf[w + '/' + t.a], b = keyOf[w + '/' + t.b]; if (a && b) join(a, b, { a: a, b: b, says: t.says, ev: t.ev, tie: 1 }); }); });
    archive = g.nodes.map(function (n) { return { ref: n.id, name: n.name, kind: n.kind, where: 'Whole archive', find: fold(n.name) }; });
  }
  function broad(n) { return n.out.length > 45 || (n.kind === 'government' && !n.refs && n.out.length > 3); }
  var wait;
  function ready(webs) { return wait || (wait = fetch('data/web.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (g) { build(g, webs); }).catch(function (e) { wait = null; throw e; })); }
  function key(ref) { return keyOf[ref] || (nodes[ref] ? ref : null); }
  function route(from, to) { // fewest steps. It never passes through a whole government: sharing a country says nothing about two people
    var a = key(from), b = key(to), cost = {}, via = {}, done = {}, open_ = [a]; if (!a || !b) return null; cost[a] = 0;
    while (open_.length) {
      open_.sort(function (x, y) { return cost[x] - cost[y]; }); var id = open_.shift(); if (done[id]) continue; done[id] = 1; if (id === b) break;
      var n = nodes[id], toll = 0;
      if (id !== a && broad(n)) continue;
      n.out.forEach(function (o) { var c = cost[id] + toll + (o[1].tie ? .8 : o[1].quoted ? 1.1 : 1); if (cost[o[0]] === undefined || c < cost[o[0]]) { cost[o[0]] = c; via[o[0]] = [id, o[1]]; open_.push(o[0]); } });
    }
    if (cost[b] === undefined) return null;
    var steps = [], at = b; while (at !== a) { steps.unshift({ from: at === b ? b : at, node: at, step: via[at][1] }); at = via[at][0]; }
    return { start: a, steps: steps };
  }
  window.OAConnect = { learn: learn, finder: finder, ready: ready, route: route, key: key, same: function (a, b) { return key(a) === key(b); }, node: function (k) { return nodes[k]; }, entries: function () { return entries; },
    targets: function () { // every web entry once, then archive entries that no web has
      var seen = {}; return entries.filter(function (e) { var k = keyOf[e.ref] || e.ref; if (seen[k]) return false; seen[k] = 1; return true; }).concat((archive || []).filter(function (n) { return !seen[n.ref]; })); } };
})();
