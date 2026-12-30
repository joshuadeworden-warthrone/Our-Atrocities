/* Atlas in Motion: from the whole Earth down to one street, at the places that have real pictures for it.
   Six levels of closeness, one camera move between any two of them, a Time Lens over lined-up photographs, and a
   photograph to look around in. The places are in data/atlas/places.json; docs/atlas-in-motion.md says how it works.
   app.js hands over the globe through OAMotion.start(). Pictures load only when the camera comes near their place. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ES = {};   // data/atlas/es.json, asked for only when the page is in Spanish
  var T = function (s) { return ES[s] || (window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s); };
  var still = function () { return !!(window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion()); };
  var VERSION = ((document.currentScript || {}).src || '').replace(/^[^?]*/, '');
  var EARTH_KM = 6371, RAD = Math.PI / 180, FAR_FLOOR = .13;

  // A level begins below `to`, measured in Earth radii above the ground. `go` is where its button takes the camera.
  var LEVELS = [
    { id: 'world', name: 'World', to: 9, go: 2.3, says: 'The whole Earth' },
    { id: 'continent', name: 'Continent', to: 1.5, go: .95, says: 'One side of the globe' },
    { id: 'region', name: 'Country', to: .5, go: .2, says: 'Borders and single records' },
    { id: 'city', name: 'City', to: .02, go: .0032, says: 'Real pictures from above' },
    { id: 'site', name: 'Site', to: .0013, go: null, says: 'Before and after' },
    { id: 'look', name: 'On the ground', to: 0, go: null, says: 'Look around in a photograph' }
  ];
  // Where a flight to a part of the world ends. The names are the regions of the filters.
  var PARTS = [['North America', 44, -101, 1.05], ['Central America & Caribbean', 15, -80, .7], ['South America', -16, -60, 1.05], ['Europe', 50, 14, .7], ['Middle East & North Africa', 28, 34, .9], ['Sub-Saharan Africa', -4, 22, 1.05], ['Central & South Asia', 28, 74, .8], ['East & Southeast Asia', 24, 113, 1.1], ['Oceania & Pacific', -20, 145, 1.05]];
  // The slider of closeness runs evenly in halvings of the height, from the whole Earth down to a country.
  var FAR = 2.6, CLOSE = .14;
  function toSlide(a) { return Math.round(Math.max(0, Math.min(1, Math.log(FAR / a) / Math.log(FAR / CLOSE))) * 100); }
  var host = null, globe = null, places = [], ready = null, near = null, shown = null, flight = 0, travelling = false, close = false, looking = false, waiting = null;
  var narrowed = false, pictures = new Map(), group = null, split = .5, sides = { left: null, right: null };

  function km(a, b) {
    var x = Math.sin((b.lat - a.lat) * RAD / 2), y = Math.sin((b.lng - a.lng) * RAD / 2);
    return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * y * y)));
  }
  function find(id) { return places.find(function (p) { return p.id === id; }); }
  function level(altitude) {
    if (looking) return LEVELS[5];
    for (var i = 4; i > 0; i--) if (altitude < LEVELS[i].to) return LEVELS[i];
    return LEVELS[0];
  }
  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  /* ---------- How close the camera may come ----------
     Away from the places with their own pictures the old limit holds, because the picture of the Earth has nothing more to
     show. Over such a place each sharper square lets the camera come closer, as long as the square fills the view. */
  function steps(p) {
    var b = p.lens && p.lens.bounds, half = b ? Math.min(b[3] - b[1], (b[2] - b[0]) * Math.cos(p.lat * RAD)) * EARTH_KM * RAD * .45 : 1.9;
    return p.ground_images.map(function (g) { return { half: g.km * .34, low: g.km * .36 }; }).concat([{ half: half, low: p.altitude * EARTH_KM * .3 }]);
  }
  function floor(lat, lng) {
    var best = FAR_FLOOR;
    places.forEach(function (p) {
      var d = km(p, { lat: lat, lng: lng });
      steps(p).forEach(function (s) { if (d + s.low * .45 < s.half) best = Math.min(best, s.low / EARTH_KM); });
    });
    return best;
  }

  /* ---------- The ground: squares of sharper pictures laid on the globe ---------- */
  function sheet(bounds) {
    var T3 = window.THREE, w = bounds[2] - bounds[0], h = bounds[3] - bounds[1], n = Math.max(6, Math.min(64, Math.ceil(w * 4)));
    var mid = globe.getCoords((bounds[1] + bounds[3]) / 2, (bounds[0] + bounds[2]) / 2, 0), at = [], uv = [], index = [];
    // Points are kept relative to the middle of the square, or they would jitter by half a meter from close up.
    for (var y = 0; y <= n; y++) for (var x = 0; x <= n; x++) {
      var c = globe.getCoords(bounds[1] + h * y / n, bounds[0] + w * x / n, 0);
      at.push(c.x - mid.x, c.y - mid.y, c.z - mid.z); uv.push(x / n, y / n);
      if (x < n && y < n) { var i = y * (n + 1) + x; index.push(i, i + 1, i + n + 2, i, i + n + 2, i + n + 1); }
    }
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    var m = new T3.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: T3.DoubleSide, toneMapped: false });
    var mesh = new T3.Mesh(g, m); mesh.position.set(mid.x, mid.y, mid.z); mesh.visible = false;
    return mesh;
  }
  // Each picture is asked for once. A picture that fails is asked for again the next time it is needed.
  function picture(key, file, bounds, order, lensSide, tone, around) {
    var have = pictures.get(key); if (have) return have;
    var T3 = window.THREE, mesh = sheet(bounds), job = { mesh: mesh, on: false, ready: null };
    mesh.renderOrder = order;   // below zero: above the Earth, below the borders and the outlines
    if (lensSide) {
      job.edge = { value: 0 }; job.side = { value: 0 };
      mesh.material.onBeforeCompile = function (s) {
        s.uniforms.oaEdge = job.edge; s.uniforms.oaSide = job.side;
        s.fragmentShader = 'uniform float oaEdge;uniform float oaSide;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n if(oaSide<0.&&gl_FragCoord.x>oaEdge)discard;if(oaSide>0.&&gl_FragCoord.x<oaEdge)discard;');
      };
    }
    if (tone) {
      // Soft edges, and one change of color for the whole view: the colors of the picture of the Earth high up, the
      // satellite's own close in. The squares share it, so that none of them shows as a square.
      // High up the open sea is left to the globe, whose own sea catches the light.
      job.near = { value: 0 }; job.far = { value: 1 };
      // Around the old photographs the satellite picture gives up some of its color and light, more the closer it is to them, so that the
      // photographs fade into it. It keeps enough color to be told from them: it is today's city. Only on a side of the line that shows one. `rect` is their place in this square.
      job.calm = { value: new T3.Vector3() };
      var w = bounds[2] - bounds[0], h = bounds[3] - bounds[1], rect = around ? [(around[0] - bounds[0]) / w, (around[1] - bounds[1]) / h, (around[2] - bounds[0]) / w, (around[3] - bounds[1]) / h] : [0, 0, 1, 1];
      mesh.material.onBeforeCompile = function (s) {
        s.uniforms.oaCalm = job.calm; s.uniforms.oaRect = { value: new T3.Vector4().fromArray(rect) }; s.uniforms.oaNear = job.near; s.uniforms.oaFar = job.far; s.uniforms.oaBase = { value: new T3.Vector3().fromArray(tone.base) }; s.uniforms.oaTrue = { value: new T3.Vector3().fromArray(tone.true) };
        s.fragmentShader = 'uniform vec3 oaCalm;uniform vec4 oaRect;uniform float oaNear;uniform float oaFar;uniform vec3 oaBase;uniform vec3 oaTrue;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' +
          'vec2 oaE=min(vMapUv,1.-vMapUv);diffuseColor.a*=smoothstep(0.,.16,oaE.x)*smoothstep(0.,.16,oaE.y);' +
          'vec3 oaC=diffuseColor.rgb,oaOwn=pow(oaTrue*pow(max(pow(oaC,vec3(1./2.2)),vec3(.004))/oaBase,vec3(' + (1 / tone.power).toFixed(4) + ')),vec3(2.2));oaOwn=pow(oaOwn,vec3(1.28))*1.12;' +
          'float oaSea=smoothstep(1.2,2.1,oaC.b/max(oaC.r,1e-4))*smoothstep(.09,.035,oaC.g);diffuseColor.rgb=mix(oaC,mix(oaOwn,oaC*1.5,oaSea),oaNear);diffuseColor.a*=1.-oaSea*oaFar;' +
          'float oaK=gl_FragCoord.x<oaCalm.z?oaCalm.x:oaCalm.y;if(oaK>0.){vec2 oaS=oaRect.zw-oaRect.xy,oaD=max(max(oaRect.xy-vMapUv,vMapUv-oaRect.zw),0.)/min(oaS.x,oaS.y);' +
          'float oaG=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(oaG),.62)*.74,oaK*(1.-smoothstep(0.,.55,length(oaD))));}');
      };
    }
    job.ready = window.OATexture.load(file + VERSION, globe.renderer(), function (tex) {
      if (T3.SRGBColorSpace) tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = globe.renderer().capabilities.getMaxAnisotropy();
    }).then(function (tex) { mesh.material.map = tex; mesh.material.needsUpdate = true; job.on = true; paint(); return true; },
      function () { pictures.delete(key); group.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); return false; });
    pictures.set(key, job); group.add(mesh);
    return job;
  }
  function byHeight(from, to, x) { return smooth(Math.log(from), Math.log(to), Math.log(x)); }
  // Each square comes up while the ground it covers fills the view.
  function squares(p, upTo) { return p.ground_images.slice(0, upTo).map(function (g, i) { return picture(p.id + ':' + i, g.file, g.bounds, -10 + i, false, p.tone, p.lens && p.lens.bounds).ready; }); }
  function lensPictures(p) {
    return p.lens.pictures.filter(function (x) { return x.file; }).map(function (x) { return picture(p.id + ':' + x.id, x.file, p.lens.bounds, -4, true).ready; });
  }
  // Called for every move of the camera: decides what is asked for and how strongly each picture shows.
  function paint() {
    if (!globe || !group) return;
    var v = globe.pointOfView(), alt = v.altitude;
    if (near) {
      var want = near.ground_images.filter(function (g) { return alt * EARTH_KM < g.km * 5; }).length;
      if (want) squares(near, want);
      if (alt < .02 && near.lens) lensPictures(near);
    }
    var canvas = globe.renderer().domElement, ratio = canvas.width / Math.max(1, canvas.clientWidth);
    var over = 1 - smooth(.0016, .0024, alt);   // how strongly the old photographs show
    places.forEach(function (p) {
      var old = function (id) { var j = pictures.get(p.id + ':' + id); return j && j.on ? over : 0; };
      p.ground_images.forEach(function (g, i) {
        var job = pictures.get(p.id + ':' + i); if (!job) return;
        var o = job.on ? 1 - byHeight(g.km * 1.15, g.km * 3.2, alt * EARTH_KM) : 0; job.mesh.visible = p === near && o > 0; job.mesh.material.opacity = o; job.near.value = 1 - byHeight(14, 420, alt * EARTH_KM); job.far.value = byHeight(260, 760, alt * EARTH_KM);
        job.calm.value.set(old(sides.left), old(sides.right), split * canvas.width);
      });
      if (p.lens) p.lens.pictures.forEach(function (x) {
        var job = pictures.get(p.id + ':' + x.id); if (!job) return;
        var o = job.on ? over : 0, left = sides.left === x.id, right = sides.right === x.id;
        job.mesh.visible = p === near && o > 0 && (left || right); job.mesh.material.opacity = o;
        job.edge.value = split * canvas.width; job.side.value = left && right ? 0 : left ? -1 : 1;
      });
    });
  }

  /* ---------- Following the camera ---------- */
  var easing = 0, busy = 0;   // busy: until when a button's own camera move is under way
  function moved(v) {
    if (!globe) return;
    var was = near; near = null;
    places.forEach(function (p) { var d = km(p, v); if (d < p.ground_images[0].km * .75 && (!near || d < km(near, v))) near = p; });
    if (near !== was) { drawSpots(); if (near && near.lens && !(sides.left && was === near)) { sides.left = near.lens.left; sides.right = near.lens.right; } drawDock(); }
    var camera = globe.camera(), clip = Math.min(.05, Math.max(.0004, v.altitude * 100 * .25));
    if (Math.abs(camera.near / clip - 1) > .2) { camera.near = clip; camera.updateProjectionMatrix(); }
    var least = floor(v.lat, v.lng);
    if (!travelling && performance.now() > busy) {
      globe.controls().minDistance = globe.getGlobeRadius() * (1 + Math.min(least, v.altitude));
      // Dragged off the sharp ground: rise until the picture below is sharp again.
      if (v.altitude < least * .97 && !easing && performance.now() > busy) easing = requestAnimationFrame(function rise() {
        easing = 0; if (travelling || performance.now() < busy) return;
        var n = globe.pointOfView(), f = floor(n.lat, n.lng); if (n.altitude < f * .97) globe.pointOfView({ lat: n.lat, lng: n.lng, altitude: Math.min(f, n.altitude * 1.06) }, 0);
      });
    }
    var nowClose = close ? v.altitude < .34 : v.altitude < .3;
    if (nowClose !== close) { close = nowClose; host.close(close); }
    host.fade(smooth(.006, .55, v.altitude));
    document.body.classList.toggle('oam-near', v.altitude < LEVELS[3].to);
    document.body.classList.toggle('oam-site', v.altitude < .0024);
    paint(); ladder(v); placeSpots();
  }

  /* ---------- One camera move, from anywhere to a place ----------
     Height changes by the same factor in each second, which the eye reads as an even fall, and the turn is finished while
     the camera is still high. `speed` is the speed it starts with, in halvings of the height per second: the Originals
     opening hands over a camera that is already moving. */
  var PACES = { short: 3, standard: 6, prestige: 10, remembrance: 9 };
  function curve(t, start) { var a = Math.max(0, Math.min(2.6, start)); return ((t * t * t - 2 * t * t + t) * a + (3 * t * t - 2 * t * t * t)); }
  function travel(o) {
    o = o || {}; return begin().then(function () {
      var p = find(o.place || (places[0] || {}).id); if (!p) return false;
      if (!globe) { plain(p); return true; }
      if (looking) leaveLook();
      host.clear(); if (window.OAAtlas && window.OAAtlas.mode() !== 'globe') window.OAAtlas.showMode('globe');
      var my = ++flight, from = o.from || globe.pointOfView(), to = { lat: p.lat, lng: p.lng, altitude: o.altitude || fit(p) }, year = o.year == null ? p.year : o.year;
      if (year != null && o.borders !== false) { host.year(year); narrowed = host.only(p.record, year) || narrowed; }
      near = p; if (p.lens) { sides.left = p.lens.left; sides.right = p.lens.right; split = .5; }
      travelling = true; host.stop(); document.body.classList.add('oam-travel'); say(T('Travelling to') + ' ' + p.name);
      globe.controls().minDistance = globe.getGlobeRadius() * (1 + to.altitude * .5);
      // Give the pictures a head start, but never keep a visitor waiting long for them.
      var all = Promise.all(squares(p, 4).concat(p.lens ? lensPictures(p) : []));
      return Promise.race([all, new Promise(function (r) { setTimeout(r, o.speed ? 0 : 2500); })]).then(function () { return my === flight ? move(p, from, to, o, my) : false; });
    });
  }
  function fit(p) {
    // The photographs should fill the shorter side of the screen.
    return p.altitude * (innerWidth > innerHeight ? 1.3 : Math.min(1.9, innerHeight / Math.max(320, innerWidth) * .85));
  }
  function arrive(p) {
    travelling = false; document.body.classList.remove('oam-travel'); near = p; drawDock(); drawSpots(); moved(globe.pointOfView()); host.settle();
    say(T('Arrived at') + ' ' + p.name); document.dispatchEvent(new CustomEvent('oa-arrived', { detail: { place: p.id } }));
    return true;
  }
  function move(p, from, to, o, my) {
    if (still()) return fade(function () { globe.pointOfView(to, 0); }).then(function () { return my === flight ? arrive(p) : false; });
    var turn = ((to.lng - from.lng + 540) % 360) - 180, fall = Math.log(to.altitude / from.altitude), halvings = Math.max(.1, -fall / Math.LN2);
    var seconds = (PACES[o.pace || p.pace] || PACES.standard) * Math.min(1, Math.max(.35, Math.abs(halvings) / 11 + Math.abs(turn) / 360));
    return new Promise(function (done) {
      var begun = 0;
      requestAnimationFrame(function step(now) {
        if (my !== flight) { travelling = false; document.body.classList.remove('oam-travel'); done(false); return; }
        begun = begun || now;
        var t = Math.min(1, (now - begun) / 1000 / seconds), k = curve(t, (o.speed || 0) * seconds / halvings), side = 1 - Math.pow(1 - smooth(0, .62, t), 2);
        globe.pointOfView({ lat: from.lat + (to.lat - from.lat) * side, lng: from.lng + turn * side, altitude: from.altitude * Math.exp(fall * k) }, 0);
        if (t < 1) requestAnimationFrame(step); else done(arrive(p));
      });
    });
  }
  function fade(change) {
    var veil = $('oam-veil'); veil.hidden = false; void veil.offsetWidth; veil.classList.add('on');
    return new Promise(function (done) { setTimeout(function () { change(); veil.classList.remove('on'); setTimeout(function () { veil.hidden = true; done(); }, 260); }, 260); });
  }
  function height(altitude, at) {   // to another level over the same spot
    var v = at || globe.pointOfView(); flight++; host.stop();
    busy = performance.now() + 1500; globe.controls().minDistance = globe.getGlobeRadius() * 1.0001;
    globe.pointOfView({ lat: v.lat, lng: v.lng, altitude: altitude }, still() ? 0 : 1100);
  }
  function leave() {
    if (looking) leaveLook();
    var p = near; flight++; travelling = false; document.body.classList.remove('oam-travel'); split = .5;
    if (narrowed) { narrowed = false; if ($('b-only').checked) $('b-only').click(); }   // give back the years the visitor had
    globe.controls().minDistance = globe.getGlobeRadius() * 1.0002;
    globe.pointOfView({ lat: p ? p.lat : 20, lng: p ? p.lng : 0, altitude: 1.9 }, still() ? 0 : 2200);
  }

  /* ---------- The ladder: which level this is, and a way to the others ---------- */
  function ladder(v) {
    var now = level(v.altitude); if ($('oam-ladder').classList.contains('is-open')) lens(v); if (ladder.now === now.id + (near ? near.id : '')) return; ladder.now = now.id + (near ? near.id : '');
    $('oam-ladder').querySelectorAll('button[data-level]').forEach(function (b) {
      var on = b.dataset.level === now.id, deep = ['city', 'site', 'look'].indexOf(b.dataset.level) !== -1;
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-far', deep && !near);
      b.title = deep && !near ? T('Choose a place that has close-up pictures') : '';
    });
    $('oam-now').querySelector('span').textContent = T(now.name) + (near && now.go !== 2.3 && now.id !== 'continent' && now.id !== 'region' ? ' · ' + near.name : '');
    $('oam-hint').hidden = !(near && (now.id === 'continent' || now.id === 'region')); if (near) $('oam-hint').textContent = T('Go down to') + ' ' + near.name;
  }
  function pick(id) {
    menu(false);
    var L = LEVELS.find(function (l) { return l.id === id; });
    if (id === 'world' || id === 'continent' || id === 'region') { menu(innerWidth > 700); if (looking) leaveLook(); height(L.go); return; }
    if (!near) { choose(true); return; }
    if (id === 'look') { if (near.look) look(near); return; }
    if (looking) leaveLook();
    if (id === 'site' && globe.pointOfView().altitude > .02) travel({ place: near.id }); else height(id === 'site' ? fit(near) : L.go, near);
  }
  function choose(open) { $('oam-places').hidden = !open; if (open) $('oam-places').querySelector('button').focus(); }
  function menu(open) { $('oam-ladder').classList.toggle('is-open', open); $('oam-now').setAttribute('aria-expanded', String(open)); if (open) { host.room(); lens(globe.pointOfView()); if (window.OAAtlas) window.OAAtlas.closeCluster(false); } }
  // The small round windows show the place under the camera as it would look from each height.
  function lens(v) {
    var slide = $('oam-slide'); if (document.activeElement !== slide || !sliding) slide.value = toSlide(v.altitude); slide.setAttribute('aria-valuetext', T(level(v.altitude).name));
    var x = ((v.lng + 540) % 360) / 360, y = (90 - v.lat) / 180;
    $('oam-levels').querySelectorAll('[data-zoom]').forEach(function (i) { var w = 44 * +i.dataset.zoom, h = w / 2; i.style.backgroundSize = w + 'px ' + h + 'px'; i.style.backgroundPosition = (22 - x * w) + 'px ' + Math.min(0, Math.max(44 - h, 22 - y * h)) + 'px'; });
  }
  var sliding = 0;
  function slid(ev) {
    var a = FAR * Math.pow(CLOSE / FAR, ev.target.value / 100), v = globe.pointOfView(); flight++; host.stop(); clearTimeout(sliding); sliding = setTimeout(function () { sliding = 0; }, 500);
    if (looking) leaveLook(); globe.controls().minDistance = globe.getGlobeRadius() * 1.0001; globe.pointOfView({ lat: v.lat, lng: v.lng, altitude: a }, 0);
  }
  function flyTo(name) {
    var p = PARTS.find(function (x) { return x[0] === name; }); if (!p) return; if (looking) leaveLook();
    host.stop(); height(p[3] * (innerWidth <= 700 ? 1.5 : 1), { lat: p[1], lng: p[2] }); say(T('Travelling to') + ' ' + word(name)); if (innerWidth <= 700) menu(false);
  }
  function word(s) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s; }
  function pic(name) { var u = document.querySelector('#discover-place use'); return '<svg class="ico" aria-hidden="true"><use href="' + (u ? u.getAttribute('href').replace(/#.*/, '') : 'assets/img/icons.svg') + '#' + name + '"/></svg>'; }

  /* ---------- Named spots on the ground ---------- */
  function drawSpots() {
    var box = $('oam-spots'); if (!box) return; box.textContent = '';
    if (near) near.spots.forEach(function (s, i) { var el = document.createElement('span'); el.className = i ? '' : 'is-first'; el.textContent = innerWidth <= 700 && s.short ? s.short : s.name; box.appendChild(el); });
  }
  function placeSpots() {
    var box = $('oam-spots'); if (!box || !near || !document.body.classList.contains('oam-site')) return;
    near.spots.forEach(function (s, i) {
      var el = box.children[i]; if (!el) return;
      var c = globe.getScreenCoords(s.lat, s.lng, 0), shift = c.x + el.offsetWidth > innerWidth - 8 ? ' translateX(-100%)' : '';
      el.classList.toggle('is-left', !!shift); el.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)' + shift;
    });
  }

  /* ---------- The Time Lens and the panel under it ---------- */
  function side(id) { return near && near.lens.pictures.find(function (x) { return x.id === id; }); }
  function credit(x) { return '<b>' + esc(x.label) + '.</b> ' + esc(x.kind) + '. ' + esc(x.date || '') + ' ' + esc(x.credit) + '. ' + esc(x.license) + '. <a href="' + esc(x.source) + '" target="_blank" rel="noopener">' + esc(T('Source')) + '</a>'; }
  function drawDock() {
    var dock = $('oam-dock'), lens = $('oam-lens'); if (!dock) return;
    dock.hidden = !near; lens.hidden = !near || !near.lens; if (!near) return;
    var p = near, options = function (now) { return p.lens.pictures.map(function (x) { return '<option value="' + x.id + '"' + (x.id === now ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join(''); };
    dock.innerHTML = '<header><div><h2>' + esc(p.name) + '</h2><p>' + esc(p.region) + '</p></div><button type="button" class="oam-x" data-do="leave">' + esc(T('Back to the globe')) + '</button></header>' +
      '<div class="oam-sides"><label><span>' + esc(T('Left of the line')) + '</span><select id="oam-left">' + options(sides.left) + '</select></label><label><span>' + esc(T('Right of the line')) + '</span><select id="oam-right">' + options(sides.right) + '</select></label></div>' +
      '<p class="oam-around">' + esc(T('Around the photographs: today’s city from space, 2021.')) + '</p>' +
      '<div class="oam-do">' + (p.look ? '<button type="button" class="is-main" data-do="look">' + esc(T(p.look.degrees ? 'Look around from the ground' : 'See it from the ground')) + '</button>' : '') + '<button type="button" data-do="record">' + esc(T('Read the record')) + '</button>' + (p.profile ? '<a href="' + esc(p.profile) + '">' + esc(T('About this place')) + '</a>' : '') + '<button type="button" data-do="share">' + esc(T('Copy link')) + '</button></div>' +
      '<details><summary>' + esc(T('About these pictures')) + '</summary><p>' + esc(p.note) + '</p><p>' + esc(p.lens.fit) + ' ' + esc(T('The edges of the photographs fade into the satellite picture of 2021, which is paler and darker near them.')) + '</p><p>' + esc(p.point.text) + ' <a href="' + esc(p.point.source) + '" target="_blank" rel="noopener">' + esc(p.point.publisher) + '</a></p>' +
      p.lens.pictures.map(function (x) { return '<p>' + credit(x) + '</p>'; }).join('') + '</details>';
    names();
  }
  function names() {
    if (!near || !near.lens) return; var a = side(sides.left), b = side(sides.right), knob = $('oam-knob');
    $('oam-tag-l').textContent = a.short; $('oam-tag-r').textContent = b.short;
    $('oam-lens').style.setProperty('--x', (split * 100).toFixed(2) + '%');
    knob.setAttribute('aria-valuenow', Math.round(split * 100)); knob.setAttribute('aria-valuetext', Math.round(split * 100) + '% ' + a.short + ', ' + Math.round(100 - split * 100) + '% ' + b.short);
  }
  function setSplit(x) { split = Math.max(.02, Math.min(.98, x)); names(); paint(); }
  function bindLens() {
    var knob = $('oam-knob'), drag = false;
    knob.addEventListener('pointerdown', function (ev) { drag = true; knob.setPointerCapture(ev.pointerId); ev.preventDefault(); ev.stopPropagation(); knob.focus({ preventScroll: true }); });
    knob.addEventListener('pointermove', function (ev) { if (drag) setSplit(ev.clientX / innerWidth); });
    ['pointerup', 'pointercancel'].forEach(function (n) { knob.addEventListener(n, function () { drag = false; }); });
    knob.addEventListener('keydown', function (ev) {
      var by = { ArrowLeft: -.03, ArrowDown: -.03, ArrowRight: .03, ArrowUp: .03, PageDown: -.15, PageUp: .15 }[ev.key], x = by ? split + by : ev.key === 'Home' ? .02 : ev.key === 'End' ? .98 : null;
      if (x == null) return; ev.preventDefault(); ev.stopPropagation(); setSplit(x);
    });
    $('oam-dock').addEventListener('change', function (ev) {
      if (ev.target.id !== 'oam-left' && ev.target.id !== 'oam-right') return;
      sides[ev.target.id === 'oam-left' ? 'left' : 'right'] = ev.target.value; names(); paint();
    });
    $('oam-dock').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-do]'); if (!b) return; var p = near;
      if (b.dataset.do === 'leave') leave(); else if (b.dataset.do === 'look') look(p); else if (b.dataset.do === 'record') host.open(p.record);
      else if (b.dataset.do === 'share') copy(b, location.href.split('#')[0] + '#travel=' + p.id);
    });
  }
  function copy(b, link) {
    var was = b.textContent, done = function (text) { b.textContent = text; setTimeout(function () { b.textContent = was; }, 2200); };
    try { navigator.clipboard.writeText(link).then(function () { done(T('Link copied')); }, function () { done(link); }); } catch (e) { done(link); }
  }

  /* ---------- On the ground: one real photograph, wide enough to look around in ---------- */
  var opener = null;
  function look(p) {
    var L = p.look, box = $('oam-look'); if (!L || !box) return; opener = document.activeElement; looking = true; ladder.now = '';
    box.innerHTML = '<header><div><h2>' + esc(p.name) + '</h2><p>' + esc(L.label) + '</p></div><button type="button" class="oam-x" data-look="close">' + esc(T('Back to the view from above')) + '</button></header>' +
      '<div class="oam-pan" id="oam-pan" tabindex="0" role="group" aria-label="' + esc(T(L.degrees ? 'Wide photograph. Drag, or use the left and right arrow keys, to look around.' : 'Photograph. Drag, or use the left and right arrow keys, to see all of it.')) + '"><img src="' + esc(L.file + VERSION) + '" width="' + L.width + '" height="' + L.height + '" alt="' + esc(L.alt) + '" draggable="false"></div>' +
      '<footer><p class="oam-way"><b id="oam-way" aria-live="polite"></b><button type="button" data-look="left" aria-label="' + esc(T('Look left')) + '">&#8592;</button><button type="button" data-look="right" aria-label="' + esc(T('Look right')) + '">&#8594;</button></p><p>' + esc(L.kind) + ' <span>' + esc(L.credit) + '.</span></p><details><summary>' + esc(T('About this picture')) + '</summary><p>' + esc(L.where) + '</p><p>' + esc(L.license) + '. <a href="' + esc(L.source) + '" target="_blank" rel="noopener">' + esc(T('Source')) + '</a></p></details></footer>';
    box.hidden = false; document.body.classList.add('oam-looking');
    var pan = $('oam-pan'), img = pan.querySelector('img'), start = null;
    var way = function () {
      box.classList.toggle('is-whole', img.clientWidth <= pan.clientWidth + 2);   // all of it fits: nothing to move
      if (!L.degrees) return;   // only a picture whose directions are known names them
      var x = (pan.scrollLeft + pan.clientWidth / 2) / Math.max(1, img.clientWidth), a = ((90 + (x - L.east) * L.degrees) % 360 + 360) % 360;
      $('oam-way').textContent = T('Looking') + ' ' + T(['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(a / 45) % 8]) + ' ' + T('(estimated)');
    };
    var put = function () { pan.scrollLeft = img.clientWidth * L.start - pan.clientWidth / 2; way(); }; put(); img.addEventListener('load', put);
    pan.addEventListener('scroll', way, { passive: true });
    pan.addEventListener('pointerdown', function (ev) { if (ev.pointerType !== 'mouse') return; start = { x: ev.clientX, at: pan.scrollLeft }; pan.setPointerCapture(ev.pointerId); pan.classList.add('is-held'); });
    pan.addEventListener('pointermove', function (ev) { if (start) pan.scrollLeft = start.at - (ev.clientX - start.x); });
    ['pointerup', 'pointercancel'].forEach(function (n) { pan.addEventListener(n, function () { start = null; pan.classList.remove('is-held'); }); });
    pan.focus({ preventScroll: true }); if (globe) ladder(globe.pointOfView());
  }
  function leaveLook() { looking = false; ladder.now = ''; $('oam-look').hidden = true; document.body.classList.remove('oam-looking'); if (globe) ladder(globe.pointOfView()); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }

  // Without 3D the same pictures open as a plain page: nothing is lost but the flight.
  function plain(p) {
    var box = $('oam-look'); opener = document.activeElement; looking = true;
    box.innerHTML = '<header><div><h2>' + esc(p.name) + '</h2><p>' + esc(T('The pictures, without the globe')) + '</p></div><button type="button" class="oam-x" data-look="close">' + esc(T('Close')) + '</button></header><div class="oam-plain"><p>' + esc(p.note) + '</p>' +
      p.lens.pictures.filter(function (x) { return x.file; }).concat(p.look ? [p.look] : []).map(function (x) { return '<figure><img loading="lazy" src="' + esc(x.file + VERSION) + '" alt="' + esc(x.alt) + '"><figcaption>' + credit(x) + '</figcaption></figure>'; }).join('') + '</div>';
    box.hidden = false; document.body.classList.add('oam-looking'); box.querySelector('button').focus();
  }

  /* ---------- What the map knows about one year ---------- */
  var SURE = ['Drawn from today’s surveyed shapes.', 'Lines are approximate.', 'Lines are approximate and often vague.', 'Lines are rough. Treat them as a sketch of who held what.'];
  function yearCard(data) {
    var box = $('oam-year'); if (!box) return; box.hidden = !data; if (!data || !host) return;
    var y = data.year, B = window.OABorders, n = host.count(y), shots = [];
    places.forEach(function (p) { if (p.lens && p.year === y) shots.push(p); });
    box.innerHTML = '<summary>' + esc(T('What this map knows about') + ' ' + B.format(y)) + '</summary><ul>' +
      '<li class="is-on"><b>' + esc(T('Borders')) + '</b> ' + esc(T(SURE[B.vague(y)])) + '</li>' +
      '<li class="' + (n ? 'is-on' : 'is-off') + '"><b>' + esc(T('Records')) + '</b> ' + (n ? n + ' ' + esc(T(n === 1 ? 'record covers this year.' : 'records cover this year.')) + ' <button type="button" data-year="only">' + esc(T('Show only these')) + '</button>' : esc(T('None on this site cover this year. That does not mean nothing happened.'))) + '</li>' +
      '<li class="' + (shots.length ? 'is-on' : 'is-off') + '"><b>' + esc(T('Lined-up photographs')) + '</b> ' + (shots.length ? shots.map(function (p) { return '<button type="button" data-year-place="' + p.id + '">' + esc(p.name) + '</button>'; }).join(' ') : esc(T('None yet for this year.'))) + '</li>' +
      '<li class="is-on"><b>' + esc(T('Archaeological sites, memorials')) + '</b> ' + esc(T('Turn them on under Layers.')) + '</li>' +
      '<li class="is-off"><b>' + esc(T('Towns, migrations')) + '</b> ' + esc(T('Not on this map yet.')) + '</li></ul>';
  }

  /* ---------- Setting up ---------- */
  function say(text) { $('oam-say').textContent = text; }
  function build() {
    var el = document.createElement('div'); el.id = 'oam';
    el.innerHTML = '<nav id="oam-ladder" class="oam-ladder" aria-label="' + esc(T('How close')) + '"><button type="button" id="oam-now" class="oam-now" aria-expanded="false" aria-controls="oam-panel">' + pic('globe') + '<span></span><i aria-hidden="true"></i></button><div id="oam-panel" class="oam-panel"><label class="oam-slide" for="oam-slide"><span>' + esc(T('Far')) + '</span><input type="range" id="oam-slide" min="0" max="100" aria-label="' + esc(T('How close')) + '"><span>' + esc(T('Close up')) + '</span></label><ol id="oam-levels">' +
      LEVELS.map(function (l) { var z = { world: 2, continent: 5, region: 13 }[l.id]; return '<li><button type="button" data-level="' + l.id + '">' + (z ? '<i class="oam-eye" data-zoom="' + z + '" aria-hidden="true"></i>' : '<i class="oam-eye" aria-hidden="true">' + pic({ city: 'place', site: 'compare', look: 'scenery' }[l.id]) + '</i>') + '<span><b>' + esc(T(l.name)) + '</b><small>' + esc(T(l.says)) + '</small></span></button></li>'; }).join('') +
      '</ol><h2>' + esc(T('Fly to')) + '</h2><div class="oam-parts">' + PARTS.map(function (p) { return '<button type="button" data-part="' + esc(p[0]) + '">' + esc(word(p[0])) + '</button>'; }).join('') + '</div></div><button type="button" id="oam-hint" class="oam-hint" hidden></button></nav>' +
      '<section id="oam-places" class="oam-places" hidden aria-label="' + esc(T('Places with close-up pictures')) + '"><header><h2>' + esc(T('Places to see from close up')) + '</h2><button type="button" class="oam-x" data-places="close">' + esc(T('Close')) + '</button></header><ul>' +
      places.map(function (p) { return '<li><button type="button" data-place="' + p.id + '"><b>' + esc(p.name) + '</b><span>' + esc(p.region + ', ' + p.year) + '</span></button></li>'; }).join('') + '</ul><p>' + esc(T('A place appears here only when real, licensed pictures of it have been lined up with the ground.')) + '</p></section>' +
      '<div id="oam-spots" class="oam-spots" aria-hidden="true"></div>' +
      '<div id="oam-lens" class="oam-lens" hidden><i></i><span id="oam-tag-l" class="oam-tag is-l"></span><span id="oam-tag-r" class="oam-tag is-r"></span><button type="button" id="oam-knob" class="oam-knob" role="slider" aria-label="' + esc(T('Time Lens: move the line between the two pictures')) + '" aria-valuemin="0" aria-valuemax="100"><span aria-hidden="true">&#8596;</span></button></div>' +
      '<section id="oam-dock" class="oam-dock" hidden aria-label="' + esc(T('This place')) + '"></section><section id="oam-look" class="oam-look" hidden role="dialog" aria-modal="true" aria-label="' + esc(T('On the ground')) + '"></section>' +
      '<div id="oam-veil" class="oam-veil" hidden></div><p id="oam-say" class="sr-only" role="status"></p>';
    document.body.appendChild(el);
    var row = $('t-borders-row'), year = document.createElement('details'); year.id = 'oam-year'; year.className = 'oam-year'; year.hidden = true; if (row) row.appendChild(year);
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.level) pick(b.dataset.level); else if (b.dataset.part) flyTo(b.dataset.part); else if (b.id === 'oam-now') menu(b.getAttribute('aria-expanded') !== 'true'); else if (b.id === 'oam-hint') travel({ place: near.id });
      else if (b.dataset.place) { choose(false); travel({ place: b.dataset.place }); } else if (b.dataset.places) { choose(false); $('oam-now').focus(); }
      else if (b.dataset.look === 'close') leaveLook(); else if (b.dataset.look) $('oam-pan').scrollBy({ left: (b.dataset.look === 'left' ? -1 : 1) * innerWidth * .4, behavior: still() ? 'auto' : 'smooth' });
    });
    year.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; if (b.dataset.yearPlace) travel({ place: b.dataset.yearPlace }); else if (!$('b-only').checked) $('b-only').click(); });
    $('oam-slide').addEventListener('input', slid);
    document.addEventListener('pointerdown', function (ev) { if ($('oam-ladder').classList.contains('is-open') && !ev.target.closest('#oam-ladder,#globe,#oa-canvas-tools')) menu(false); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if ($('oam-ladder').classList.contains('is-open') && !looking) { ev.stopPropagation(); menu(false); $('oam-now').focus(); return; }
      if (looking) { ev.stopPropagation(); leaveLook(); } else if (!$('oam-places').hidden) { ev.stopPropagation(); choose(false); $('oam-now').focus(); } else if (travelling) flight++;
    }, true);
    // Focus stays inside the photograph while it covers the page.
    $('oam-look').addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab') return; var all = Array.from(this.querySelectorAll('button,a,summary,[tabindex="0"]')).filter(function (x) { return x.getClientRects().length; }), first = all[0], last = all[all.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    });
    bindLens();
    document.addEventListener('oa-borders', function (ev) { yearCard(ev.detail); });
  }
  // The globe answers the arrow keys, plus, minus and Home once it has the focus.
  function keys(box) {
    box.tabIndex = 0; box.setAttribute('role', 'application'); box.setAttribute('aria-label', T('Globe of records. Arrow keys turn it, plus and minus change how close you are, Home goes back to the whole Earth. The List view has every record as text.'));
    box.addEventListener('keydown', function (ev) {
      var v = globe.pointOfView(), by = v.altitude * 9, turn = by / Math.max(.2, Math.cos(v.lat * RAD)), k = ev.key;
      var to = k === 'ArrowLeft' ? { lng: v.lng - turn } : k === 'ArrowRight' ? { lng: v.lng + turn } : k === 'ArrowUp' ? { lat: Math.min(85, v.lat + by) } : k === 'ArrowDown' ? { lat: Math.max(-85, v.lat - by) } : null;
      if (to) { ev.preventDefault(); flight++; host.stop(); globe.pointOfView({ lat: to.lat == null ? v.lat : to.lat, lng: to.lng == null ? v.lng : to.lng, altitude: v.altitude }, still() ? 0 : 160); }
      else if (k === '+' || k === '=' || k === '-') { ev.preventDefault(); document.querySelector('[data-map-action=' + (k === '-' ? 'minus' : 'plus') + ']').click(); }
      else if (k === 'Home') { ev.preventDefault(); height(2.3); }
    });
  }
  function inSpanish(x) {   // the texts of the places, in place
    if (typeof x === 'string') return ES[x] || x;
    if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { x[k] = inSpanish(x[k]); });
    return x;
  }
  function begin() {
    if (ready) return ready;
    var json = function (f) { return fetch('data/atlas/' + f + VERSION).then(function (r) { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }); };
    var words = window.OAPrefs && window.OAPrefs.lang() === 'es' ? json('es.json').catch(function () { return {}; }) : {};
    return ready = Promise.all([json('places.json'), words]).then(function (got) { ES = got[1]; return inSpanish(got[0]); }).then(function (d) {
      places = d.places; build();
      if (globe) { group = new window.THREE.Group(); globe.scene().add(group); keys($('globe')); moved(globe.pointOfView()); }
      if (window.OABorders && window.OABorders.current()) yearCard(window.OABorders.current());
    }).catch(function (e) { ready = null; console.warn('Atlas in Motion unavailable:', e); throw e; });
  }
  // The cinematic opening gives over its camera while it is still moving (docs/originals.md).
  window.addEventListener('originals:handover', function (ev) {
    var h = ev.detail || {}; if (!globe || !find(h.place)) return;
    travel({ place: h.place, from: { lat: h.lat, lng: h.lng, altitude: h.altitude }, speed: h.speed }).catch(function () {});
  });
  window.OAMotion = {
    // Called once by app.js. `h` is how this file reaches the Atlas: close, fade, year, clear, open, stop, settle, count.
    start: function (g, h) {
      globe = g && window.THREE ? g : null; host = h;
      var asked = window.OA_TRAVEL; window.OA_TRAVEL = '';
      begin().then(function () { if (asked) travel({ place: asked, pace: 'standard' }); }).catch(function () {});
    },
    moved: function (v) { if (places.length && host) moved(v); },
    floor: function (lat, lng) { return floor(lat, lng); },
    travel: function (o) { return travel(o).catch(function () { return false; }); },
    stop: function () { flight++; }, travelling: function () { return travelling; },
    here: function () { return near && globe && globe.pointOfView().altitude < .02 ? near.id : ''; },
    places: function () { return places.map(function (p) { return { id: p.id, name: p.name, lat: p.lat, lng: p.lng, year: p.year, profile: p.profile }; }); },
    ready: begin,
    PACES: PACES
  };
})();
