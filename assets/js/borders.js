/* Borders by year: who controlled which land in one chosen year, on the globe and the flat map.
   The data and its limits are described in docs/borders.md. Nothing loads until a reader turns it on. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = function (s) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s; };
  var BASE = 'assets/borders/', files = {}, years = new Map();
  var STATUS = { occ: 'Held by military occupation, or annexed without general recognition', dis: 'Control or status in dispute' };

  function json(name) {
    if (!files[name]) files[name] = fetch(BASE + name + VERSION).then(function (r) { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }).catch(function (e) { delete files[name]; throw e; });
    return files[name];
  }
  var VERSION = ((document.currentScript || {}).src || '').replace(/^[^?]*/, '');

  // One color per ruling power, so an empire and its colonies read as one. The names carry the meaning; color only helps the eye.
  var HUES = [38, 200, 350, 265, 95, 170, 15, 225, 300, 130, 55, 185, 330, 245, 75, 150];
  var FAMILY = [[/british|united kingdom/i, 350], [/french|france/i, 225], [/spanish|spain/i, 48], [/portug/i, 130], [/ottoman/i, 95], [/russia|soviet/i, 15], [/german|prussia/i, 265], [/japan/i, 330], [/united states/i, 200], [/netherlands|dutch/i, 28], [/qing|china/i, 60], [/ital/i, 150], [/belgi|leopold|congo free/i, 300], [/roman|byzantin/i, 0], [/mongol|yuan|golden horde|ilkhan/i, 245]];
  function hue(name) {
    var known = FAMILY.find(function (f) { return f[0].test(name); });
    if (known) return known[1];
    for (var h = 7, i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return HUES[h % HUES.length];
  }
  // Historical Reconstruction can color the land by something other than who ruled it.
  var paint = null;
  function fill(f, flat) {
    var own = paint && paint(f.properties);
    if (own) return flat ? own.flat : own.globe;
    return flat ? 'hsl(' + f.properties.hue + ' 27% 31%)' : 'hsla(' + f.properties.hue + ',52%,56%,.36)';
  }
  // How far the outlines can be trusted: 0 today's surveyed shapes, then 1, 2 and 3 for older and vaguer maps. Older lines are drawn softer.
  function vague(y) { return y >= 1946 ? 0 : y >= 1800 ? 1 : y >= 1500 ? 2 : 3; }
  var es = function () { return !!(window.OAPrefs && window.OAPrefs.lang && window.OAPrefs.lang() === 'es'); };
  function fmt(y) { return y < 0 ? -y + (es() ? ' a. C.' : ' BCE') : String(y); }   // parse() reads both
  function parse(text) {
    var m = String(text).trim().match(/^(-?\d{1,4})\s*(bce?|a\.?\s?c\.?|ce|ad)?$/i);
    if (!m) return null;
    var y = parseInt(m[1], 10);
    if (/^(b|a\.?\s?c)/i.test(m[2] || '')) y = -Math.abs(y);
    return y || 1;
  }
  function clamp(y) { return Math.max(index ? index.first : -500, Math.min(new Date().getFullYear(), y || 1)); }

  var index = null, changes = [];
  function start() {
    return json('index.json').then(function (data) {
      if (index) return index;
      index = data;
      var all = new Set();
      data.chunks.forEach(function (c) { c.changes.forEach(function (y) { all.add(y); }); });
      all.add(data.split);
      // The map shows each 1 January, so a change during a year first shows in the next one.
      Object.values(data.units).forEach(function (rows) { rows.slice(1).forEach(function (r) { all.add(+r[0].slice(0, 4) + (r[0].slice(5) === '01-01' ? 0 : 1)); }); });
      changes = Array.from(all).filter(function (y) { return y > data.first; }).sort(function (a, b) { return a - b; });
      return index;
    });
  }
  function grouped(topology, rows) {
    var groups = new Map();
    rows.forEach(function (r) {
      var key = [r.name, r.ruler, r.status, r.note].join('|');
      if (!groups.has(key)) groups.set(key, { p: r, parts: [] });
      groups.get(key).parts.push(r.geometry);
    });
    return Array.from(groups.values()).map(function (g) {
      return { type: 'Feature', geometry: topojson.merge(topology, g.parts), properties: { kind: 'historical', name: g.p.name, ruler: g.p.ruler, status: g.p.status, note: g.p.note, hue: hue(g.p.ruler || g.p.name) } };
    }).filter(function (f) { return f.geometry.coordinates.length; });
  }
  // Every country or empire of one year, each as a single shape.
  function year(y) {
    if (years.has(y)) return years.get(y);
    var job = start().then(function () {
      var chunk = index.chunks.find(function (c) { return y >= c.from && y <= c.to; });
      return json(chunk ? chunk.file : 'since1946.json').then(function (topology) {
        var land = topology.objects.land.geometries;
        if (chunk) return grouped(topology, land.filter(function (g) { return g.arcs && g.properties.a <= y && g.properties.b >= y; }).map(function (g) {
          var p = g.properties; return { name: p.n, ruler: p.r, status: p.s, note: '', geometry: g };
        }));
        var day = String(y).padStart(4, '0') + '-01-01';
        return grouped(topology, land.filter(function (g) { return g.arcs; }).map(function (g) {
          var row = index.units[g.id].filter(function (r) { return r[0] <= day; }).pop();
          return { name: row[1], ruler: row[2], status: row[3], note: row[4], geometry: g };
        }));
      }).then(function (features) {
        return { year: y, features: features, credit: chunk ? index.credit.before : index.credit.since, before: !!chunk };
      });
    });
    years.set(y, job); job.catch(function () { years.delete(y); });
    if (years.size > 24) years.delete(years.keys().next().value);
    return job;
  }

  // The present-day or past outlines behind a list of area codes from data/map-places.json.
  function shapes(areas) {
    var now = areas.filter(function (a) { return /^[A-Z]+$/.test(a); }), parts = areas.filter(function (a) { return /^[A-Z]{2}-/.test(a); }), past = areas.filter(function (a) { return a.indexOf(':') > 0; });
    function pick(file, ids) {
      return ids.length ? json(file).then(function (t) {
        return [{ type: 'Feature', properties: {}, geometry: topojson.merge(t, t.objects.land.geometries.filter(function (g) { return g.arcs && ids.indexOf(g.id) !== -1; })) }];
      }) : [];
    }
    return Promise.all([pick('since1946.json', now), pick('areas.json', parts)].concat(past.map(function (a) {
      var at = a.indexOf(':'), name = a.slice(at + 1);
      return year(+a.slice(0, at)).then(function (d) { return d.features.filter(function (f) { return f.properties.name === name; }); });
    }))).then(function (lists) { return [].concat.apply([], lists); });
  }

  function inRing(ring, x, y) {
    for (var inside = false, i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) inside = !inside;
    }
    return inside;
  }
  function box(f) {
    if (f._boxes) return f._boxes;
    f._boxes = f.geometry.coordinates.map(function (poly) {
      var b = [180, 90, -180, -90];
      poly[0].forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
      return b;
    });
    return f._boxes;
  }
  function contains(f, lng, lat) {
    var boxes = box(f);
    return f.geometry.coordinates.some(function (poly, i) {
      var b = boxes[i];
      return lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3] && inRing(poly[0], lng, lat) && !poly.slice(1).some(function (hole) { return inRing(hole, lng, lat); });
    });
  }
  function at(data, lng, lat) { return data && data.features.find(function (f) { return contains(f, lng, lat); }) || null; }
  // The cut along the 180th meridian and at the poles is not a border.
  function edge(a, b) { return Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9 || Math.abs(a[1]) > 89.9 && Math.abs(b[1]) > 89.9; }

  /* ---------- Globe: a tinted sheet just above the Earth, with sharp lines on top ---------- */
  function globeLayer(globe, small) {
    var T3 = window.THREE, radius = globe.getGlobeRadius(), group = new T3.Group();
    // A see-through picture of the whole Earth, wrapped around the globe.
    function makeSheet(width, height) {
      var canvas = document.createElement('canvas'); canvas.width = width; canvas.height = width / 2;
      var texture = new T3.CanvasTexture(canvas);
      if (T3.SRGBColorSpace) texture.colorSpace = T3.SRGBColorSpace;
      texture.anisotropy = globe.renderer().capabilities.getMaxAnisotropy();
      var mesh = new T3.Mesh(new T3.SphereGeometry(radius * height, 128, 64), new T3.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
      mesh.rotation.y = -Math.PI / 2; group.add(mesh);
      return { mesh: mesh, texture: texture, ctx: canvas.getContext('2d'), k: width / 360, clear: function () { this.ctx.clearRect(0, 0, width, width / 2); } };
    }
    function trace(sheet, f) {
      sheet.ctx.beginPath();
      f.geometry.coordinates.forEach(function (poly) { poly.forEach(function (ring) { ring.forEach(function (p, i) { sheet.ctx[i ? 'lineTo' : 'moveTo']((p[0] + 180) * sheet.k, (90 - p[1]) * sheet.k); }); sheet.ctx.closePath(); }); });
    }
    var base = null, spot = null, lines = {};
    var linesOn = true, fine = false;   // from close up the dashes are longer than the bays they follow, so they go
    ['plain', 'dashed', 'hover', 'focus', 'today'].forEach(function (name) {
      lines[name] = new T3.LineSegments(new T3.BufferGeometry(), new T3.LineBasicMaterial({ color: name === 'hover' || name === 'focus' ? '#ffd993' : name === 'today' ? '#8fd0ff' : '#f3e6cc', transparent: true, opacity: name === 'plain' ? .72 : 1, depthWrite: false }));
      lines[name].frustumCulled = false; group.add(lines[name]);
    });
    var hatch = document.createElement('canvas'); hatch.width = hatch.height = 12;
    var hc = hatch.getContext('2d'); hc.strokeStyle = 'rgba(255,240,214,.55)'; hc.lineWidth = 2; hc.beginPath(); hc.moveTo(-3, 9); hc.lineTo(9, -3); hc.moveTo(3, 15); hc.lineTo(15, 3); hc.stroke();
    globe.scene().add(group);

    function outline(features, altitude, dashed) {
      var out = [], put = function (lng, lat) { var v = globe.getCoords(lat, lng, altitude); out.push(v.x, v.y, v.z); };
      features.forEach(function (f) {
        f.geometry.coordinates.forEach(function (poly) {
          poly.forEach(function (ring) {
            var run = 0;
            for (var i = 1; i < ring.length; i++) {
              var a = ring[i - 1], b = ring[i]; if (edge(a, b)) continue;
              // Long straight borders are bent with the surface instead of cutting through it.
              var length = Math.hypot(b[0] - a[0], b[1] - a[1]), step = dashed ? .35 : 1.5, n = Math.max(1, Math.ceil(length / step));
              for (var s = 0; s < n; s++) {
                if (dashed && Math.floor((run + s * length / n) / .5) % 2) continue;
                put(a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n); put(a[0] + (b[0] - a[0]) * (s + 1) / n, a[1] + (b[1] - a[1]) * (s + 1) / n);
              }
              run += length;
            }
          });
        });
      });
      return new Float32Array(out);
    }
    function set(name, points) { var g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(points, 3)); lines[name].geometry.dispose(); lines[name].geometry = g; lines[name].visible = points.length > 0; }
    return {
      draw: function (data) {
        if (!data) { if (base) base.mesh.visible = false; ['plain', 'dashed', 'hover'].forEach(function (n) { set(n, new Float32Array(0)); }); return; }
        if (!base) { base = makeSheet(small ? 2048 : 4096, 1.0025); base.hatch = base.ctx.createPattern(hatch, 'repeat'); }
        base.mesh.visible = true; base.clear();
        data.features.forEach(function (f) {
          trace(base, f);
          base.ctx.fillStyle = fill(f); base.ctx.fill('evenodd');
          if (f.properties.status) { base.ctx.fillStyle = base.hatch; base.ctx.fill('evenodd'); }
        });
        var soft = vague(data.year);
        lines.plain.material.opacity = [.72, .5, .34, .22][soft];
        if (soft) {
          base.ctx.strokeStyle = 'rgba(243,230,204,.3)'; base.ctx.lineJoin = 'round'; base.ctx.lineWidth = base.k * [0, .3, .6, .9][soft];
          data.features.forEach(function (f) { base.ctx.beginPath(); f.geometry.coordinates.forEach(function (poly) { poly.forEach(function (ring) { ring.forEach(function (p, i) { base.ctx[!i || edge(ring[i - 1], p) ? 'moveTo' : 'lineTo']((p[0] + 180) * base.k, (90 - p[1]) * base.k); }); }); }); base.ctx.stroke(); });
        }
        base.texture.needsUpdate = true;
        set('plain', outline(data.features.filter(function (f) { return !f.properties.status; }), .0035));
        set('dashed', outline(data.features.filter(function (f) { return f.properties.status; }), .0038, true));
        set('hover', new Float32Array(0));
      },
      hover: function (f) { set('hover', f ? outline([f], .0045) : new Float32Array(0)); },
      // The area one record is about.
      focus: function (features) {
        if (!features.length) { if (spot) spot.mesh.visible = false; set('focus', new Float32Array(0)); return; }
        if (!spot) spot = makeSheet(2048, 1.003);
        spot.mesh.visible = true; spot.clear(); spot.ctx.fillStyle = 'rgba(255,205,120,.3)';
        features.forEach(function (f) { trace(spot, f); spot.ctx.fill('evenodd'); });
        spot.texture.needsUpdate = true; set('focus', outline(features, .005));
      },
      today: function (features) { set('today', features ? outline(features, .0055) : new Float32Array(0)); },
      lines: function (on) { linesOn = on; lines.plain.visible = on; lines.dashed.visible = on && !fine; },
      // From close up the colors and lines give way to the ground itself. They are far too coarse for a city.
      fade: function (k) { if (base) base.mesh.material.opacity = k; if (spot) spot.mesh.material.opacity = k; group.visible = k > .01; fine = k < .6; lines.dashed.visible = linesOn && !fine; }
    };
  }

  /* ---------- Words ---------- */
  function title(p) { return esc(p.name) + (p.ruler ? '<small>' + esc(T('Ruled or held by')) + ' ' + esc(p.ruler) + '</small>' : '') + (p.status ? '<small class="is-' + p.status + '">' + esc(T(STATUS[p.status])) + '</small>' : ''); }
  function creditHtml(data) {
    var c = data.credit;
    return esc(T('Source')) + ': <a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.name) + '</a>, ' + (c.license_url ? '<a href="' + esc(c.license_url) + '" target="_blank" rel="license noopener">' + esc(c.license) + '</a>' : esc(T(c.license))) + '. ' + esc(es() && c.change === 'Simplified, and some names corrected.' ? 'Simplificado, con algunos nombres corregidos.' : T(c.change));
  }
  function cautions(y) { return index.cautions.filter(function (c) { return y >= c.from && y <= c.to; }).map(function (c) { return esc(T(c.text)) + ' '; }).join(''); }
  function noteHtml(key) {
    var note = index && index.notes[key]; if (!note) return '';
    return '<p class="oa-border-note">' + esc(T(note.text)) + '</p><p class="notes">' + note.sources.map(function (s) { return '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' · ') + '</p>';
  }

  /* ---------- Controls in the timeline, and the year on show ---------- */
  var hooks = null, current = null, wanted = null, tip = null;
  // hooks: {toPos, toYear, max, changed(data)}
  function connect(h) {
    hooks = h;
    var slide = $('b-slide'); if (!slide) return;
    slide.min = 0; slide.max = h.max; slide.step = 1;
    $('t-borders').addEventListener('click', function () { set(wanted == null ? h.first() : null); });
    $('b-off').addEventListener('click', function () { set(null); });
    slide.addEventListener('input', function () { set(h.toYear(+slide.value)); });
    $('b-year').addEventListener('change', function () { var y = parse(this.value); if (y == null) { this.value = fmt(wanted); return; } set(y); });
    $('b-prev').addEventListener('click', function () { step(-1); });
    $('b-next').addEventListener('click', function () { step(1); });
    $('b-only').addEventListener('change', function () { h.only(this.checked, wanted); });
    $('b-play').addEventListener('click', function () { reconstruction().then(function (r) { if (r) r.play(); }); });
    $('b-recon').addEventListener('click', function () { reconstruction().then(function (r) { if (r) r.toggle(); }); });
  }
  // The panel, its play button and its data load only when a reader asks for them.
  var asked = null;
  function reconstruction() {
    if (!asked) asked = new Promise(function (done, fail) {
      var s = document.createElement('script'); s.src = 'assets/js/reconstruction.js' + VERSION; s.onload = function () { done(window.OARecon); }; s.onerror = fail; document.head.appendChild(s);
    }).catch(function () { asked = null; $('b-status').textContent = T('Historical Reconstruction could not be loaded. Check your connection and try again.'); return null; });
    return asked;
  }
  function step(way) {
    var next = way > 0 ? changes.find(function (y) { return y > wanted; }) : changes.filter(function (y) { return y < wanted; }).pop();
    if (next == null && way < 0 && index) next = index.first;
    if (next != null) set(next);
  }
  function show() {
    var on = wanted != null;
    document.body.classList.toggle('oa-borders-on', on);
    if (!$('b-year')) return;
    $('t-borders').setAttribute('aria-pressed', String(on)); $('t-borders-row').hidden = !on; $('oa-borders-now').hidden = !on;
    if (!on) return;
    $('b-year').value = fmt(wanted); $('b-slide').value = hooks.toPos(wanted); $('b-slide').setAttribute('aria-valuetext', fmt(wanted));
    $('oa-borders-now-year').textContent = fmt(wanted);
    $('b-next').disabled = changes.length > 0 && !changes.some(function (y) { return y > wanted; });
    $('b-prev').disabled = !!index && wanted <= index.first;
  }
  function set(y, quiet) {
    wanted = y == null ? null : clamp(y); show();
    if (!quiet && hooks) hooks.year(wanted);
    if (wanted == null) { current = null; point(null); if (hooks) hooks.changed(null); tell(null); return Promise.resolve(null); }
    var asked = wanted;
    $('b-status').textContent = T('Loading borders…');
    return year(asked).then(function (data) {
      if (wanted !== asked) return null;
      current = data; show(); point(null);
      $('b-status').innerHTML = cautions(asked) + creditHtml(data);
      hooks.changed(data); tell(data); return data;
    }).catch(function () { if (wanted === asked) $('b-status').textContent = T('These borders could not be loaded. Check your connection and try again.'); return null; });
  }
  function tell(data) { document.dispatchEvent(new CustomEvent('oa-borders', { detail: data })); }
  // The name under the pointer.
  function point(f, x, y) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'oa-border-tip'; tip.hidden = true; document.body.appendChild(tip); }
    tip.hidden = !f; if (!f) return;
    if (tip._f !== f) { tip._f = f; tip.innerHTML = title(f.properties); }
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, x + 14) + 'px'; tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
  }

  window.OABorders = { hooks: function () { return hooks; }, fill: fill, vague: vague, json: json, reconstruction: reconstruction, changes: function () { return changes; },
    paint: function (fn) { paint = fn; if (current) hooks.changed(current); },
    connect: connect, set: set, year: year, shapes: shapes, start: start, wanted: function () { return wanted; }, current: function () { return current; }, at: at, contains: contains, edge: edge, globeLayer: globeLayer, title: title, creditHtml: creditHtml, noteHtml: noteHtml, cautions: cautions, point: point, format: fmt, parse: parse, status: STATUS, first: -500 };
})();
