/* Projects and saved people in the Research Workspace, and the date of the last backup. Everything is kept in this browser only.
   The shape of a project is in project-shape.js, and docs/project-shape.md explains it. Its items are things already saved: "record:<id>", "source:<id>",
   "person:<id>", "collection:<id>" or "web:<address>", the same keys the notes use. Deleting a project never deletes what is in it.
   Wait for OAProjects.ready before reading. A change shows at once and is stored a moment later: saved() says whether it was, and listen() hears of a failure or of another tab. */
(function () {
  'use strict';
  var KEY = 'oa-projects', PEOPLE = 'oa-saved-people', LAST = 'oa-last-backup', NAME = 'oa-project-last', MOST = 60, S = window.OAProjectShape;
  var plain = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var str = function (x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; };

  /* A saved person is a small copy of what the search said, so the shelf needs no other file. A backup file is not trusted. */
  function person(x) { return x && typeof x.id === 'string' && /^[a-z0-9-]{1,120}$/.test(x.id) && str(x.name, 200) ? { id: x.id, name: str(x.name, 200), role: str(x.role, 300), life: str(x.life, 80), status: x.status === 'published' ? 'published' : 'review' } : null; }
  function people() { var x = read(PEOPLE), seen = {}; return Array.isArray(x) ? x.map(person).filter(function (p) { return p && !seen[p.id] && (seen[p.id] = 1); }) : []; }
  function hasPerson(id) { return people().some(function (p) { return p.id === id; }); }
  function addPerson(x) { x = person(x); return !!x && write(PEOPLE, people().filter(function (p) { return p.id !== x.id; }).concat([x])); }
  function dropPerson(id) { return write(PEOPLE, people().filter(function (p) { return p.id !== id; })); }

  /* ---------- Where the projects are kept ---------- */
  // The browser's larger storage (IndexedDB): the projects, every change to them, and which ones were deleted. raw is this tab's copy, so the pages can read without waiting.
  // A browser that has no larger storage, or will not open it, keeps the projects in the older storage, without a history.
  var raw = Object.create(null), db = null, waiting = [], listeners = [], dropped = {}, tab = Math.random().toString(36).slice(2), KEEP = 500, PAUSE = 60000;
  var tell = function (x) { listeners.forEach(function (f) { f(x); }); };
  var line = null; try { line = new BroadcastChannel(KEY); line.onmessage = function (ev) { if (db && ev.data && Array.isArray(ev.data.ids)) refresh(ev.data.ids).then(function () { tell({ ids: ev.data.ids }); }); }; } catch (e) { /* one tab at a time */ }

  // One transaction: all of it is kept or none of it is. Resolves to true or false.
  function tx(fn, mode) {
    return new Promise(function (done) {
      var t; try { t = db.transaction(['projects', 'changes', 'meta'], mode || 'readwrite'); } catch (e) { done(false); return; }
      t.oncomplete = function () { done(true); }; t.onabort = function () { done(false); };
      var stop = function () { try { t.abort(); } catch (e) { /* already stopped */ } };
      var ask = function (request, then) { request.onsuccess = function () { if (then) try { then(request.result); } catch (e) { stop(); } }; };
      try { fn({ projects: t.objectStore('projects'), changes: t.objectStore('changes'), meta: t.objectStore('meta'), ask: ask }); } catch (e) { stop(); }
    });
  }
  function newest(s, id, fn) { s.ask(s.changes.index('project').openCursor(IDBKeyRange.only(id), 'prev'), fn); }
  function log(s, id, what, steps, more) {
    s.ask(s.changes.add(Object.assign({ project: id, at: Date.now(), tab: tab, what: what, steps: steps }, more)));
    s.ask(s.changes.index('project').count(id), function (n) { if (n > KEEP) s.ask(s.changes.index('project').openCursor(IDBKeyRange.only(id)), function (cur) { if (cur && n-- > KEEP) { cur.delete(); cur.continue(); } }); });
  }
  // What is stored takes the place of this tab's copy, unless this tab has written something since.
  function refresh(ids) {
    var got = []; return tx(function (s) { if (ids) ids.forEach(function (id) { s.ask(s.projects.get(id), function (x) { got.push([id, x]); }); }); else s.ask(s.projects.getAll(), function (x) { got = x.map(function (y) { return [y.id, y]; }); }); }, 'readonly').then(function (ok) {
      if (!ok || waiting.length) return; if (!ids) raw = Object.create(null);
      got.forEach(function (x) { if (x[1]) raw[x[0]] = x[1]; else delete raw[x[0]]; }); label();
    });
  }
  function keep(ids, fn) {
    var w = tx(fn).then(function (ok) {
      waiting.splice(waiting.indexOf(w), 1); if (ok && line) line.postMessage({ ids: ids });
      return (waiting.length ? Promise.resolve() : refresh()).then(function () { if (!ok) tell({ failed: true }); return ok; });
    });
    waiting.push(w); w.then(function (ok) { if (!ok) lost = true; }); label(); return w;
  }
  // Resolves when everything written so far is safely stored: true, or false when some of it could not be.
  var lost = false;
  function saved() { return waiting.length ? Promise.all(waiting).then(saved) : Promise.resolve().then(function () { var ok = !lost; lost = false; return ok; }); }
  function older() { return write(KEY, raw); }
  // Leaving the page stops what the larger storage has not finished. So each change is also written down at once in the older storage, and crossed out when it is stored.
  // The next visit takes in what is still written there. A project remembers the last changes it took (did), so none is taken twice.
  var LATE = 'oa-projects-late', count = 0;
  function jot(e) { e.n = tab + (++count); var x = plain(read(LATE)); x[e.n] = e; write(LATE, x); return e.n; }
  function cross(ns) { var x = plain(read(LATE)); ns.forEach(function (n) { delete x[n]; }); if (Object.keys(x).length) write(LATE, x); else try { localStorage.removeItem(LATE); } catch (e) { /* nothing was kept */ } }
  var took = function (x, n) { return Array.isArray(x.did) && x.did.indexOf(n) >= 0; }, taking = function (x, n) { return (Array.isArray(x.did) ? x.did : []).concat(n).slice(-40); };
  function late() {
    var x = plain(read(LATE)), ns = Object.keys(x).sort(function (a, b) { return x[a].at - x[b].at; }); if (!ns.length) return Promise.resolve();
    return tx(function (s) {
      // One after the other: two changes to the same project must each see the one before.
      (function next(i) {
        if (i >= ns.length) return; var n = ns[i], e = plain(x[n]), on = function () { next(i + 1); };
        if (typeof e.id !== 'string') { on(); return; }
        if (e.gone) { erase(s, e.id, e.at); on(); return; }
        s.ask(s.projects.get(e.id), function (was) {
          var p = e.project && S.clean(e.id, e.project);
          if (p && !was) { s.ask(s.meta.get('gone ' + e.id), function (gone) { if (!gone) { s.ask(s.projects.put(fresh(p))); log(s, e.id, 'new', []); } on(); }); return; }
          if (!e.project && was && !took(was, n) && Array.isArray(e.steps)) { s.ask(s.projects.put(Object.assign(S.apply(was, e.steps), { at: Math.max(e.at, was.at), did: taking(was, n) }))); if (e.steps.length) log(s, e.id, 'edit', e.steps); }
          on();
        });
      })(0);
    }).then(function (ok) { if (ok) cross(ns); });
  }
  // Everything stored about a project goes, except that it was deleted. had collects its history.
  function erase(s, id, at, had) {
    s.ask(s.projects.delete(id)); s.ask(s.meta.put({ k: 'gone ' + id, at: at }));
    s.ask(s.changes.index('project').openCursor(IDBKeyRange.only(id)), function (cur) { if (cur) { if (had) had.push(cur.value); cur.delete(); cur.continue(); } });
  }
  // The name of the last project, for the menu on every other page (control-center.js), which does not open the larger storage.
  function label() {
    var x = list().filter(function (p) { return p.name; }).sort(function (a, b) { return b.at - a.at; })[0], now = x ? JSON.stringify({ name: x.name, at: x.at }) : null;
    try { if (now === null) localStorage.removeItem(NAME); else if (localStorage.getItem(NAME) !== now) localStorage.setItem(NAME, now); } catch (e) { /* the menu goes without */ }
  }

  /* The move from the older storage. It runs on every visit and does nothing when there is nothing new, so it can stop halfway or run twice.
     The older copy stays where it is: the site can go back to its last version without anyone losing a project. Deleting a project takes it out of both. */
  function move() {
    var text; try { text = localStorage.getItem(KEY); } catch (e) { /* nothing to move */ } if (!text) return Promise.resolve();
    var x = plain(read(KEY)), print = text.length + ':' + mark(text);
    return tx(function (s) {
      s.ask(s.meta.get('moved'), function (m) {
        if (m && m.print === print) return; s.ask(s.meta.put({ k: 'moved', print: print, at: Date.now() }));
        Object.keys(x).slice(0, MOST).forEach(function (id) {
          var p = S.clean(id, x[id]); if (!p) return;
          s.ask(s.projects.get(id), function (was) { s.ask(s.meta.get('gone ' + id), function (gone) {
            if (!was) { if (!gone || gone.at < p.at) { s.ask(s.projects.put(fresh(p))); log(s, id, 'moved', []); } return; }
            if (p.at > was.at) { var steps = S.diff(S.clean(id, was), taken(S.clean(id, was), p, !x[id].shape)); s.ask(s.projects.put(Object.assign(S.apply(was, steps), { at: p.at }))); if (steps.length) log(s, id, 'edit', steps); }
          }); });
        });
      });
    });
  }
  function fresh(p) { return Object.assign(S.copy(p), { shape: S.version }); }
  // The newer copy p of a project. One from the older site says nothing about the parts it did not have, so those stay.
  function taken(was, p, first) { if (!first) return p; var out = S.copy(was); S.first.forEach(function (f) { out[f] = p[f]; }); return out; }
  function start() {
    return new Promise(function (done) {
      var r, late = setTimeout(function () { done(null); }, 4000), end = function (x) { clearTimeout(late); done(x); };
      try { r = indexedDB.open('oa-research', 1); } catch (e) { end(null); return; }
      r.onupgradeneeded = function () { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('changes', { keyPath: 'n', autoIncrement: true }).createIndex('project', 'project'); r.result.createObjectStore('meta', { keyPath: 'k' }); };
      r.onsuccess = function () { end(r.result); }; r.onerror = r.onblocked = function () { end(null); };
    }).then(function (x) {
      if (!x) { var y = plain(read(KEY)); Object.keys(y).slice(0, MOST).forEach(function (id) { var p = S.clean(id, y[id]); if (p) raw[id] = fresh(p); }); label(); return; }
      db = x; db.onversionchange = function () { db.close(); }; return move().then(late).then(function () { return refresh(); });
    });
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key !== KEY) return; if (db) { move().then(function () { return refresh(); }).then(function () { tell({}); }); return; }
    raw = Object.create(null); var y = plain(read(KEY)); Object.keys(y).forEach(function (id) { var p = S.clean(id, y[id]); if (p) raw[id] = fresh(p); }); tell({});
  });
  window.addEventListener('pageshow', function (ev) { if (ev.persisted && db) refresh().then(function () { tell({}); }); });

  /* ---------- Projects ---------- */
  function all() { var out = Object.create(null); Object.keys(raw).sort().forEach(function (id) { var p = S.clean(id, raw[id]); if (p) out[id] = p; }); return out; }
  function list() { var x = all(); return Object.keys(x).map(function (id) { return x[id]; }).sort(function (a, b) { return a.name.localeCompare(b.name); }); }
  function get(id) { return raw[id] ? S.clean(id, raw[id]) : null; }
  function change(id, fn, at) {
    var was = get(id), p = get(id); if (!was) return false; fn(p); p = S.clean(id, p); var steps = S.diff(was, p), before = raw[id]; at = at || Date.now(); if (!steps.length && at <= was.at) return true;
    raw[id] = Object.assign(S.apply(before, steps), { at: at }); if (!db) { if (older()) { label(); return true; } raw[id] = before; return false; }
    // The steps are taken on what is stored, not on this tab's copy, so two tabs do not write over each other.
    var n = jot({ id: id, at: at, steps: steps });
    keep([id], function (s) {
      s.ask(s.projects.get(id), function (x) {
        if (!x || took(x, n)) return; s.ask(s.projects.put(Object.assign(S.apply(x, steps), { at: at, did: taking(x, n) }))); if (!steps.length) return;
        newest(s, id, function (cur) {
          var c = cur && cur.value, one = c && c.what === 'edit' && c.tab === tab && !c.undone && Date.now() - c.at < PAUSE && S.join(c.steps, steps);
          if (one) s.ask(cur.update(Object.assign(c, { at: Date.now(), steps: one }))); else log(s, id, 'edit', steps);
        });
      });
    }).then(function () { cross([n]); });
    return true;
  }
  function create(p, changes) {
    raw[p.id] = fresh(p); if (!db) { if (older()) { label(); return true; } delete raw[p.id]; return false; }
    var n = changes ? '' : jot({ id: p.id, at: p.at, project: p });
    keep([p.id], function (s) { s.ask(s.projects.put(fresh(p))); s.ask(s.meta.delete('gone ' + p.id)); if (changes) changes.forEach(function (c) { s.ask(s.changes.put(c)); }); else log(s, p.id, 'new', []); }).then(function () { if (n) cross([n]); }); return true;
  }
  function add(name) {
    if (Object.keys(raw).length >= MOST) return ''; var id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return create(S.clean(id, { name: name, at: Date.now() })) ? id : '';
  }
  function put(id, key, on) { return change(id, function (p) { p.items = p.items.filter(function (k) { return k !== key; }); if (on) p.items.push(key); }); }
  // A deleted project leaves nothing behind but its id. Its history is held by this page alone, in case it is put back.
  function drop(id) {
    var before = raw[id]; if (!before) return true; delete raw[id];
    var x = read(KEY); if (db && x && x[id]) { delete x[id]; write(KEY, x); } if (!db) { if (older()) { label(); return true; } raw[id] = before; return false; }
    var had = dropped[id] = [], at = Date.now(), n = jot({ id: id, at: at, gone: true });
    keep([id], function (s) { erase(s, id, at, had); }).then(function () { cross([n]); }); return true;
  }
  // The history is read when the project is deleted, so putting it back waits for that.
  function restore(p) { var had = dropped[p.id]; if (!db || !had || !waiting.length) return create(p, had && had.length ? had : null); raw[p.id] = fresh(p); var w = Promise.all(waiting).then(function () { waiting.splice(waiting.indexOf(w), 1); create(p, had.length ? had : null); return true; }); waiting.push(w); return true; }

  /* ---------- History ---------- */
  function changes(id) { var out = []; if (!db) return Promise.resolve(out); return saved().then(function () { return tx(function (s) { s.ask(s.changes.index('project').getAll(id), function (x) { out = x.reverse(); }); }, 'readonly'); }).then(function () { return out; }); }
  // Newest first: n is the number of a change, what is new, moved, edit, undo or redo.
  function history(id) { return changes(id).then(function (x) { return x.map(function (c) { return { n: c.n, at: c.at, what: c.what, steps: c.steps, undone: !!c.undone }; }); }); }
  // The project as it was just after change n.
  function version(id, n) { return changes(id).then(function (x) { var p = raw[id]; if (!p || !x.some(function (c) { return c.n === n; })) return null; x.forEach(function (c) { if (c.n > n) p = S.apply(p, S.invert(c.steps)); }); return S.clean(id, p); }); }
  // Undo and redo are changes too, so nothing is ever taken out of the history.
  function walk(id, what) {
    if (!db) return Promise.resolve(false); var did = false;
    return saved().then(function () {
      return keep([id], function (s) {
        newest(s, id, function (cur) {
          if (!cur) return; var c = cur.value, edit = c.what === 'edit';
          if (what === 'undo' ? c.what === 'new' || c.what === 'moved' : edit || c.what === 'new' || c.what === 'moved') return;
          if (c.undone || c.what === 'redo' || (what === 'undo' && !edit)) { cur.continue(); return; }
          var steps = S.invert(c.steps); c.undone = true; s.ask(cur.update(c)); did = true;
          if (what === 'redo') s.ask(s.changes.get(c.of), function (x) { if (x) { x.undone = false; s.ask(s.changes.put(x)); } });
          s.ask(s.projects.get(id), function (p) { s.ask(s.projects.put(Object.assign(S.apply(p, steps), { at: Date.now() }))); log(s, id, what, steps, { of: c.n }); });
        });
      });
    }).then(function (ok) { return ok && did; });
  }

  /* ---------- Backup files ---------- */
  // New people are added, and the newer of two copies of a project stays. n counts what happened. first: the file is from before projects had more than a name, a few words and a list.
  function merge(folk, projects, n, first) {
    var mine = people(), room = MOST - Object.keys(raw).length, ok = true;
    (Array.isArray(folk) ? folk : []).map(person).forEach(function (p) { if (p && !mine.some(function (q) { return q.id === p.id; })) mine.push(p); });
    if (!write(PEOPLE, mine)) return false; projects = plain(projects);
    Object.keys(projects).forEach(function (id) {
      var p = S.clean(id, projects[id]), was = get(id); if (!p || (!was && room-- <= 0)) return;
      if (!was) { n.added++; ok = create(p) && ok; } else if (was.at < p.at) { n.updated++; ok = change(id, function (x) { var y = taken(x, p, first); Object.keys(x).forEach(function (k) { delete x[k]; }); Object.assign(x, y); }, p.at) && ok; } else if (was.at > p.at) n.kept++;
    });
    return ok;
  }
  // Every project as one string, and back again, for taking a backup out after it was opened.
  function dump() { return JSON.stringify(all()); }
  function load(text) {
    var x = JSON.parse(text); Object.keys(raw).forEach(function (id) { if (!x[id]) drop(id); });
    Object.keys(x).forEach(function (id) { var p = x[id], was = get(id); if (!was) restore(p); else if (JSON.stringify(was) !== JSON.stringify(p)) change(id, function (y) { Object.keys(y).forEach(function (k) { delete y[k]; }); Object.assign(y, p); }, p.at); }); return saved();
  }

  /* ---------- What has changed since the last backup ---------- */
  // Only a short fingerprint of each thing is kept, never its words.
  function mark(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function prints(units) { var out = {}; Object.keys(units).forEach(function (k) { out[mark(k)] = mark(JSON.stringify(units[k])); }); return out; }
  function backedUp(units) { return write(LAST, { at: Date.now(), of: prints(units) }); }
  // {at: when the last backup was saved, or 0; changed: how many things were added, changed or removed since}
  function since(units) {
    var x = plain(read(LAST)), was = plain(x.of), now = prints(units), n = 0;
    Object.keys(now).forEach(function (k) { if (was[k] !== now[k]) n++; }); Object.keys(was).forEach(function (k) { if (!now[k]) n++; });
    return { at: +x.at || 0, changed: n, snoozed: +x.quiet > Date.now() };
  }
  function later(days) { var x = plain(read(LAST)); x.quiet = Date.now() + days * 864e5; return write(LAST, x); }

  window.OAProjects = { ready: start(), backup: 6, keys: [PEOPLE], people: people, hasPerson: hasPerson, addPerson: addPerson, dropPerson: dropPerson, writePeople: function (x) { return write(PEOPLE, x); },
    all: all, list: list, get: get, add: add, change: change, put: put, drop: drop, restore: restore, merge: merge, dump: dump, load: load, saved: saved, listen: function (f) { listeners.push(f); },
    history: history, version: version, undo: function (id) { return walk(id, 'undo'); }, redo: function (id) { return walk(id, 'redo'); }, backedUp: backedUp, since: since, later: later };
})();
