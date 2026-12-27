/* Projects and saved people in the Research Workspace, and the date of the last backup. Everything is kept in this browser only.
   A project is a name, a few words about it, and a list of things already saved: "record:<id>", "source:<id>", "person:<id>",
   "collection:<id>" or "web:<address>", the same keys the notes use. Deleting a project never deletes what is in it. */
(function () {
  'use strict';
  var KEY = 'oa-projects', PEOPLE = 'oa-saved-people', LAST = 'oa-last-backup', MOST = 60, ITEMS = 1000;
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

  function clean(id, x) {
    if (!/^[a-z0-9]{4,30}$/.test(id) || !x || typeof x !== 'object') return null;
    var items = (Array.isArray(x.items) ? x.items : []).filter(function (k, i, l) { return typeof k === 'string' && k.length < 1700 && /^(record|source|person|collection|web):./.test(k) && l.indexOf(k) === i; }).slice(0, ITEMS);
    return { id: id, name: str(x.name, 120), about: str(x.about, 5000), items: items, at: +x.at || 0 };
  }
  function all() { var x = plain(read(KEY)), out = Object.create(null); Object.keys(x).slice(0, MOST).forEach(function (id) { var p = clean(id, x[id]); if (p) out[id] = p; }); return out; }
  function list() { var x = all(); return Object.keys(x).map(function (id) { return x[id]; }).sort(function (a, b) { return a.name.localeCompare(b.name); }); }
  function get(id) { return all()[id] || null; }
  function change(id, fn) { var x = all(); if (!x[id]) return false; fn(x[id]); x[id].at = Date.now(); return write(KEY, x); }
  function add(name) {
    var x = all(); if (Object.keys(x).length >= MOST) return '';
    var id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    x[id] = clean(id, { name: name, items: [], at: Date.now() }); return write(KEY, x) ? id : '';
  }
  function put(id, key, on) { return change(id, function (p) { p.items = p.items.filter(function (k) { return k !== key; }); if (on) p.items.push(key); }); }
  function drop(id) { var x = all(); delete x[id]; return write(KEY, x); }
  function restore(p) { var x = all(); x[p.id] = p; return write(KEY, x); }

  // From a backup file: new people are added, and the newer of two copies of a project stays. n counts what happened.
  function merge(folk, projects, n) {
    var mine = people(), x = all(), room = MOST - Object.keys(x).length;
    (Array.isArray(folk) ? folk : []).map(person).forEach(function (p) { if (p && !mine.some(function (q) { return q.id === p.id; })) mine.push(p); });
    projects = plain(projects);
    Object.keys(projects).forEach(function (id) {
      var p = clean(id, projects[id]), was = x[id]; if (!p || (!was && room-- <= 0)) return;
      if (!was || was.at < p.at) { n[was ? 'updated' : 'added']++; x[id] = p; } else if (was.at > p.at) n.kept++;
    });
    return write(PEOPLE, mine) && write(KEY, x);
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

  window.OAProjects = { keys: [KEY, PEOPLE], people: people, hasPerson: hasPerson, addPerson: addPerson, dropPerson: dropPerson, writePeople: function (x) { return write(PEOPLE, x); },
    all: all, list: list, get: get, add: add, change: change, put: put, drop: drop, restore: restore, merge: merge, backedUp: backedUp, since: since, later: later };
})();
