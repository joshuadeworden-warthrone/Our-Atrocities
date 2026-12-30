/* Saved investigations: a view of the Historical Web that a reader wants to come back to. It is kept in this browser only.
   web.js and topic-webs.js save them, and the Virtual Museum saves claims from its films the same way (museum/player.js), and so do the subject pages in web/ (network.js) and the Atlas's research filters (atlas-research.js). The Research Workspace (workspace.js) lists them. */
(function () {
  'use strict';
  var KEY = 'oa-saved-webs', MOST = 200;
  // An address from a backup file is not trusted: only a view of our own pages is kept.
  function clean(x) { return x && typeof x.href === 'string' && /^(atlas|web|(?:museum|web)\/[a-z0-9-]{1,80})\.html#[^\s<>"]{1,1500}$/.test(x.href) && typeof x.title === 'string' ? { href: x.href, title: x.title.slice(0, 200), line: String(x.line || '').slice(0, 300), at: /^\d{4}-\d\d-\d\d$/.test(x.at) ? x.at : '' } : null; }
  function list() { try { var x = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(x) ? x.map(clean).filter(Boolean) : []; } catch (e) { return []; } }
  function write(x) { try { localStorage.setItem(KEY, JSON.stringify(x.slice(-MOST))); return true; } catch (e) { return false; } }
  function has(href) { return list().some(function (x) { return x.href === href; }); }
  function add(x) { x.at = new Date().toISOString().slice(0, 10); x = clean(x); return !!x && write(list().filter(function (y) { return y.href !== x.href; }).concat([x])); }
  function drop(href) { return write(list().filter(function (x) { return x.href !== href; })); }
  function merge(rows) { var now = list(); return !Array.isArray(rows) || write(now.concat(rows.map(clean).filter(function (x) { return x && !now.some(function (y) { return y.href === x.href; }); }))); }
  function here() { return 'web.html' + (location.hash || '#'); }
  window.OAWebSave = { key: KEY, list: list, has: has, add: add, drop: drop, merge: merge, here: here, write: write };
})();
