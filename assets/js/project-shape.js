/* The one shape of a research project, and what a change to it is. Nothing here reads or writes storage: projects.js does that.
   docs/project-shape.md describes every part. A part that is empty is left out, so a project made before a part existed is still a whole project.
   A change is a short list of steps, and each step knows what was there before. Undo, versions and two open tabs all work from those steps. */
(function () {
  'use strict';
  var VERSION = 1, KEY = /^(record|source|person|collection|web):./, ROWS = 2000;
  // What today's site gave a project before December 31, 2026. A file or a tab from then knows only these.
  var FIRST = ['name', 'about', 'items'];
  var text = function (n) { return function (x) { return typeof x === 'string' ? x.slice(0, n) : undefined; }; };
  var one = function (list) { return function (x) { return list.indexOf(x) >= 0 ? x : undefined; }; };
  var time = function (x) { return typeof x === 'number' && isFinite(x) ? x : undefined; }, yes = function (x) { return x === true ? true : undefined; };
  var id = function (x) { return typeof x === 'string' && /^[a-z0-9]{4,30}$/.test(x) ? x : undefined; };
  var ids = function (x) { return Array.isArray(x) ? x.filter(id).slice(0, 500) : undefined; };
  var key = function (x) { return typeof x === 'string' && x.length < 1700 && KEY.test(x) ? x : undefined; };
  var link = function (x) { return typeof x === 'string' && x.length < 2000 && /^https?:\/\/[^\s<>"]+$/i.test(x) ? x : undefined; };
  var far = function (x) { return typeof x === 'number' && Math.abs(x) < 1e6 ? Math.round(x) : undefined; };
  var LINKS = ['supports', 'contradicts', 'qualifies', 'context', 'derived', 'references', 'corroborates', 'verify', 'related'];
  // What kind of investigation it is. It decides which parts project-room.js shows.
  var TEMPLATES = ['event', 'claim', 'source', 'open'];
  // The parts that are lists of rows. Every row has an id of its own, given once and never used again.
  var LISTS = {
    questions: { text: text(5000), why: text(5000), at: time },
    hypotheses: { text: text(5000), why: text(5000), state: one(['open', 'supported', 'weakened', 'set-aside']), at: time },
    sources: { key: key, state: one(['waiting', 'examined']), note: text(5000), at: time },
    evidence: { source: key, title: text(500), author: text(300), date: text(120), page: text(120), words: text(20000), translation: text(20000), link: link, reading: text(10000), rights: text(1000), at: time },
    claims: { text: text(5000), at: time },
    connections: { from: id, to: id, kind: one(LINKS), note: text(5000), at: time },
    things: { kind: one(['document', 'person', 'institution', 'event', 'location']), text: text(500), date: text(120), note: text(5000), at: time },
    groups: { text: text(200) },
    places: { card: function (x) { return id(x) || key(x); }, x: far, y: far, group: id },
    tasks: { text: text(2000), done: yes, at: time },
    journal: { text: text(20000), at: time },
    conclusions: { text: text(10000), claims: ids, at: time }
  };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); }, copy = function (x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); };
  var nameOf = function (row) { return typeof row === 'string' ? row : row.id; };

  function row(x, fields) {
    if (!x || typeof x !== 'object' || !id(x.id)) return null; var out = { id: x.id };
    Object.keys(fields).forEach(function (f) { var v = fields[f](x[f]); if (v !== undefined) out[f] = v; }); return out;
  }
  // What the pages see. Stored work and backup files are not trusted.
  function clean(pid, x) {
    if (!/^[a-z0-9]{4,30}$/.test(pid) || !x || typeof x !== 'object') return null;
    var out = { id: pid, name: text(120)(x.name) || '', about: text(5000)(x.about) || '', items: (Array.isArray(x.items) ? x.items : []).filter(function (k, i, l) { return key(k) && l.indexOf(k) === i; }).slice(0, 1000), at: +x.at || 0 };
    var scope = text(5000)(x.scope), template = one(TEMPLATES)(x.template); if (scope) out.scope = scope; if (template) out.template = template; if (id(x.board)) out.board = x.board;
    Object.keys(LISTS).forEach(function (l) {
      var seen = {}, rows = (Array.isArray(x[l]) ? x[l] : []).map(function (r) { return row(r, LISTS[l]); }).filter(function (r) { return r && !seen[r.id] && (seen[r.id] = 1); }).slice(0, ROWS);
      if (rows.length) out[l] = rows;
    });
    return out;
  }

  /* ---------- Changes ---------- */
  // {f, was, now}: a line of text. {l, was, now, i}: a row that was changed, added (no was) or taken out (no now). {l, from, to}: the order of the rows.
  function step(p, s) {
    if (s.f) { if (s.now === undefined) delete p[s.f]; else p[s.f] = copy(s.now); return; }
    var rows = p[s.l] || (p[s.l] = []), at = function (n) { return rows.findIndex(function (r) { return nameOf(r) === n; }); };
    if (s.to) { var place = {}; s.to.forEach(function (n, i) { place[n] = i; }); p[s.l] = rows.map(function (r, i) { return [nameOf(r) in place ? place[nameOf(r)] : 1e6 + i, r]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); }
    else {
      var i = at(nameOf(s.now === undefined ? s.was : s.now));
      if (s.now === undefined) { if (i >= 0) rows.splice(i, 1); }
      else if (i >= 0) rows[i] = copy(s.now); else rows.splice(Math.min(s.i, rows.length), 0, copy(s.now));
    }
    if (!p[s.l].length && s.l !== 'items') delete p[s.l];
  }
  // Works on whatever is stored, so parts that this code does not know are left as they are.
  function apply(p, steps) { p = copy(p); steps.forEach(function (s) { step(p, s); }); return p; }
  function diff(a, b) {
    var out = [], now = copy(a);
    ['name', 'about', 'scope', 'template', 'board'].forEach(function (f) { if (a[f] !== b[f]) out.push({ f: f, was: a[f], now: b[f] }); });
    ['items'].concat(Object.keys(LISTS)).forEach(function (l) {
      var x = a[l] || [], y = b[l] || [], find = function (rows, n) { return rows.find(function (r) { return nameOf(r) === n; }); }, add = function (s) { out.push(s); step(now, s); }, order = function (rows) { return (rows || []).map(nameOf); };
      x.slice().reverse().forEach(function (r) { if (find(y, nameOf(r)) === undefined) add({ l: l, was: r, i: x.indexOf(r) }); });
      y.forEach(function (r, i) { var was = find(x, nameOf(r)); if (was === undefined) add({ l: l, now: r, i: i }); else if (!same(was, r)) add({ l: l, was: was, now: r, i: i }); });
      if (!same(order(now[l]), order(y))) add({ l: l, from: order(now[l]), to: order(y) });
    });
    return out;
  }
  function invert(steps) {
    return steps.slice().reverse().map(function (s) {
      if (s.to) return { l: s.l, from: s.to, to: s.from };
      var x = s.f ? { f: s.f } : { l: s.l, i: s.i }; if (s.now !== undefined) x.was = s.now; if (s.was !== undefined) x.now = s.was; return x;
    });
  }
  // Typing: the same line or the same row again. The two become one change.
  function join(a, b) {
    if (a.length !== 1 || b.length !== 1) return null; var x = a[0], y = b[0];
    if (x.to || y.to || x.f !== y.f || x.l !== y.l || x.now === undefined || y.now === undefined || y.was === undefined || !same(x.now, y.was)) return null;
    if (x.l && nameOf(x.now) !== nameOf(y.now)) return null;
    var out = copy(x); out.now = copy(y.now); return [out];
  }
  window.OAProjectShape = { version: VERSION, first: FIRST, connections: LINKS, clean: clean, copy: copy, diff: diff, apply: apply, invert: invert, join: join };
})();
