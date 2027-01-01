/* How a visitor likes the Research Workspace, and the documents they opened last. Everything is kept in this browser only.
   oa-desk-prefs is for the workspace and the document reader. Text size, motion and contrast are in oa-prefs, which the Atlas and the records use too (prefs.js).
   workspace.html has a short script in its head that puts the same choices on <html> before the first paint: change both together. */
(function () {
  'use strict';
  var DESK = 'oa-desk-prefs', SITE = 'oa-prefs', PAPERS = 'oa-recent-documents', MOST = 12;
  var ROOMS = ['research', 'cases', 'board', 'assignments'], TOOLS = ['questions', 'academy', 'laboratory', 'read', 'documents'];
  var CHOICE = { first: ROOMS, layout: ['side', 'stack'], spacing: ['comfortable', 'compact'] };
  var LOOK = { text: ['normal', 'large', 'xl'], motion: ['auto', 'reduced', 'full'], contrast: ['off', 'on'] };
  var R = window.OAResearch, tr = R.tr, H = document.documentElement;
  var plain = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function forget(k) { try { localStorage.removeItem(k); } catch (e) { /* nothing was kept */ } }
  function clean(x, from) { x = plain(x); var out = {}; Object.keys(from).forEach(function (k) { out[k] = from[k].indexOf(x[k]) >= 0 ? x[k] : from[k][0]; }); return out; }

  function desk() {
    var x = plain(R.read(DESK, {})), out = clean(x, CHOICE);
    out.hide = TOOLS.filter(function (t) { return Array.isArray(x.hide) && x.hide.indexOf(t) >= 0; });
    out.paper = x.paper === true; out.keys = x.keys !== false; out.recent = x.recent !== false; return out;
  }
  function site() { return clean(R.read(SITE, {}), LOOK); }
  function apply() {
    var d = desk(), s = site(), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    H.dataset.deskSpacing = d.spacing; H.dataset.deskLayout = d.layout; H.dataset.deskHide = d.hide.join(' ');
    H.classList.toggle('oa-text-large', s.text === 'large'); H.classList.toggle('oa-text-xl', s.text === 'xl'); H.classList.toggle('oa-contrast', s.contrast === 'on');
    H.classList.toggle('oa-reduce-motion', s.motion === 'reduced' || (s.motion === 'auto' && still));
  }
  function set(k, v) { var d = desk(); d[k] = v; var ok = store(DESK, d); if (k === 'recent' && !v) forget(PAPERS); return ok; }
  // The language is written too: the Atlas chooses it from the browser only while nothing is stored here.
  function setLook(k, v) { var x = plain(R.read(SITE, null)); if (!x.lang) x.lang = R.lang() === 'es' || /^es\b/i.test(navigator.language || '') ? 'es' : 'en'; x[k] = v; return store(SITE, x); }

  /* ---------- Documents opened last ---------- */
  function papers() { var seen = {}, x = R.read(PAPERS, []); return (Array.isArray(x) ? x : []).filter(function (p) { return p && typeof p.id === 'string' && /^[a-z0-9-]{1,120}$/.test(p.id) && !seen[p.id] && (seen[p.id] = 1); }).map(function (p) { return { id: p.id, at: +p.at || 0 }; }).slice(0, MOST); }
  // documents.js adds to this list when a document is opened.

  /* ---------- Backup ---------- */
  var held = function (k) { try { return localStorage.getItem(k) !== null; } catch (e) { return true; } };
  function out() { var x = { documents: papers() }; if (held(DESK)) x.desk = desk(); if (held(SITE)) x.look = site(); return x; }
  // A choice already made in this browser stays. A backup file is not trusted, and desk(), site() and papers() clean what they read.
  function merge(x) {
    x = plain(x); var ok = true;
    if (x.desk && !held(DESK)) ok = store(DESK, plain(x.desk)) && ok;
    if (x.look && !held(SITE)) { var s = clean(x.look, LOOK); Object.keys(s).forEach(function (k) { ok = setLook(k, s[k]) && ok; }); }
    if (Array.isArray(x.documents) && !papers().length && desk().recent) { ok = store(PAPERS, x.documents.slice(0, 50)) && store(PAPERS, papers()) && ok; }
    apply(); return ok;
  }

  /* ---------- The window with the choices ---------- */
  var box = null, changed = function () {}, failed = function () {};
  function radios(name, legend, now, options) { return '<fieldset><legend>' + legend + '</legend>' + options.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === now ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</fieldset>'; }
  function tick(name, text, on, value) { return '<label><input type="checkbox" name="' + name + '"' + (value ? ' value="' + value + '"' : '') + (on ? ' checked' : '') + '> ' + text + '</label>'; }
  function draw() {
    var d = desk(), s = site(), key = function (k, t) { return '<li><kbd>' + k + '</kbd> ' + t + '</li>'; };
    box.innerHTML = '<header><h2 id="w-prefs-h">' + tr('Preferences', 'Preferencias') + '</h2><button type="button" class="btn" data-pref="close">' + tr('Close', 'Cerrar') + '</button></header><p>' + tr('Each choice is kept at once, in this browser only.', 'Cada elección se guarda al momento, solo en este navegador.') + '</p><div class="w-prefs-grid">' +
      radios('first', tr('Open first', 'Abrir primero'), d.first, [['research', tr('My research', 'Mi investigación')], ['cases', tr('Investigate', 'Investigar')], ['board', tr('Evidence board', 'Tablero de evidencias')], ['assignments', tr('Assignments', 'Tareas')]]) +
      '<fieldset><legend>' + tr('Show on the front page', 'Mostrar en la portada') + '</legend>' + [['questions', tr('Questions to start from', 'Preguntas para empezar')], ['academy', tr('Academy lessons', 'Lecciones de la Academia')], ['laboratory', tr('Comparison laboratory', 'Laboratorio de comparación')], ['read', tr('How to read a document', 'Cómo leer un documento')], ['documents', tr('Original documents', 'Documentos originales')]].map(function (t) { return tick('tool', t[1], d.hide.indexOf(t[0]) < 0, t[0]); }).join('') + '</fieldset>' +
      radios('spacing', tr('Spacing', 'Espacio'), d.spacing, [['comfortable', tr('Comfortable', 'Cómodo')], ['compact', tr('Compact', 'Compacto')]]) +
      radios('layout', tr('My unfinished work, on a wide screen', 'Mi trabajo pendiente, en pantalla ancha'), d.layout, [['side', tr('Side by side', 'Lado a lado')], ['stack', tr('One under another', 'Uno debajo de otro')]]) +
      radios('text', tr('Text size', 'Tamaño del texto'), s.text, [['normal', tr('Normal', 'Normal')], ['large', tr('Large', 'Grande')], ['xl', tr('Largest', 'Muy grande')]]) +
      radios('motion', tr('Motion', 'Movimiento'), s.motion, [['auto', tr('Same as my device', 'Como mi dispositivo')], ['reduced', tr('Less motion', 'Menos movimiento')], ['full', tr('Full motion', 'Movimiento completo')]]) +
      '<fieldset><legend>' + tr('Reading', 'Lectura') + '</legend>' + tick('contrast', tr('Stronger contrast', 'Más contraste'), s.contrast === 'on') + tick('paper', tr('Light page beside original documents', 'Página clara junto a los documentos originales'), d.paper) + tick('recent', tr('Remember the documents I open', 'Recordar los documentos que abro'), d.recent) + '</fieldset>' +
      '<fieldset><legend>' + tr('Keyboard', 'Teclado') + '</legend>' + tick('keys', tr('Use keyboard shortcuts', 'Usar atajos de teclado'), d.keys) + '<ul>' + key('1</kbd>–<kbd>4', tr('open a section', 'abrir una sección')) + key('N', tr('new project', 'proyecto nuevo')) + key('/', tr('ask Theia (always on)', 'preguntar a Theia (siempre activo)')) + key('?', tr('this window', 'esta ventana')) + '</ul></fieldset>' +
      '</div><p class="w-prefs-note">' + tr('Text size, motion and contrast also apply to the Atlas and the record pages.', 'El tamaño del texto, el movimiento y el contraste también se aplican al Atlas y a los registros.') + '</p><button type="button" class="btn" data-pref="reset">' + tr('Put everything back as it was', 'Restablecer todo') + '</button>';
  }
  function show() {
    if (!box) {
      box = document.createElement('dialog'); box.id = 'w-prefs'; box.className = 'w-prefs'; box.setAttribute('aria-labelledby', 'w-prefs-h'); document.body.appendChild(box);
      box.addEventListener('change', function (ev) {
        var t = ev.target, k = t.name, ok;
        if (k === 'tool') ok = set('hide', TOOLS.filter(function (x) { return !box.querySelector('[name=tool][value=' + x + ']').checked; }));
        else if (k === 'contrast') ok = setLook(k, t.checked ? 'on' : 'off');
        else if (LOOK[k]) ok = setLook(k, t.value);
        else ok = set(k, CHOICE[k] ? t.value : t.checked);
        if (!ok) failed(); apply(); changed();
      });
      box.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-pref]'); if (ev.target === box || (b && b.dataset.pref === 'close')) { box.close(); return; } if (!b) return;
        forget(DESK); Object.keys(LOOK).forEach(function (k) { setLook(k, LOOK[k][0]); }); draw(); apply(); changed(); box.querySelector('[data-pref=reset]').focus();
      });
      box.addEventListener('close', function () { var b = document.getElementById('desk-prefs'); if (b) b.focus(); });
    }
    draw(); if (!box.open) box.showModal();
  }
  // on: { go: a room to open, project: start a project, changed: draw what depends on a choice, failed: say that nothing could be stored }
  function listen(on) {
    changed = on.changed; failed = on.failed; var b = document.getElementById('desk-prefs'); if (b) { b.hidden = false; b.addEventListener('click', show); }
    document.addEventListener('keydown', function (ev) {
      if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || document.querySelector('dialog[open],.cc[open]') || ev.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || !desk().keys) return;
      if (/^[1-4]$/.test(ev.key)) on.go(ROOMS[ev.key - 1]); else if (/^n$/i.test(ev.key)) on.project(); else if (ev.key === '?') show(); else return;
      ev.preventDefault();
    });
    window.addEventListener('storage', function (ev) { if (!ev.key || ev.key === DESK || ev.key === SITE) apply(); });
  }
  window.OADesk = { desk: desk, papers: papers, apply: apply, out: out, merge: merge, listen: listen, keys: [DESK, SITE, PAPERS] };
})();
