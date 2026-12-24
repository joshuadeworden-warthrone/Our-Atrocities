/* Our Atrocities: 3D map icons, built from the symbols in type-icons.js. Needs window.THREE. */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;

  var cache = {}, hitMat = null;
  function geo(key, make) { return cache[key] || (cache[key] = make()); }
  function mat(color, opts) {
    opts = opts || {};
    var M = T.MeshPhysicalMaterial || T.MeshStandardMaterial;
    return new M({
      color: color, emissive: color, emissiveIntensity: opts.glow != null ? opts.glow : 0.4,
      metalness: opts.metal != null ? opts.metal : 0.3, roughness: opts.rough != null ? opts.rough : 0.22,
      clearcoat: opts.wire ? 0 : 1, clearcoatRoughness: 0.12,
      transparent: !!opts.opacity, opacity: opts.opacity || 1, flatShading: !!opts.flat, wireframe: !!opts.wire
    });
  }
  function mark(c) { // the site's mark: a cut stone and a ring
    var g = new T.Group();
    g.add(new T.Mesh(geo('octa', function () { return new T.OctahedronGeometry(1.15); }), mat(c, { flat: true, glow: 0.55 })));
    var halo = new T.Mesh(geo('halo', function () { return new T.TorusGeometry(1.55, 0.07, 8, 48); }), mat(c, { glow: 0.9 }));
    halo.rotation.x = Math.PI / 2; halo.userData.orbit = true; g.add(halo);
    return g;
  }

  /* Each 3D icon is the flat symbol from type-icons.js, raised on a medallion. The medallion's outline says what kind of place
     the record is about, as the flat markers do. It turns gently toward the reader, so the symbol can always be read, and stands on a pin at the record's spot. */
  function shape(d) { // an outline from type-icons.js, centered, with y pointing up
    var out = new T.Shape(), v = d.match(/[MLCZ]|-?[\d.]+/g), i = 0, cmd, x = function () { return (+v[i++] - 12) / 12; }, y = function () { return (12 - v[i++]) / 12; };
    while (i < v.length) {
      if (/[MLCZ]/.test(v[i])) cmd = v[i++];
      if (cmd === 'M') out.moveTo(x(), y()); else if (cmd === 'L') out.lineTo(x(), y()); else if (cmd === 'C') out.bezierCurveTo(x(), y(), x(), y(), x(), y()); else out.closePath();
    }
    return out;
  }
  function symbol(type) {
    return geo('symbol:' + type, function () {
      var g = new T.ExtrudeGeometry(window.OATypeIcons.parts(type).map(function (p) { var s = shape(p[0]); s.holes = p.slice(1).map(shape); return s; }), { depth: 0.2, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.02, bevelSegments: 2 });
      g.scale(0.72, 0.72, 1); g.translate(0, 0, 0.2); return g;
    });
  }
  function outline(kind, r) {
    var s = new T.Shape();
    if (kind === 'several') { s.moveTo(0, r * 1.2); s.lineTo(r * 1.2, 0); s.lineTo(0, -r * 1.2); s.lineTo(-r * 1.2, 0); s.closePath(); return s; }
    if (kind !== 'area' && kind !== 'policy') { s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; }
    var h = r * 0.94, c = kind === 'area' ? r * 0.46 : r * 0.1;
    s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.quadraticCurveTo(h, -h, h, -h + c); s.lineTo(h, h - c); s.quadraticCurveTo(h, h, h - c, h); s.lineTo(-h + c, h); s.quadraticCurveTo(-h, h, -h, h - c); s.lineTo(-h, -h + c); s.quadraticCurveTo(-h, -h, -h + c, -h);
    return s;
  }
  function rim(kind, from, to) {
    return geo('rim:' + kind + from, function () {
      var s = outline(kind, to); s.holes = [outline(kind, from)];
      return new T.ExtrudeGeometry(s, { depth: 0.22, curveSegments: 24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 });
    });
  }
  function dashes(kind) { // a broken rim: the exact spot is uncertain
    return geo('dashes:' + kind, function () {
      var a = outline(kind, 1.4).getSpacedPoints(60), b = outline(kind, 1.24).getSpacedPoints(60), list = [];
      for (var i = 0; i < 60; i += 5) list.push(new T.Shape([a[i], a[i + 1], a[i + 2], a[i + 3], b[i + 3], b[i + 2], b[i + 1], b[i]]));
      return new T.ExtrudeGeometry(list, { depth: 0.28, bevelEnabled: false });
    });
  }
  var mats = {};
  function shared(key, make) { return mats[key] || (mats[key] = make()); }
  function medal(type, color, kind, unsure) {
    var g = new T.Group(), key = ['area', 'policy', 'several'].indexOf(kind) !== -1 ? kind : 'site', faint = kind === 'none';
    var dark = '#' + new T.Color(color).lerp(new T.Color('#05080d'), 0.88).getHexString(), light = '#' + new T.Color(color).lerp(new T.Color('#ffffff'), 0.45).getHexString();
    g.add(new T.Mesh(geo('plate:' + key, function () { return new T.ExtrudeGeometry(outline(key, 1.3), { depth: 0.16, curveSegments: 24, bevelEnabled: false }); }),
      shared('plate' + color + faint, function () { return new T.MeshStandardMaterial({ color: dark, emissive: dark, emissiveIntensity: 0.25, metalness: 0.1, roughness: 0.6, transparent: faint, opacity: faint ? 0.6 : 1 }); })));
    var edge = shared('edge' + color, function () { return new T.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.2, metalness: 0.35, roughness: 0.3 }); });
    var whole = new T.Mesh(rim(key, 1.24, 1.4), edge); g.add(whole);
    if (unsure) { var broken = new T.Mesh(dashes(key), edge); g.add(broken); g.userData.rims = [whole, broken]; }
    if (kind === 'policy') g.add(new T.Mesh(rim(key, 1.56, 1.64), edge));
    g.add(new T.Mesh(symbol(type), shared('face' + color, function () { return new T.MeshStandardMaterial({ color: light, emissive: light, emissiveIntensity: 0.35, metalness: 0.15, roughness: 0.35 }); })));
    return g;
  }

  // Soft light behind an icon that is pointed at or open.
  var glowTex = null;
  function glowTexture() {
    if (glowTex) return glowTex;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,0.85)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.28)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    glowTex = new T.CanvasTexture(c); return glowTex;
  }
  var live = [], view = null, eye = new T.Quaternion(), at = new T.Vector3(), from = new T.Vector3(), lean = new T.Vector3(), OUT = new T.Vector3(0, 0, 1);
  // The globe's radius is 100 units, and app.js places icons at objectAltitude 0.008. LIFT is how high the medallion stands on its pin.
  var SURFACE = 0.8, LIFT = 1.9, PIXELS = 34, WIDE = 2.88;
  function make(e, type, color, opts) {
    opts = opts || {};
    var kind = window.OAPlaces ? window.OAPlaces.kind(e) : 'site', outer = new T.Group(), spin = new T.Group();
    spin.add(medal(type, color, kind, window.OAPlaces ? window.OAPlaces.uncertain(e) : false)); spin.position.z = LIFT; outer.add(spin);
    var stem = new T.Mesh(geo('stem', function () { var c = new T.CylinderGeometry(0.06, 0.06, 1, 6); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), shared('stem' + color, function () { return new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.8, depthWrite: false }); }));
    outer.add(stem);
    // The ring on the ground marks the spot. A wide, faint one means the exact spot is uncertain.
    var wide = kind === 'uncertain' || kind === 'none';
    var ring = new T.Mesh(geo(wide ? 'gwide' : 'gring', function () { return wide ? new T.RingGeometry(0.9, 2, 40) : new T.RingGeometry(0.28, 0.5, 24); }), shared('ground' + color + wide, function () { return new T.MeshBasicMaterial({ color: color, transparent: true, opacity: wide ? 0.28 : 0.75, side: T.DoubleSide, depthWrite: false }); }));
    outer.add(ring);
    // Invisible, slightly larger target so small or crowded icons are easy to click.
    var hit = new T.Mesh(geo('hit', function () { return new T.SphereGeometry(1.7, 10, 8); }), hitMat || (hitMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
    outer.add(hit);
    var glow = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: color, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    glow.scale.set(6.4, 6.4, 1); glow.visible = false; outer.add(glow);
    if (opts.now) { // still going on, or in court now
      var pulse = new T.Mesh(geo('pulse', function () { return new T.RingGeometry(1.75, 1.87, 48); }), new T.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }));
      spin.add(pulse);
    }
    outer.userData = { spin: spin, base: opts.size || 1, glowSprite: glow, stem: stem, ring: ring, hit: hit, dx: 0, dy: 0, tx: 0, ty: 0, phase: Math.random() * Math.PI * 2, hover: 0, active: false, event: e };
    live.push(outer);
    return outer;
  }
  function setHover(obj, on) { if (obj) obj.userData.hoverTarget = on ? 1 : 0; }
  function setActive(id) { live.forEach(function (o) { o.userData.active = o.userData.event && o.userData.event.id === id; }); }
  function track(o) { if(live.indexOf(o)===-1)live.push(o); }
  function prune(keep) { live = live.filter(function (o) { return keep(o); }); }
  var last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!live.length || !view) return;
    var calm = window.OAPrefs && window.OAPrefs.reducedMotion(), t = calm ? 0 : now / 1000, cam = view.camera(), high = view.height();
    cam.getWorldPosition(from);
    for (var i = 0; i < live.length; i++) {
      var o = live[i], u = o.userData; if (!o.parent) continue;
      u.hover += ((u.hoverTarget || 0) - u.hover) * Math.min(1, dt * 10);
      // The same size on screen however far the reader zooms, like the flat markers.
      var unit = 2 * o.getWorldPosition(at).distanceTo(from) * Math.tan(cam.fov * Math.PI / 360) / high, s = PIXELS / WIDE * unit * u.base * (1 + u.hover * 0.3 + (u.active ? 0.3 : 0));
      o.scale.setScalar(s);
      u.glowSprite.visible = u.hover > 0.02 || u.active; u.glowSprite.material.opacity = Math.min(0.75, u.hover * 0.6 + (u.active ? 0.5 : 0));
      // Face the reader, with a slow sway that shows the depth. Where records crowd together, the medallion moves aside and its pin leans.
      u.dx += (u.tx - u.dx) * Math.min(1, dt * 7); u.dy += (u.ty - u.dy) * Math.min(1, dt * 7);
      o.getWorldQuaternion(eye).invert().multiply(cam.quaternion); u.spin.quaternion.copy(eye);
      u.spin.position.set(u.dx, -u.dy, 0).multiplyScalar(unit / s).applyQuaternion(eye); u.spin.position.z += LIFT;
      u.hit.position.copy(u.spin.position); u.glowSprite.position.copy(u.spin.position);
      u.spin.rotateY(calm ? 0.3 : Math.sin(t * 0.8 + u.phase) * 0.42); u.spin.rotateX(-0.12);
      var rims = u.spin.children[0].userData.rims; if (rims) { rims[0].visible = document.body.classList.contains('oa-hide-precision'); rims[1].visible = !rims[0].visible; }
      var beat = u.spin.children[1]; if (beat) { var f = calm ? 0.2 : (t * 0.5 + u.phase) % 1; beat.scale.setScalar(1 + f * 0.45); beat.material.opacity = 0.8 * (1 - f); }
      var ground = -SURFACE / s;
      u.ring.position.z = ground + 0.05; u.stem.position.z = ground;
      lean.copy(u.spin.position); lean.z -= ground; u.stem.scale.z = lean.length(); u.stem.quaternion.setFromUnitVectors(OUT, lean.normalize());
    }
  }
  // Move overlapping icons apart on screen, around the group markers. solve: separateMarkers in atlas-ux.js. taken: the group markers, as {id, x, y, r}.
  function separate(solve, taken, bounds) {
    if (!view) return;
    var cam = view.camera(), high = view.height(), points = taken.slice(), seen = {};
    cam.getWorldPosition(from);
    live.forEach(function (o) {
      var u = o.userData; if (!o.parent) return;
      o.getWorldPosition(at); if (from.clone().sub(at).dot(at) <= 0) return; // on the far side of the globe
      var p = at.set(0, 0, LIFT).applyMatrix4(o.matrixWorld).project(cam), x = (p.x + 1) / 2 * high * cam.aspect, y = (1 - p.y) / 2 * high;
      if (x < 0 || y < 0 || x > high * cam.aspect || y > high) return;
      seen[u.event.id] = u; points.push({ id: u.event.id, x: x, y: y, r: PIXELS * u.base / 2 + 1, priority: u.active ? 3 : 1 });
    });
    solve(points, bounds).forEach(function (d, id) { var u = seen[id]; if (u) { u.tx = d.dx; u.ty = d.dy; } });
  }
  requestAnimationFrame(tick);

  // Brand logo: the red genocide icon (octahedron and ring), turning on its x axis.
  function mountLogo(el) {
    if (!el) return;
    var size = 34, r;
    try { r = new T.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { return; }
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(size, size);
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 50); cam.position.set(0, 0, 6.2);
    sc.add(new T.AmbientLight(0xffffff, 0.7)); var dl = new T.DirectionalLight(0xffffff, 1.4); dl.position.set(3, 4, 6); sc.add(dl);
    var icon = mark('#e63946'); sc.add(icon);
    el.classList.add('logo-3d'); el.appendChild(r.domElement);
    (function spin(now) {
      var calm = window.OAPrefs && window.OAPrefs.reducedMotion();
      icon.rotation.x = calm ? 0.35 : now / 1000 * 1.1;
      icon.children.forEach(function (c) { if (c.userData.orbit && !calm) c.rotation.z = now / 1000 * 1.6; });
      r.render(sc, cam); requestAnimationFrame(spin);
    })(0);
  }
  mountLogo(document.querySelector('.brand-mark'));

  window.OAIcons = {
    make: make, setHover: setHover, setActive: setActive, prune: prune, track: track, separate: separate,
    // o.camera() and o.height(): the globe's camera and its height in pixels.
    setView: function (o) { view = o; }
  };
})();
