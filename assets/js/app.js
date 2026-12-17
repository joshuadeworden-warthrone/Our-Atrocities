/* Our Atrocities: globe, filters, story panel and list view. No build step. */
(function () {
  'use strict';

  var TYPES = [
    ['genocide', 'Genocide', '#d7263d'],
    ['massacre', 'Massacre', '#f46036'],
    ['war-crime', 'War crime', '#e0a458'],
    ['torture-detention', 'Torture and detention abuse', '#c45bd6'],
    ['forced-removal', 'Forced removal and internment', '#4f9dde'],
    ['enslavement-forced-labor', 'Enslavement and forced labor', '#9b6b43'],
    ['repression', 'Repression', '#7bc47f'],
    ['covert-intervention', 'Covert intervention', '#8a8fa3'],
    ['protest-resistance', 'Protest and resistance', '#f2e94e'],
    ['covert-program', 'Covert program', '#5fd3c6'],
    ['human-experimentation', 'Human experimentation', '#e86fa5']
  ];
  var COVERT_TYPES = ['covert-program', 'human-experimentation', 'covert-intervention'];
  var THEORY_LEVELS = ['unproven', 'disproven'];
  var EVIDENCE = [
    ['established', 'Established'],
    ['well-documented', 'Well documented'],
    ['contested', 'Contested'],
    ['unproven', 'Unproven theory'],
    ['disproven', 'Disproven theory']
  ];
  var SECTION_TITLES = {
    what_happened: 'What happened',
    who_was_affected: 'Who was affected',
    what_the_records_show: 'What the records show',
    what_those_responsible_said: 'What those responsible said',
    what_is_disputed: 'What is disputed'
  };
  var TIER_NAMES = { 1: 'Primary record', 2: 'Investigation or scholarship', 3: 'Reference' };

  var typeInfo = {};
  TYPES.forEach(function (t) { typeInfo[t[0]] = { label: t[1], color: t[2] }; });
  var evidenceLabel = {};
  EVIDENCE.forEach(function (e) { evidenceLabel[e[0]] = e[1]; });

  var $ = function (id) { return document.getElementById(id); };
  var events = [];
  var shown = [];
  var globe = null;
  var acknowledged = {};
  var state = defaultState();
  var sortKey = 'year', sortDir = 1;
  var partyColor = {};
  var PARTY_PALETTE = ['#e0a458', '#4f9dde', '#d7263d', '#7bc47f', '#c45bd6', '#f2e94e', '#f46036', '#5fd3c6', '#9b6b43', '#8a8fa3'];
  var zoomScale = 1, zoomTimer = null;
  var learning = {}, media = {};
  var placeFeatures = null, places = { aliases: {}, states: {}, countries: {} };
  var yearMin = 1500, yearMax = new Date().getFullYear();

  function defaultState() {
    return { q: '', types: [], from: null, to: null, party: '', country: '', usstate: '', killed: 0, evidence: [], event: '', view: 'globe', color: 'type', covert: false };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function yearOf(s) { var m = String(s || '').match(/-?\d{3,4}/); return m ? parseInt(m[0], 10) : null; }
  function startYear(e) { return yearOf(e.date && e.date.start); }
  function endYear(e) { return yearOf(e.date && e.date.end) || startYear(e); }
  function killedHigh(e) { var k = e.scale && e.scale.killed; return k ? (k.high || k.low || 0) : 0; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function killedText(e) {
    var k = e.scale && e.scale.killed;
    if (!k) return 'Not estimated';
    return k.low === k.high ? fmt(k.low) : fmt(k.low) + ' to ' + fmt(k.high);
  }
  function markerColor(e) {
    if (isTheory(e)) return e.evidence_strength === 'disproven' ? '#7a7f8c' : '#b8bcc8';
    if (state.color === 'party') return partyColor[parties(e)[0]] || '#ffffff';
    return (typeInfo[e.type.primary] || {}).color || '#ffffff';
  }
  function countries(e) {
    return String((e.location && e.location.country) || '').split(/\s*;\s*/).filter(Boolean);
  }
  var NO_PARTY = /^no state party$/i;
  function parties(e) { return (e.responsible || []).map(function (r) { return r.party; }).filter(function (p) { return p && !NO_PARTY.test(p); }); }

  /* ---------- URL state ---------- */
  function readHash() {
    var s = defaultState();
    var p = new URLSearchParams(location.hash.replace(/^#/, ''));
    s.q = p.get('q') || '';
    s.types = (p.get('type') || '').split(',').filter(Boolean);
    s.from = p.get('from') ? parseInt(p.get('from'), 10) : null;
    s.to = p.get('to') ? parseInt(p.get('to'), 10) : null;
    s.party = p.get('party') || '';
    s.country = p.get('country') || '';
    s.killed = parseInt(p.get('killed') || '0', 10) || 0;
    s.evidence = (p.get('evidence') || '').split(',').filter(Boolean);
    s.event = p.get('event') || '';
    s.view = p.get('view') === 'list' ? 'list' : 'globe';
    s.color = p.get('color') === 'party' ? 'party' : 'type';
    s.usstate = p.get('state') || '';
    s.covert = p.get('section') === 'covert';
    return s;
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.types.length) p.set('type', state.types.join(','));
    if (state.from != null) p.set('from', state.from);
    if (state.to != null) p.set('to', state.to);
    if (state.party) p.set('party', state.party);
    if (state.country) p.set('country', state.country);
    if (state.killed) p.set('killed', state.killed);
    if (state.evidence.length) p.set('evidence', state.evidence.join(','));
    if (state.event) p.set('event', state.event);
    if (state.view === 'list') p.set('view', 'list');
    if (state.color === 'party') p.set('color', 'party');
    if (state.usstate) p.set('state', state.usstate);
    if (state.covert) p.set('section', 'covert');
    var h = p.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }

  /* ---------- Filtering ---------- */
  function isTheory(e) { return THEORY_LEVELS.indexOf(e.evidence_strength) !== -1; }
  function isCovert(e) {
    var ts = [e.type.primary].concat(e.type.secondary || []);
    return isTheory(e) || !!e.theory || ts.some(function (t) { return COVERT_TYPES.indexOf(t) !== -1; });
  }
  function matches(e) {
    if (state.covert && !isCovert(e)) return false;
    if (!state.covert && isTheory(e) && state.evidence.indexOf(e.evidence_strength) === -1) return false;
    if (!state.covert && e.theory && !parties(e).length) return false;
    if (state.usstate && e._state !== state.usstate) return false;
    if (state.q) {
      var hay = [e.title, e.location && e.location.name, e.location && e.location.country,
        (e.responsible || []).map(function (r) { return r.party + ' ' + (r.unit || ''); }).join(' ')].join(' ').toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
    }
    if (state.types.length) {
      var ts = [e.type.primary].concat(e.type.secondary || []);
      if (!ts.some(function (t) { return state.types.indexOf(t) !== -1; })) return false;
    }
    if (state.from != null && endYear(e) != null && endYear(e) < state.from) return false;
    if (state.to != null && startYear(e) != null && startYear(e) > state.to) return false;
    if (state.party && parties(e).indexOf(state.party) === -1) return false;
    if (state.country && countries(e).indexOf(state.country) === -1) return false;
    if (state.killed && killedHigh(e) < state.killed) return false;
    if (state.evidence.length && state.evidence.indexOf(e.evidence_strength) === -1) return false;
    return true;
  }
  function activeFilterCount() {
    var n = 0;
    if (state.q) n++;
    if (state.types.length) n++;
    if (state.from != null || state.to != null) n++;
    if (state.party) n++;
    if (state.country) n++;
    if (state.usstate) n++;
    if (state.killed) n++;
    if (state.evidence.length) n++;
    return n;
  }

  /* ---------- Filter controls ---------- */
  function buildChecks(container, items, key, withSwatch) {
    container.innerHTML = items.map(function (it) {
      var sw = withSwatch ? '<span class="swatch" style="background:' + it[2] + '"></span>' : '';
      return '<label><input type="checkbox" value="' + it[0] + '">' + sw + esc(it[1]) + '</label>';
    }).join('');
    container.addEventListener('change', function () {
      state[key] = Array.prototype.slice.call(container.querySelectorAll('input:checked')).map(function (i) { return i.value; });
      update();
    });
  }
  function fillSelect(sel, values) {
    values.sort().forEach(function (v) {
      var o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o);
    });
  }
  function syncControls() {
    $('f-q').value = state.q;
    $('f-from').value = state.from != null ? state.from : '';
    $('f-to').value = state.to != null ? state.to : '';
    $('f-party').value = state.party;
    $('f-country').value = state.country;
    $('f-killed').value = String(state.killed);
    $('f-color').value = state.color;
    $('f-state').value = state.usstate;
    document.body.classList.toggle('covert-mode', state.covert);
    $('toggle-covert').setAttribute('aria-pressed', state.covert ? 'true' : 'false');
    syncTimeline();
    Array.prototype.forEach.call($('f-type').querySelectorAll('input'), function (i) { i.checked = state.types.indexOf(i.value) !== -1; });
    Array.prototype.forEach.call($('f-evidence').querySelectorAll('input'), function (i) { i.checked = state.evidence.indexOf(i.value) !== -1; });
  }
  function setupFilters() {
    var usedTypes = {};
    events.forEach(function (e) { [e.type.primary].concat(e.type.secondary || []).forEach(function (t) { usedTypes[t] = 1; }); });
    buildChecks($('f-type'), TYPES.filter(function (t) { return usedTypes[t[0]]; }), 'types', true);
    buildChecks($('f-evidence'), EVIDENCE, 'evidence', false);

    var ps = {}, cs = {};
    events.forEach(function (e) { parties(e).forEach(function (p) { ps[p] = 1; }); countries(e).forEach(function (c) { cs[c] = 1; }); });
    fillSelect($('f-party'), Object.keys(ps));
    var partyCount = {};
    events.forEach(function (e) { parties(e).forEach(function (p) { partyCount[p] = (partyCount[p] || 0) + 1; }); });
    Object.keys(partyCount).sort(function (a, b) { return partyCount[b] - partyCount[a] || a.localeCompare(b); })
      .forEach(function (p, i) { partyColor[p] = PARTY_PALETTE[i % PARTY_PALETTE.length]; });
    $('f-color').addEventListener('change', function () { state.color = this.value; renderLegend(); refreshColors(); writeHash(); });
    fillSelect($('f-country'), Object.keys(cs));

    var years = events.map(startYear).filter(function (y) { return y != null; });
    yearMin = Math.floor(Math.min.apply(null, years) / 10) * 10;
    $('f-from').placeholder = yearMin;
    $('f-to').placeholder = new Date().getFullYear();

    $('f-q').addEventListener('input', function () { state.q = this.value.trim(); update(); renderSuggest(); });
    $('f-suggest').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-id]'); if (b) openStory(b.getAttribute('data-id'));
    });
    $('f-from').addEventListener('change', function () { state.from = this.value === '' ? null : parseInt(this.value, 10); syncTimeline(); update(); });
    $('f-to').addEventListener('change', function () { state.to = this.value === '' ? null : parseInt(this.value, 10); syncTimeline(); update(); });
    $('f-party').addEventListener('change', function () { state.party = this.value; update(); });
    $('f-country').addEventListener('change', function () { state.country = this.value; update(); });
    $('f-state').addEventListener('change', function () { state.usstate = this.value; update(); });
    $('toggle-covert').addEventListener('click', function () {
      state.covert = !state.covert;
      if (tour.active) endTour();
      syncControls(); update();
      showTopics(state.covert);
    });
    $('f-killed').addEventListener('change', function () { state.killed = parseInt(this.value, 10) || 0; update(); });
    $('reset-filters').addEventListener('click', function () {
      var keep = { event: state.event, view: state.view };
      state = defaultState(); state.event = keep.event; state.view = keep.view;
      syncControls(); update();
    });
    $('copy-link').addEventListener('click', function () {
      var btn = this;
      var done = function () { btn.textContent = 'Link copied'; setTimeout(function () { btn.textContent = 'Copy link to this view'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, function () { prompt('Copy this link', location.href); });
      else prompt('Copy this link', location.href);
    });
    var toggle = function (open) {
      $('filters').classList.toggle('open', open);
      $('toggle-filters').setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    $('toggle-filters').addEventListener('click', function () { toggle(!$('filters').classList.contains('open')); });
    $('close-filters').addEventListener('click', function () { toggle(false); });
  }

  /* ---------- Globe ---------- */
  function setupGlobe() {
    if (typeof Globe !== 'function') throw new Error('Globe library missing');
    globe = Globe()($('globe'))
      .globeImageUrl('assets/img/earth-blue-marble.jpg')
      .bumpImageUrl('assets/img/earth-topology.png')
      .backgroundImageUrl('assets/img/night-sky.png')
      .atmosphereColor('#7aa7ff')
      .atmosphereAltitude(0.18)
      .htmlLat(function (e) { return e.location.lat; })
      .htmlLng(function (e) { return e.location.lng; })
      .htmlAltitude(0.01)
      .htmlElement(nodeElement)
      .htmlTransitionDuration(0)
      .htmlElementVisibilityModifier(function (el, visible) { el.classList.toggle('behind', !visible); })
      .objectLat(function (e) { return e.location.lat; })
      .objectLng(function (e) { return e.location.lng; })
      .objectAltitude(0.03)
      .objectFacesSurface(true)
      .objectThreeObject(iconObject)
      .objectLabel(function (e) {
        var ti = typeInfo[e.type.primary] || {};
        return '<div style="background:rgba(10,14,24,.94);padding:7px 11px;border-radius:8px;font:13px system-ui;border:1px solid ' + markerColor(e) + '">' +
          '<span style="color:' + markerColor(e) + '">' + esc(glyph(e)) + ' ' + esc(isTheory(e) ? evidenceLabel[e.evidence_strength] : (ti.label || '')) + '</span><br>' +
          '<b>' + esc(e.title) + '</b><br><span style="opacity:.75">' + esc(e.date.display) + ' · click to open</span></div>';
      })
      .onObjectClick(function (e) { openStory(e.id); })
      .onObjectHover(function (e) {
        if (hoverObj) window.OAIcons.setHover(hoverObj, false);
        hoverObj = e ? iconCache[iconKey(e)] : null;
        if (hoverObj) window.OAIcons.setHover(hoverObj, true);
        $('globe').style.cursor = e ? 'pointer' : '';
      })
      .ringLat(function (e) { return e.location.lat; })
      .ringLng(function (e) { return e.location.lng; })
      .ringColor(function (e) { var c = markerColor(e); return function (t) { return hexA(c, 1 - t); }; })
      .ringMaxRadius(3)
      .ringPropagationSpeed(1.2)
      .ringRepeatPeriod(1800)
      .arcColor(function () { return ['rgba(224,164,88,0.15)', 'rgba(224,164,88,0.95)']; })
      .arcStroke(0.45)
      .arcDashLength(0.5)
      .arcDashGap(0.25)
      .arcDashAnimateTime(2200)
      .arcAltitudeAutoScale(0.35);

    if (window.topojson) {
      var getJson = function (u) { return fetch(u).then(function (r) { return r.json(); }); };
      var hovered = null;
      Promise.all([getJson('assets/vendor/countries-110m.json'), getJson('assets/vendor/us-states-10m.json').catch(function () { return null; })])
        .then(function (res) {
          var countries = topojson.feature(res[0], res[0].objects.countries).features;
          countries.forEach(function (f) { f.properties.kind = 'country'; });
          var states = [];
          if (res[1]) {
            states = topojson.feature(res[1], res[1].objects.states).features;
            states.forEach(function (f) { f.properties.kind = 'state'; });
          }
          placeFeatures = { countries: countries, states: states };
          assignPlaces();
          globe.polygonsData(countries.concat(states))
            .polygonAltitude(function (d) { return d.properties.kind === 'state' ? 0.005 : 0.004; })
            .polygonCapColor(function (d) {
              if (d !== hovered) return 'rgba(0,0,0,0)';
              return d.properties.kind === 'state' ? 'rgba(224,164,88,0.22)' : 'rgba(255,255,255,0.08)';
            })
            .polygonSideColor(function () { return 'rgba(0,0,0,0)'; })
            .polygonStrokeColor(function (d) { return d.properties.kind === 'state' ? 'rgba(224,164,88,0.55)' : 'rgba(255,255,255,0.35)'; })
            .polygonLabel(function (d) {
              return '<span style="font:12px system-ui;background:rgba(10,14,24,.85);padding:3px 7px;border-radius:5px">' +
                esc(d.properties.name) + (d.properties.kind === 'state' ? ' <span style="opacity:.7">(U.S. state)</span>' : '') + '</span>';
            })
            .onPolygonHover(function (d) {
              if (d && d.properties.kind === 'country' && d.properties.name === 'United States of America' && hovered && hovered.properties.kind === 'state') return;
              hovered = d || null;
              globe.polygonCapColor(globe.polygonCapColor());
            })
            .onPolygonClick(function (d) { openPlace(d); })
            .polygonsTransitionDuration(0);
        }).catch(function () { /* borders are optional */ });
    }

    if (typeof globe.onZoom === 'function') {
      globe.onZoom(function (pov) {
        if (window.OAIcons) window.OAIcons.setScale(Math.max(0.35, Math.min(2.2, pov.altitude * 0.85)));
        var z = Math.max(0.75, Math.min(1.35, 1.6 - pov.altitude * 0.35));
        $('globe').style.setProperty('--zoom', z.toFixed(2));
      });
    }
    var controls = globe.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    globe.pointOfView({ lat: 30, lng: -60, altitude: 2.4 });
    var stop = function () { controls.autoRotate = false; };
    $('globe').addEventListener('pointerdown', stop);
    $('globe').addEventListener('wheel', stop, { passive: true });
    window.addEventListener('resize', function () { globe.width(window.innerWidth).height(window.innerHeight); });
  }
  var nodeCache = {};
  function nodeSize(e) { var k = killedHigh(e); return Math.round(13 + (k ? Math.min(15, Math.log10(k + 1) * 2.6) : 0)); }
  function nodeElement(e) {
    var el = nodeCache[e.id];
    if (!el) {
      el = document.createElement('div');
      el.className = 'node-anchor';
      el.innerHTML = '<button type="button" class="node" aria-label="' + esc(e.title) + '"><span class="gem"></span></button>' +
        '<span class="node-shadow"></span><span class="node-label"><b>' + esc(e.title) + '</b><br>' + esc(e.date.display) + '</span>';
      el.querySelector('.node').addEventListener('click', function (ev) { ev.stopPropagation(); openStory(e.id); });
      el.style.setProperty('--d', (-(Object.keys(nodeCache).length * 0.37) % 3).toFixed(2) + 's');
      nodeCache[e.id] = el;
    }
    el.style.setProperty('--c', markerColor(e));
    el.style.setProperty('--s', nodeSize(e) + 'px');
    el.classList.toggle('theory', isTheory(e));
    el.classList.toggle('active', state.event === e.id);
    return el;
  }
  var iconCache = {}, hoverObj = null;
  function glyph(e) { var g = window.OAIcons ? window.OAIcons.glyphs : {}; return isTheory(e) ? (g.theory || '?') : (g[e.type.primary] || '◆'); }
  function iconKey(e) { return e.id + '|' + markerColor(e); }
  function iconObject(e) {
    var k = iconKey(e);
    if (!iconCache[k]) {
      var kd = killedHigh(e);
      iconCache[k] = window.OAIcons.make(e, e.type.primary, markerColor(e), { theory: isTheory(e), size: 1 + (kd ? Math.min(0.8, Math.log10(kd + 1) * 0.12) : 0) });
    }
    return iconCache[k];
  }
  function setNodes(list) {
    if (!globe) return;
    if (window.OAIcons) {
      var keys = {}; list.forEach(function (e) { keys[iconKey(e)] = 1; });
      window.OAIcons.prune(function (o) { return o.userData.event && keys[iconKey(o.userData.event)] && iconCache[iconKey(o.userData.event)] === o; });
      globe.objectsData(list.slice());
      return;
    }
    list.forEach(nodeElement);
    globe.htmlElementsData(list.slice());
  }
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(2) + ')';
  }

  /* ---------- Legend and list ---------- */
  function renderLegend() {
    if (state.color === 'party') {
      $('legend').innerHTML = Object.keys(partyColor).slice(0, 10).map(function (p) {
        return '<div><span class="swatch" style="background:' + partyColor[p] + '"></span>' + esc(p) + '</div>';
      }).join('');
      return;
    }
    var used = {};
    events.forEach(function (e) { used[e.type.primary] = 1; });
    $('legend').innerHTML = TYPES.filter(function (t) { return used[t[0]]; }).map(function (t) {
      var gl = window.OAIcons ? window.OAIcons.glyphs[t[0]] : '';
      return '<div>' + (gl ? '<span class="glyph" style="color:' + t[2] + '">' + gl + '</span>' : '<span class="swatch" style="background:' + t[2] + '"></span>') + esc(t[1]) + '</div>';
    }).join('');
  }
  function renderList() {
    var key = {
      title: function (e) { return e.title.toLowerCase(); },
      year: function (e) { return startYear(e) || 0; },
      country: function (e) { return e.location.country; },
      type: function (e) { return (typeInfo[e.type.primary] || {}).label || ''; },
      killed: killedHigh,
      evidence: function (e) { return EVIDENCE.findIndex(function (x) { return x[0] === e.evidence_strength; }); }
    }[sortKey];
    var rows = shown.slice().sort(function (a, b) { var x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * sortDir; });
    Array.prototype.forEach.call(document.querySelectorAll('.list .sort'), function (b) {
      if (b.getAttribute('data-sort') === sortKey) b.setAttribute('aria-sort', sortDir > 0 ? 'ascending' : 'descending');
      else b.removeAttribute('aria-sort');
    });
    $('list-body').innerHTML = rows.map(function (e) {
      return '<tr tabindex="0" data-id="' + esc(e.id) + '"><td><b>' + esc(e.title) + '</b></td><td>' + esc(e.date.display) +
        '</td><td>' + esc(e.location.country) + '</td><td>' + esc((typeInfo[e.type.primary] || {}).label || e.type.primary) +
        '</td><td>' + esc(killedText(e)) + '</td><td>' + esc(evidenceLabel[e.evidence_strength] || '') + '</td></tr>';
    }).join('') || '<tr><td colspan="6">No events match these filters.</td></tr>';
  }
  function setupList() {
    var open = function (ev) { var tr = ev.target.closest('tr[data-id]'); if (tr) openStory(tr.getAttribute('data-id')); };
    $('list-body').addEventListener('click', open);
    $('list-body').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(ev); } });
    Array.prototype.forEach.call(document.querySelectorAll('.list .sort'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-sort');
        if (k === sortKey) sortDir = -sortDir; else { sortKey = k; sortDir = k === 'killed' ? -1 : 1; }
        renderList();
      });
    });
    $('view-globe').addEventListener('click', function () { setView('globe'); });
    $('view-list').addEventListener('click', function () { setView('list'); });
  }
  function setView(v) {
    state.view = globe ? v : 'list';
    $('list').hidden = state.view !== 'list';
    $('view-list').classList.toggle('active', state.view === 'list');
    $('view-globe').classList.toggle('active', state.view === 'globe');
    $('view-list').setAttribute('aria-pressed', state.view === 'list');
    $('view-globe').setAttribute('aria-pressed', state.view === 'globe');
    writeHash();
  }

  /* ---------- Story panel ---------- */
  function sourceRef(e, sid) {
    var i = (e.sources || []).findIndex(function (s) { return s.id === sid; });
    return i === -1 ? '' : ' <a href="#src-' + esc(e.id) + '-' + esc(sid) + '" class="ref">[' + (i + 1) + ']</a>';
  }
  function storyHtml(e) {
    var s = e.sections || {};
    var h = '<button type="button" class="icon close" aria-label="Close">&times;</button>';
    h += '<h2><span class="eyebrow">' + esc((typeInfo[e.type.primary] || {}).label || '') + ' · ' + esc(e.date.display) + '</span>' + esc(e.title) + '</h2>';
    h += '<p class="meta">' + esc(e.date.display) + ' · ' + esc(e.location.name) + '</p>';
    h += '<p class="meta">Responsible: ' + esc((e.responsible || []).map(function (r) { return r.party + (r.unit ? ' (' + r.unit + ')' : ''); }).join('; ')) + '</p>';
    h += [e.type.primary].concat(e.type.secondary || []).map(function (t) {
      var ti = typeInfo[t] || { label: t, color: '#888' };
      return '<span class="tag" style="border-color:' + ti.color + '">' + esc(ti.label) + '</span>';
    }).join('');
    h += '<span class="tag">Evidence: ' + esc(evidenceLabel[e.evidence_strength] || e.evidence_strength) + '</span>';
    h += '<span class="tag">Killed: ' + esc(killedText(e)) + '</span>';
    h += figureHtml(e, false);
    if (e.evidence_strength === 'disproven') h += '<div class="banner theory disproven"><b>Disproven theory.</b> Official investigations and independent experts directly refute the core claim. It is listed so readers can see what the evidence shows.</div>';
    else if (e.evidence_strength === 'unproven') h += '<div class="banner theory"><b>Theory, not established fact.</b> The record does not settle the core claim either way. Below is what is and is not supported.</div>';
    if (e.status !== 'published') h += '<div class="banner">Draft under review. Facts and quotes are still being checked against the sources below.</div>';

    ['what_happened', 'who_was_affected', 'what_the_records_show'].forEach(function (k) {
      if (s[k]) h += '<h3>' + SECTION_TITLES[k] + '</h3><p>' + esc(s[k]) + '</p>';
    });
    var said = (s.what_those_responsible_said || []).filter(function (q) { return q.quote; });
    if (said.length) {
      h += '<h3>' + SECTION_TITLES.what_those_responsible_said + '</h3>';
      said.forEach(function (q) {
        h += '<blockquote>“' + esc(q.quote) + '”<cite>' + esc(q.speaker) + (q.date ? ', ' + esc(q.date) : '') + sourceRef(e, q.source_id) + '</cite></blockquote>';
      });
    }
    var disp = (s.what_is_disputed || []).filter(function (d) { return d.question; });
    if (disp.length) {
      h += '<h3>' + SECTION_TITLES.what_is_disputed + '</h3>';
      disp.forEach(function (d) {
        h += '<p><b>' + esc(d.question) + '</b></p><ul>' + (d.positions || []).map(function (p) {
          return '<li>' + esc(p.view) + sourceRef(e, p.source_id) + '</li>';
        }).join('') + '</ul>';
      });
    }
    if (e.theory && e.theory.claim) {
      var item = function (x) {
        if (typeof x === 'string') return '<li>' + esc(x) + '</li>';
        var ids = x.sources_for || (x.source_id ? [x.source_id] : []);
        return '<li>' + esc(x.text || x.claim || '') + ids.map(function (id) { return sourceRef(e, id); }).join('') + '</li>';
      };
      h += '<h3>The claim</h3><p>' + esc(e.theory.claim) + '</p>';
      if ((e.theory.what_is_supported || []).length) h += '<div class="verdict yes"><b>What the record supports</b><ul>' + e.theory.what_is_supported.map(item).join('') + '</ul></div>';
      if ((e.theory.what_is_not_supported || []).length) h += '<div class="verdict no"><b>What the record does not support</b><ul>' + e.theory.what_is_not_supported.map(item).join('') + '</ul></div>';
    }
    var dc = (e.declassified || []).filter(function (d) { return d.what; });
    if (dc.length) {
      h += '<h3>How it came to light</h3><ol class="key-dates">' + dc.map(function (d) {
        return '<li><b>' + esc(d.date) + '</b> ' + esc(d.what) + sourceRef(e, d.source_id) + '</li>';
      }).join('') + '</ol>';
    }
    var tl = (e.timeline || []).filter(function (t) { return t.event; });
    if (tl.length) {
      h += '<h3>Key dates</h3><ol class="key-dates">' + tl.map(function (t) {
        return '<li><b>' + esc(t.date) + '</b> ' + esc(t.event) + sourceRef(e, t.source_id) + '</li>';
      }).join('') + '</ol>';
    }
    var qs = (e.questions_to_consider || []).filter(Boolean);
    if (qs.length) {
      h += '<h3>Questions to consider</h3><ul class="questions">' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>';
    }
    h += learningHtml(e);
    h += '<h3>Check for yourself</h3><ol>' + (e.sources || []).map(function (src) {
      var arch = src.archived_url ? ' · <a href="' + esc(src.archived_url) + '" rel="noopener" target="_blank">archived copy</a>' : '';
      return '<li id="src-' + esc(e.id) + '-' + esc(src.id) + '"><a href="' + esc(src.url) + '" rel="noopener" target="_blank">' + esc(src.title) + '</a>, ' +
        esc(src.publisher) + '. <span class="notes">' + esc(TIER_NAMES[src.tier] || '') + arch + '</span></li>';
    }).join('') + '</ol>';
    h += '<p class="notes">Last checked ' + esc(e.last_checked) + '. <a href="events/' + esc(e.id) + '.html">Permanent page</a> · ' +
      '<a href="https://github.com/joshuadeworden-warthrone/our-atrocities/issues/new?title=' + encodeURIComponent('Correction: ' + e.title) + '" rel="noopener" target="_blank">Report an error</a></p>';
    return h;
  }
  function ordered() {
    return shown.slice().sort(function (a, b) { return (startYear(a) || 0) - (startYear(b) || 0); });
  }
  function navHtml(e) {
    var list = ordered(), i = list.findIndex(function (x) { return x.id === e.id; });
    var prev = i > 0 ? list[i - 1] : null, next = i !== -1 && i < list.length - 1 ? list[i + 1] : null;
    return '<div class="story-nav">' +
      (prev ? '<button type="button" data-go="' + esc(prev.id) + '" title="' + esc(prev.title) + '">&larr; Earlier</button>' : '') +
      (next ? '<button type="button" data-go="' + esc(next.id) + '" title="' + esc(next.title) + '">Later &rarr;</button>' : '') +
      '<button type="button" data-share="1">Share</button></div>';
  }
  function share(e, btn) {
    var url = location.href.split('#')[0] + 'events/' + e.id + '.html';
    url = url.replace('index.htmlevents/', 'events/');
    if (navigator.share) { navigator.share({ title: e.title, url: url }).catch(function () {}); return; }
    var done = function () { btn.textContent = 'Link copied'; };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link', url); });
    else prompt('Copy this link', url);
  }
  /* ---------- Camera flights ---------- */
  var flight = 0;
  function framing(e, altitude) {
    var narrow = window.innerWidth <= 700;
    var storyOpen = !$('story').hidden;
    var lngShift = !narrow && storyOpen ? altitude * 14 : 0;
    var latShift = narrow ? altitude * 10 : 0;
    return { lat: e.location.lat - latShift, lng: e.location.lng + lngShift, altitude: altitude };
  }
  function flyTo(e) {
    if (!globe || state.view !== 'globe') return;
    var my = ++flight;
    globe.controls().autoRotate = false;
    var cur = globe.pointOfView();
    var high = Math.max(cur.altitude, 1.8);
    var near = framing(e, 0.55);
    var dist = Math.abs(cur.lat - e.location.lat) + Math.abs(((cur.lng - e.location.lng + 540) % 360) - 180);
    var turn = dist > 25 ? 1100 : 300;
    globe.pointOfView({ lat: near.lat, lng: near.lng, altitude: high }, turn);
    setTimeout(function () { if (my === flight) globe.pointOfView(near, 1700); }, turn + 50);
  }
  function flyOut(pov) {
    if (!globe) return;
    flight++;
    var cur = globe.pointOfView();
    globe.pointOfView(pov || { lat: cur.lat, lng: cur.lng, altitude: 2.2 }, 1400);
  }

  function openStory(id, opts) {
    var e = events.find(function (x) { return x.id === id; });
    if (!e) return;
    state.event = id; writeHash();
    Object.keys(nodeCache).forEach(function (k) { nodeCache[k].classList.toggle('active', k === id); });
    if (window.OAIcons) window.OAIcons.setActive(id);
    var el = $('story');
    if (e.content_warning && !acknowledged[id]) {
      el.innerHTML = '<button type="button" class="icon close" aria-label="Close">&times;</button>' +
        '<div class="warning"><h2>' + esc(e.title) + '</h2><p>This account describes killing and abuse in factual detail.</p>' +
        '<button type="button" id="ack">Continue reading</button></div>';
    } else {
      el.innerHTML = storyHtml(e) + navHtml(e);
    }
    if (window.innerWidth <= 700) { $('filters').classList.remove('open'); $('toggle-filters').setAttribute('aria-expanded', 'false'); }
    if (tour.active && window.innerWidth <= 700) $('tour').hidden = true;
    el.hidden = false;
    el.scrollTop = 0;
    el.focus();
    var ack = $('ack');
    if (ack) ack.addEventListener('click', function () { acknowledged[id] = true; openStory(id, { noFly: true }); });
    el.querySelector('.close').addEventListener('click', closeStory);
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () { if (tour.active) endTour(); openStory(b.getAttribute('data-go')); });
    });
    bindLearning(e, el);
    var sb = el.querySelector('[data-share]');
    if (sb) sb.addEventListener('click', function () { share(e, sb); });
    if (!opts || !opts.noFly) flyTo(e);
  }
  function closeStory() {
    var wasOpen = !$('story').hidden;
    $('story').hidden = true;
    if (wasOpen && !tour.active) flyOut();
    if (tour.active) $('tour').hidden = false;
    state.event = ''; writeHash();
    Object.keys(nodeCache).forEach(function (k) { nodeCache[k].classList.remove('active'); });
    if (window.OAIcons) window.OAIcons.setActive(null);
  }

  /* ---------- Timeline ---------- */
  var BINS = 40;
  function binOf(y) { return Math.min(BINS - 1, Math.max(0, Math.floor((y - yearMin) / ((yearMax - yearMin + 1) / BINS)))); }
  function setupTimeline() {
    [$('t-from'), $('t-to')].forEach(function (r) { r.min = yearMin; r.max = yearMax; r.step = 1; });
    var onInput = function () {
      var a = parseInt($('t-from').value, 10), b = parseInt($('t-to').value, 10);
      if (a > b) { if (this === $('t-from')) { a = b; $('t-from').value = a; } else { b = a; $('t-to').value = b; } }
      state.from = a <= yearMin ? null : a;
      state.to = b >= yearMax ? null : b;
      $('f-from').value = state.from != null ? state.from : '';
      $('f-to').value = state.to != null ? state.to : '';
      update();
    };
    $('t-from').addEventListener('input', onInput);
    $('t-to').addEventListener('input', onInput);
  }
  function syncTimeline() {
    $('t-from').value = state.from != null ? state.from : yearMin;
    $('t-to').value = state.to != null ? state.to : yearMax;
  }
  function renderHistogram() {
    var counts = new Array(BINS).fill(0), on = new Array(BINS).fill(false);
    var shownIds = {};
    shown.forEach(function (e) { shownIds[e.id] = 1; });
    events.forEach(function (e) {
      var a = startYear(e), b = endYear(e);
      if (a == null) return;
      for (var i = binOf(a); i <= binOf(b); i++) { counts[i]++; if (shownIds[e.id]) on[i] = true; }
    });
    var cur = {};
    var te = tourEventId && events.find(function (e) { return e.id === tourEventId; });
    if (te && startYear(te) != null) for (var j = binOf(startYear(te)); j <= binOf(endYear(te)); j++) cur[j] = true;
    var max = Math.max.apply(null, counts) || 1;
    $('histogram').innerHTML = counts.map(function (c, i) {
      return '<div' + (cur[i] ? ' class="cur"' : on[i] ? ' class="on"' : '') + ' style="height:' + Math.round(c / max * 100) + '%"></div>';
    }).join('');
    $('t-from-label').textContent = state.from != null ? state.from : yearMin;
    $('t-to-label').textContent = state.to != null ? state.to : yearMax;
    $('t-count').textContent = shown.length + ' of ' + events.length + ' events';
  }

  /* ---------- Search suggestions ---------- */
  function renderSuggest() {
    var box = $('f-suggest');
    if (!state.q) { box.innerHTML = ''; return; }
    box.innerHTML = shown.slice(0, 6).map(function (e) {
      return '<button type="button" data-id="' + esc(e.id) + '">' + esc(e.title) + ' <small>' + esc(e.date.display) + '</small></button>';
    }).join('');
  }

  /* ---------- About ---------- */
  function setupAbout() {
    var open = function () { $('about').hidden = false; $('about-start').focus(); };
    var close = function () { $('about').hidden = true; try { localStorage.setItem('oa-seen-about', '1'); } catch (e) {} };
    $('open-about').addEventListener('click', open);
    $('about-start').addEventListener('click', close);
    $('about').addEventListener('click', function (ev) { if (ev.target === $('about')) close(); });
    var seen = false;
    try { seen = localStorage.getItem('oa-seen-about') === '1'; } catch (e) {}
    if (!seen && !state.event) open();
    return close;
  }
  function refreshColors() {
    if (globe) { setNodes(shown); globe.ringsData(shown.slice()); }
  }

  /* ---------- Topic cards (Covert & theories) ---------- */
  var TOPIC_GROUPS = [
    ['Documented secret programs', function (e) { return !isTheory(e) && e.type.primary === 'covert-program'; }],
    ['Human experimentation', function (e) { return !isTheory(e) && e.type.primary === 'human-experimentation'; }],
    ['Covert interventions abroad', function (e) { return !isTheory(e) && e.type.primary === 'covert-intervention'; }],
    ['Other documented cases', function (e) { return !isTheory(e); }],
    ['Unproven theories', function (e) { return e.evidence_strength === 'unproven'; }],
    ['Disproven theories', function (e) { return e.evidence_strength === 'disproven'; }]
  ];
  function teaser(e) {
    var t = (e.theory && e.theory.claim) ? 'The claim: ' + e.theory.claim : ((e.sections && e.sections.what_happened) || '');
    return t.length > 150 ? t.slice(0, 147).replace(/\s+\S*$/, '') + '…' : t;
  }
  function renderTopics() {
    var pool = events.filter(function (e) { return isCovert(e) && matches(e); });
    var used = {};
    var html = TOPIC_GROUPS.map(function (g) {
      var list = pool.filter(function (e) { return !used[e.id] && g[1](e); });
      list.forEach(function (e) { used[e.id] = 1; });
      if (!list.length) return '';
      list.sort(function (a, b) { return (startYear(a) || 0) - (startYear(b) || 0); });
      return '<section class="topic-group"><h3>' + esc(g[0]) + ' <small>' + list.length + '</small></h3><div class="topic-grid">' +
        list.map(function (e) {
          return '<button type="button" class="topic-card" data-go="' + esc(e.id) + '" style="--c:' + markerColor(e) + '">' +
            '<span class="badge ' + esc(e.evidence_strength) + '">' + esc(evidenceLabel[e.evidence_strength] || e.evidence_strength) + '</span>' +
            '<b>' + esc(e.title) + '</b><span class="yrs">' + esc(e.date.display) + '</span>' +
            '<span class="teaser">' + esc(teaser(e)) + '</span></button>';
        }).join('') + '</div></section>';
    }).join('');
    $('topics-body').innerHTML = html || '<p class="notes">No topics match the current filters.</p>';
  }
  function showTopics(open) {
    var on = state.covert;
    $('topics').hidden = !(on && open);
    $('topics-open').hidden = !(on && !open);
    if (on && open) renderTopics();
  }
  function setupTopics() {
    $('topics-body').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-go]'); if (!b) return;
      if (window.innerWidth <= 700) showTopics(false);
      openStory(b.getAttribute('data-go'));
    });
    $('topics-close').addEventListener('click', function () { showTopics(false); });
    $('topics-open').addEventListener('click', function () { showTopics(true); });
  }

  /* ---------- Places ---------- */
  function ringContains(ring, x, y) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function featureContains(f, lng, lat) {
    var g = f.geometry; if (!g) return false;
    var polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    return polys.some(function (poly) {
      if (!ringContains(poly[0], lng, lat)) return false;
      for (var k = 1; k < poly.length; k++) if (ringContains(poly[k], lng, lat)) return false;
      return true;
    });
  }
  function countryName(f) { var n = f.properties.name; return places.aliases[n] || n; }
  function assignPlaces() {
    if (!placeFeatures) return;
    events.forEach(function (e) {
      var lat = e.location.lat, lng = e.location.lng;
      var st = placeFeatures.states.find(function (f) { return featureContains(f, lng, lat); });
      e._state = st ? st.properties.name : '';
    });
    var sel = $('f-state'), keep = state.usstate;
    sel.innerHTML = '<option value="">Any</option>';
    var names = {};
    events.forEach(function (e) { if (e._state) names[e._state] = 1; });
    fillSelect(sel, Object.keys(names));
    sel.value = keep;
    update();
  }
  function eventsIn(f) {
    if (f.properties.kind === 'state') return events.filter(function (e) { return e._state === f.properties.name; });
    var name = countryName(f);
    return events.filter(function (e) { return countries(e).indexOf(name) !== -1 || featureContains(f, e.location.lng, e.location.lat); });
  }
  function eventsBy(f) {
    if (f.properties.kind === 'state') return [];
    var name = countryName(f);
    return events.filter(function (e) { return parties(e).indexOf(name) !== -1; });
  }
  function eventButtons(list) {
    return '<ul class="place-events">' + list.slice().sort(function (a, b) { return (startYear(a) || 0) - (startYear(b) || 0); }).map(function (e) {
      return '<li><button type="button" data-go="' + esc(e.id) + '">' + esc(e.title) + ' <small>' + esc(e.date.display) + '</small></button></li>';
    }).join('') + '</ul>';
  }
  function openPlace(f) {
    if (!f) return;
    if (tour.active) return;
    var isState = f.properties.kind === 'state';
    var name = isState ? f.properties.name : countryName(f);
    var info = isState ? places.states[name] : places.countries[name];
    var visible = function (e) { return state.covert || !isTheory(e); };
    var here = eventsIn(f).filter(visible), by = eventsBy(f).filter(visible);
    var h = '<button type="button" class="icon close" aria-label="Close">&times;</button>';
    h += '<h2>' + esc(name) + '</h2><p class="meta">' + esc(info && info.kind ? info.kind : (isState ? 'U.S. state' : 'Country')) + '</p>';
    if (info) {
      h += '<dl class="place-facts">';
      if (info.capital) h += '<dt>Capital</dt><dd>' + esc(info.capital) + '</dd>';
      if (info.statehood) h += '<dt>Statehood</dt><dd>' + esc(info.statehood) + '</dd>';
      h += '</dl>';
      if (info.summary) h += '<p>' + esc(info.summary) + '</p>';
    }
    h += '<h3>Events on the map here</h3>';
    h += here.length ? eventButtons(here) : '<p class="notes">No events on the map are located here yet.</p>';
    if (here.length) {
      var canFilter = isState || $('f-country').querySelector('option[value="' + name.replace(/"/g, '') + '"]');
      if (canFilter) h += '<p><button type="button" id="place-filter">Show only events here</button></p>';
    }
    if (by.length) {
      h += '<h3>Events where ' + esc(name) + ' was responsible</h3>' + eventButtons(by);
      h += '<p><button type="button" id="place-party">Show only these on the map</button></p>';
    }
    var el = $('story');
    el.innerHTML = h;
    if (window.innerWidth <= 700) { $('filters').classList.remove('open'); }
    el.hidden = false; el.scrollTop = 0; el.focus();
    el.querySelector('.close').addEventListener('click', closeStory);
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () { openStory(b.getAttribute('data-go')); });
    });
    var pf = $('place-filter');
    if (pf) pf.addEventListener('click', function () {
      if (isState) state.usstate = name; else state.country = name;
      syncControls(); update();
    });
    var pp = $('place-party');
    if (pp) pp.addEventListener('click', function () { state.party = name; syncControls(); update(); });
    if (globe) { globe.controls().autoRotate = false; }
  }

  window.OurAtrocities = {
    openPlace: function (name) {
      if (!placeFeatures) return false;
      var f = placeFeatures.states.concat(placeFeatures.countries).find(function (x) { return x.properties.name === name || countryName(x) === name; });
      openPlace(f); return !!f;
    }
  };

  /* ---------- Guided tour ---------- */
  var tours = {};
  var tour = { active: false, name: '', steps: [], i: -1, def: null, progress: null };
  function tourSteps(def) {
    var byId = {};
    events.forEach(function (e) { byId[e.id] = e; });
    return def.steps.filter(function (s) { return byId[s.event]; }).map(function (s) {
      return { event: byId[s.event], text: s.text, chapter: s.chapter || '' };
    });
  }
  function loadProgress(name) {
    try { return JSON.parse(localStorage.getItem('oa-tour-' + name + '-pos')) || { i: -1 }; }
    catch (e) { return { i: -1 }; }
  }
  function saveProgress() {
    try { localStorage.setItem('oa-tour-' + tour.name + '-pos', JSON.stringify({ i: tour.i })); } catch (e) {}
  }
  var study = (function () { try { return JSON.parse(localStorage.getItem('oa-learning')) || {}; } catch (e) { return {}; } })();
  study.answers = study.answers || {}; study.notes = study.notes || {};
  function saveStudy() { try { localStorage.setItem('oa-learning', JSON.stringify(study)); } catch (e) {} }
  function startTour(name, resume) {
    var def = tours[name];
    if (!def) return;
    closeAboutPanel();
    $('story').hidden = true;
    if (state.view !== 'globe') setView('globe');
    var progress = loadProgress(name);
    var steps = tourSteps(def);
    tour = { active: true, name: name, def: def, steps: steps, i: -1 };
    if (resume && progress.i >= 0 && progress.i < steps.length) tour.i = progress.i;
    document.body.classList.add('touring');
    $('tour').hidden = false;
    renderTour();
  }
  function endTour() {
    tour.active = false;
    tourEventId = null;
    document.body.classList.remove('touring');
    $('tour').hidden = true;
    if (globe) globe.arcsData([]);
    setNodes(shown);
    renderHistogram();
    flyOut();
  }
  function goTo(i) { tour.i = i; renderTour(); }
  function renderDots() {
    var n = tour.steps.length;
    $('tour-dots').innerHTML = tour.steps.map(function (s, k) {
      var cls = k === tour.i ? 'current' : (k < tour.i ? 'done' : '');
      var q = (learning[s.event.id] || {}).question, a = study.answers[s.event.id];
      if (q && a === q.answer) cls += ' correct';
      return '<button type="button" role="tab" class="' + cls + '" data-i="' + k + '" aria-label="Stop ' + (k + 1) + ' of ' + n + ': ' + esc(s.event.title) + '"' +
        (k === tour.i ? ' aria-selected="true"' : '') + ' title="' + esc(s.event.title) + '"></button>';
    }).join('');
  }
  function quizHtml(e) {
    var q = (learning[e.id] || {}).question; if (!q) return '';
    var a = study.answers[e.id];
    var answered = a != null;
    var h = '<div class="quiz"><h4>Check your understanding</h4><p>' + esc(q.prompt) + '</p><div class="opts">';
    q.options.forEach(function (o, k) {
      var cls = answered ? (k === q.answer ? 'right' : (k === a ? 'wrong' : '')) : '';
      h += '<button type="button" data-opt="' + k + '" class="' + cls + '"' + (answered ? ' disabled' : '') + '>' + esc(o) + '</button>';
    });
    h += '</div>';
    if (answered) h += '<p class="feedback"><b>' + (a === q.answer ? 'Correct.' : 'Not quite.') + '</b> ' + esc(q.explain) + '</p>';
    return h + '</div>';
  }
  function reflectHtml(e) {
    var r = (learning[e.id] || {}).reflect; if (!r) return '';
    var note = study.notes[e.id] || '';
    return '<div class="reflect"><h4>Think about it</h4><p>' + esc(r) + '</p>' +
      '<label class="visually-hidden" for="story-note">Your thoughts</label>' +
      '<textarea id="story-note" placeholder="Write a sentence or two. Your notes stay on this device.">' + esc(note) + '</textarea>' +
      '<span class="saved" id="story-saved"></span></div>';
  }
  function learningHtml(e) {
    var q = quizHtml(e), r = reflectHtml(e);
    return q || r ? '<h3>Learn more</h3>' + q + r : '';
  }
  function bindLearning(e, root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-opt]'), function (b) {
      b.addEventListener('click', function () {
        study.answers[e.id] = parseInt(b.getAttribute('data-opt'), 10); saveStudy();
        var box = root.querySelector('.quiz'); var tmp = document.createElement('div'); tmp.innerHTML = quizHtml(e);
        box.replaceWith(tmp.firstChild); bindLearning(e, root);
        var fb = root.querySelector('.quiz .feedback'); if (fb) fb.scrollIntoView({ block: 'nearest' });
        if (tour.active) renderDots();
      });
    });
    var ta = root.querySelector('#story-note'), timer;
    if (ta && !ta._bound) {
      ta._bound = true;
      ta.addEventListener('input', function () {
        study.notes[e.id] = ta.value; clearTimeout(timer);
        timer = setTimeout(function () { saveStudy(); var sv = $('story-saved'); if (sv) sv.textContent = 'Saved on this device'; }, 400);
      });
    }
  }
  function figureHtml(e, small) {
    var m = (media[e.id] || [])[0]; if (!m) return '';
    return '<figure class="' + (small ? 'thumb' : 'photo') + '"><img src="' + esc(m.src) + '" alt="' + esc(m.alt || '') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest(\'figure\').remove()">' +
      (small ? '' : '<figcaption>' + esc(m.caption || '') + ' <a href="' + esc(m.link) + '" target="_blank" rel="noopener">' + esc(m.credit || 'Source') + '</a></figcaption>') + '</figure>';
  }
  function summaryHtml() {
    var asked = tour.steps.filter(function (s) { return (learning[s.event.id] || {}).question && study.answers[s.event.id] != null; });
    var right = asked.filter(function (s) { return study.answers[s.event.id] === learning[s.event.id].question.answer; }).length;
    var notes = tour.steps.filter(function (s) { return (study.notes[s.event.id] || '').trim(); });
    var h = '<p>You moved through ' + tour.steps.length + ' turning points.</p>';
    if (asked.length) h += '<div class="summary-score">' + right + ' of ' + asked.length + '</div><p>questions answered correctly in the full stories.</p>';
    else h += '<p class="notes">Open any stop\'s full story to answer its question and add your own notes.</p>';
    if (notes.length) {
      h += '<h3 class="tour-step">Your notes</h3><dl class="summary-notes">' + notes.map(function (s) {
        return '<dt>' + esc(s.event.title) + '</dt><dd>' + esc(study.notes[s.event.id]) + '</dd>';
      }).join('') + '</dl><p><button type="button" id="copy-notes">Copy my notes</button></p>';
    }
    h += '<p>' + esc(tour.def.outro) + '</p>';
    return h;
  }
  function renderTour() {
    var n = tour.steps.length, i = tour.i;
    var intro = i < 0, outro = i >= n;
    saveProgress();
    renderDots();
    $('tour-back').disabled = intro;
    $('tour-read').hidden = intro || outro;
    $('tour-next').innerHTML = intro ? 'Begin &rarr;' : outro ? 'Finish' : (i === n - 1 ? 'See my results &rarr;' : 'Next &rarr;');
    var body = $('tour-body');
    if (intro) {
      tourEventId = null;
      $('tour-step').textContent = 'Guided tour · ' + n + ' stops';
      $('tour-title').textContent = tour.def.title;
      body.innerHTML = '<p>' + esc(tour.def.intro) + '</p>';
      if (globe) { globe.arcsData([]); if (tour.def.start) { flight++; globe.controls().autoRotate = false; globe.pointOfView(tour.def.start, 1600); } }
    } else if (outro) {
      tourEventId = null;
      $('tour-step').textContent = 'End of tour';
      $('tour-title').textContent = 'Your results';
      body.innerHTML = summaryHtml();
      if (globe) globe.arcsData(tour.steps.slice(1).map(function (s, k) { return arcBetween(tour.steps[k].event, s.event); }));
      flyOut({ lat: 30, lng: -100, altitude: 2.6 });
      var cn = $('copy-notes');
      if (cn) cn.addEventListener('click', function () {
        var txt = tour.steps.filter(function (s) { return (study.notes[s.event.id] || '').trim(); })
          .map(function (s) { return s.event.title + '\n' + ((learning[s.event.id] || {}).reflect || '') + '\n' + study.notes[s.event.id]; }).join('\n\n');
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { cn.textContent = 'Copied'; });
        else prompt('Copy your notes', txt);
      });

    } else {
      var s = tour.steps[i];
      tourEventId = s.event.id;
      $('tour-step').textContent = (s.chapter ? s.chapter + ' · ' : '') + s.event.date.display + ' · ' + (i + 1) + ' of ' + n;
      $('tour-title').textContent = s.event.title;
      body.innerHTML = figureHtml(s.event, true) + '<p>' + esc(s.text) + '</p>' +
        ((learning[s.event.id] || {}).question ? '<p class="notes">The full story has a question to check your understanding.</p>' : '');
      $('story').hidden = true;
      if (globe) {
        setNodes(shown.indexOf(s.event) === -1 ? shown.concat([s.event]) : shown);
        globe.arcsData(i > 0 ? [arcBetween(tour.steps[i - 1].event, s.event)] : []);
        flyTo(s.event);
      }
    }
    renderHistogram();
    $('tour').scrollTop = 0;
  }
  function arcBetween(a, b) {
    return { startLat: a.location.lat, startLng: a.location.lng, endLat: b.location.lat, endLng: b.location.lng };
  }
  function setupTour() {
    $('tour-next').addEventListener('click', function () {
      if (tour.i >= tour.steps.length) { endTour(); return; }
      goTo(tour.i + 1);
    });
    $('tour-back').addEventListener('click', function () { if (tour.i > -1) goTo(tour.i - 1); });
    $('tour-exit').addEventListener('click', endTour);
    $('tour-dots').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-i]'); if (b) goTo(parseInt(b.getAttribute('data-i'), 10));
    });
    $('tour-read').addEventListener('click', function () {
      var s = tour.steps[tour.i]; if (s) openStory(s.event.id, { noFly: true });
    });
    $('start-tour-top').addEventListener('click', function () { startTour('us', true); });
    $('about-tour').addEventListener('click', function () { startTour('us', true); });
    document.addEventListener('keydown', function (ev) {
      if (!tour.active || !$('story').hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (ev.key === 'ArrowRight') $('tour-next').click();
      if (ev.key === 'ArrowLeft') $('tour-back').click();
    });
  }
  var tourEventId = null;
  var closeAboutPanel = function () {};

  /* ---------- Update loop ---------- */
  function update() {
    shown = events.filter(matches);
    if (globe) { setNodes(shown); globe.ringsData(shown); }
    renderList();
    renderHistogram();
    if (!$('topics').hidden) renderTopics();
    var n = activeFilterCount();
    $('filter-count').textContent = n ? '(' + n + ')' : '';
    $('result-count').textContent = 'Showing ' + shown.length + ' of ' + events.length + ' events';
    writeHash();
  }

  function init(data) {
    events = data.filter(function (e) { return e.location && typeof e.location.lat === 'number'; });
    state = readHash();
    setupFilters();
    setupList();
    setupTimeline();
    var closeAbout = setupAbout();
    closeAboutPanel = closeAbout;
    setupTour();
    setupTopics();
    renderLegend();
    try { setupGlobe(); } catch (err) { globe = null; console.warn('Globe unavailable, showing list:', err); }
    syncControls();
    setView(state.view);
    update();
    if (state.event) openStory(state.event);
    showTopics(state.covert && !state.event);
    window.addEventListener('hashchange', function () {
      state = readHash(); syncControls(); setView(state.view); renderLegend(); refreshColors(); update();
      if (state.event) openStory(state.event); else $('story').hidden = true;
      showTopics(state.covert && !state.event);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!$('about').hidden) closeAbout(); else if (!$('story').hidden) closeStory(); else if (tour.active) endTour();
    });
  }

  fetch('data/tours.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    .then(function (t) { tours = t || {}; return fetch('data/places.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); })
    .then(function (pl) {
      if (pl) places = { aliases: pl.aliases || {}, states: pl.states || {}, countries: pl.countries || {} };
      var opt = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); };
      return Promise.all([opt('data/learning.json'), opt('data/media.json')]);
    })
    .then(function (lm) { learning = (lm[0] && lm[0].events) || {}; media = (lm[1] && lm[1].events) || {}; return fetch('data/events.json'); })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(function (err) {
      document.body.insertAdjacentHTML('beforeend', '<p class="noscript">Could not load the event data (' + esc(err.message) +
        '). If you opened this file directly, run a local web server instead, for example: python3 -m http.server</p>');
    });
})();
