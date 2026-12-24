/* Our Atrocities: 3D map icons, one shape per category. Needs window.THREE. */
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
  function star(points, outer, inner, depth) {
    var sh = new T.Shape();
    for (var i = 0; i < points * 2; i++) {
      var r = i % 2 ? inner : outer, a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    var g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.12, bevelSegments: 2 });
    g.center();
    return g;
  }

  // Each builder returns an Object3D about 2 units tall, centered on the origin.
  var BUILDERS = {
    'genocide': function (c) {
      var g = new T.Group();
      g.add(new T.Mesh(geo('octa', function () { return new T.OctahedronGeometry(1.15); }), mat(c, { flat: true, glow: 0.55 })));
      var halo = new T.Mesh(geo('halo', function () { return new T.TorusGeometry(1.55, 0.07, 8, 48); }), mat(c, { glow: 0.9 }));
      halo.rotation.x = Math.PI / 2; halo.userData.orbit = true; g.add(halo);
      return g;
    },
    'massacre': function (c) {
      var m = new T.Mesh(geo('pyr', function () { return new T.ConeGeometry(1.05, 2.1, 4); }), mat(c, { flat: true }));
      m.rotation.x = Math.PI; return m;
    },
    'war': function (c) {
      // A shield.
      var g = new T.Group();
      g.add(new T.Mesh(geo('shield', function () {
        var s = new T.Shape(); s.moveTo(-0.95, 0.95); s.lineTo(0.95, 0.95); s.lineTo(0.95, 0); s.quadraticCurveTo(0.85, -0.8, 0, -1.25); s.quadraticCurveTo(-0.85, -0.8, -0.95, 0); s.lineTo(-0.95, 0.95);
        var x = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 }); x.center(); return x;
      }), mat(c, { glow: 0.45, metal: 0.4 })));
      return g;
    },
    'concealment': function (c) {
      // Two stacked sheets, one partly covering the other.
      var g = new T.Group(), sheet = geo('sheet', function () { return new T.BoxGeometry(1.3, 1.7, 0.14); });
      var a = new T.Mesh(sheet, mat(c, { glow: 0.25 })), b = new T.Mesh(sheet, mat(c, { glow: 0.7 }));
      a.position.set(-0.3, 0.22, -0.2); b.position.set(0.3, -0.22, 0.2); g.add(a); g.add(b); return g;
    },
    'industrial-disaster': function (c) {
      // A works building with two chimneys.
      var g = new T.Group(), m = mat(c, { glow: 0.45 }), stack = geo('chimney', function () { return new T.CylinderGeometry(0.2, 0.27, 1.6, 14); });
      var base = new T.Mesh(geo('works', function () { return new T.BoxGeometry(1.9, 0.8, 0.9); }), m); base.position.y = -0.7; g.add(base);
      [-0.5, 0.35].forEach(function (x) { var s = new T.Mesh(stack, m); s.position.set(x, 0.4, 0); g.add(s); }); return g;
    },
    'criminal-case': function (c) {
      // A gavel.
      var g = new T.Group(), m = mat(c, { glow: 0.45, metal: 0.4 });
      var head = new T.Mesh(geo('gavel', function () { return new T.CylinderGeometry(0.42, 0.42, 1.4, 16); }), m), grip = new T.Mesh(geo('grip', function () { return new T.CylinderGeometry(0.12, 0.12, 1.8, 10); }), m);
      head.rotation.z = Math.PI / 2; head.position.y = 0.65; grip.position.y = -0.35; g.add(head); g.add(grip); g.rotation.z = -Math.PI / 6; var w = new T.Group(); w.add(g); return w;
    },
    'claim': function (c) { return BUILDERS.theory(c); },
    'war-crime': function (c) {
      var g = new T.Group(), b = geo('bar', function () { return new T.BoxGeometry(0.42, 2.3, 0.42); });
      var a = new T.Mesh(b, mat(c)), d = new T.Mesh(b, mat(c));
      a.rotation.z = Math.PI / 4; d.rotation.z = -Math.PI / 4; g.add(a); g.add(d); return g;
    },
    'torture-detention': function (c) {
      var g = new T.Group(), box = geo('cage', function () { return new T.BoxGeometry(1.7, 1.7, 1.7); });
      g.add(new T.LineSegments(new T.EdgesGeometry(box), new T.LineBasicMaterial({ color: c })));
      var bars = geo('bars', function () { return new T.CylinderGeometry(0.05, 0.05, 1.7, 6); });
      [-0.45, 0, 0.45].forEach(function (x) { var b = new T.Mesh(bars, mat(c, { glow: 0.8 })); b.position.set(x, 0, 0.85); g.add(b); });
      g.add(new T.Mesh(geo('core', function () { return new T.BoxGeometry(0.7, 0.7, 0.7); }), mat(c, { glow: 0.9 })));
      return g;
    },
    'forced-removal': function (c) {
      var g = new T.Group();
      var shaft = new T.Mesh(geo('shaft', function () { return new T.CylinderGeometry(0.28, 0.28, 1.4, 12); }), mat(c));
      var head = new T.Mesh(geo('head', function () { return new T.ConeGeometry(0.7, 0.9, 12); }), mat(c));
      shaft.position.y = -0.35; head.position.y = 0.8; g.add(shaft); g.add(head);
      g.rotation.z = -Math.PI / 2; var w = new T.Group(); w.add(g); return w;
    },
    'enslavement-forced-labor': function () {
      // Silver chain: three interlocking links, whatever the category color.
      var g = new T.Group(), link = geo('chainlink', function () { return new T.TorusGeometry(0.5, 0.15, 14, 36); });
      var steel = mat('#c9ced8', { metal: 1, rough: 0.16, glow: 0.18 });
      for (var i = 0; i < 3; i++) {
        var l = new T.Mesh(link, steel); l.scale.set(1.25, 0.8, 1);
        l.position.x = (i - 1) * 0.92; if (i % 2) l.rotation.x = Math.PI / 2; g.add(l);
      }
      g.rotation.z = Math.PI / 7; return g;
    },
    'repression': function (c) {
      var m = new T.Mesh(geo('hex', function () { return new T.CylinderGeometry(1.1, 1.1, 0.45, 6); }), mat(c, { flat: true }));
      m.rotation.x = Math.PI / 2; var g = new T.Group(); g.add(m); return g;
    },
    'famine': function (c) {
      // An empty bowl.
      var g = new T.Group();
      var bowl = new T.Mesh(geo('bowl', function () { return new T.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); }), mat(c, { rough: 0.35 }));
      bowl.material.side = T.DoubleSide;
      var rim = new T.Mesh(geo('bowlRim', function () { return new T.TorusGeometry(1.0, 0.08, 8, 40); }), mat(c, { glow: 0.7 }));
      rim.rotation.x = Math.PI / 2; g.add(bowl); g.add(rim);
      // Turn the opening toward the viewer (+z points away from the globe), slightly tilted.
      g.rotation.x = Math.PI / 2 - 0.45; g.position.z = 0.35; return g;
    },
    'covert-intervention': function (c) {
      return new T.Mesh(geo('dodeca', function () { return new T.DodecahedronGeometry(1.05); }), mat(c, { flat: true, glow: 0.15, metal: 0.6 }));
    },
    'covert-program': function (c) {
      var g = new T.Group();
      g.add(new T.Mesh(geo('eye', function () { return new T.SphereGeometry(0.75, 24, 16); }), mat(c, { glow: 0.7 })));
      var r1 = new T.Mesh(geo('orb', function () { return new T.TorusGeometry(1.3, 0.06, 8, 48); }), mat(c, { glow: 0.9 }));
      var r2 = r1.clone(); r1.rotation.x = Math.PI / 2.6; r2.rotation.y = Math.PI / 2.6;
      r1.userData.orbit = true; r2.userData.orbit = true; g.add(r1); g.add(r2); return g;
    },
    'human-experimentation': function (c) {
      var m = new T.Mesh(geo('capsule', function () { return new T.CapsuleGeometry(0.5, 1.1, 8, 16); }), mat(c, { glow: 0.55 }));
      m.rotation.z = Math.PI / 4; var g = new T.Group(); g.add(m); return g;
    },
    'protest-resistance': function (c) {
      return new T.Mesh(geo('star', function () { return star(5, 1.2, 0.5, 0.35); }), mat(c, { glow: 0.6 }));
    },
    'conquest-occupation': function (c) {
      var g = new T.Group(), m = mat(c, { glow: 0.5 });
      var pole = new T.Mesh(geo('pole', function () { return new T.CylinderGeometry(0.08, 0.08, 2.2, 8); }), m); pole.position.x = -0.6; g.add(pole);
      var flag = new T.Mesh(geo('flag', function () { return new T.BoxGeometry(1.2, 0.8, 0.1); }), m); flag.position.set(0, 0.6, 0); g.add(flag);
      return g;
    },
    'rights-law': function (c) {
      var g = new T.Group(), m = mat(c, { glow: 0.5, metal: 0.5 });
      g.add(new T.Mesh(geo('col', function () { return new T.CylinderGeometry(0.42, 0.42, 1.5, 16); }), m));
      var cap = geo('colcap', function () { return new T.BoxGeometry(1.25, 0.28, 1.25); });
      var a = new T.Mesh(cap, m), b = new T.Mesh(cap, m); a.position.y = 0.88; b.position.y = -0.88; g.add(a); g.add(b); return g;
    },
    'welfare-opportunity': function (c) {
      var g = new T.Group(), m = mat(c, { glow: 0.5 });
      var base = new T.Mesh(geo('hbase', function () { return new T.BoxGeometry(1.4, 1.0, 1.1); }), m); base.position.y = -0.35;
      var roof = new T.Mesh(geo('hroof', function () { return new T.ConeGeometry(1.15, 0.85, 4); }), m); roof.position.y = 0.58; roof.rotation.y = Math.PI / 4;
      g.add(base); g.add(roof); return g;
    },
    'humanitarian-aid': function (c) {
      var g = new T.Group(), m = mat(c, { glow: 0.6 }), b = geo('plus', function () { return new T.BoxGeometry(0.55, 1.9, 0.55); });
      var a = new T.Mesh(b, m), d = new T.Mesh(b, m); d.rotation.z = Math.PI / 2; g.add(a); g.add(d); return g;
    },
    'environment-health': function (c) {
      var m = new T.Mesh(geo('leaf', function () { var s = new T.SphereGeometry(1, 20, 14); s.scale(0.6, 1.15, 0.22); return s; }), mat(c, { glow: 0.55 }));
      m.rotation.z = Math.PI / 6; var g = new T.Group(); g.add(m); return g;
    },
    'redress-apology': function (c) {
      return new T.Mesh(geo('heart', function () {
        var h = new T.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-1.6, 0.1, -0.9, 1.3, 0, 0.55); h.bezierCurveTo(0.9, 1.3, 1.6, 0.1, 0, -1);
        var g = new T.ExtrudeGeometry(h, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 }); g.center(); return g;
      }), mat(c, { glow: 0.6 }));
    },
    'justice-accountability': function (c) {
      var g = new T.Group(), m = mat(c, { glow: 0.5, metal: 0.6 });
      g.add(new T.Mesh(geo('post', function () { return new T.CylinderGeometry(0.1, 0.1, 1.8, 8); }), m));
      var beam = new T.Mesh(geo('beam', function () { return new T.BoxGeometry(2.1, 0.12, 0.12); }), m); beam.position.y = 0.8; g.add(beam);
      var pan = geo('pan', function () { return new T.ConeGeometry(0.45, 0.4, 16, 1, true); });
      [-0.95, 0.95].forEach(function (x) { var p = new T.Mesh(pan, m); p.position.set(x, 0.35, 0); g.add(p); });
      return g;
    },
    'science-security': function (c) {
      var g = new T.Group(), m = mat(c, { glow: 0.6, metal: 0.4 });
      g.add(new T.Mesh(geo('nucleus', function () { return new T.SphereGeometry(0.32, 16, 12); }), m));
      var ring = geo('orbit', function () { return new T.TorusGeometry(1, 0.07, 8, 32); });
      [0, Math.PI / 3, -Math.PI / 3].forEach(function (r) { var o = new T.Mesh(ring, m); o.rotation.x = Math.PI / 2; o.rotation.y = r; g.add(o); });
      return g;
    },
    'theory': function (c) {
      var g = new T.Group();
      g.add(new T.Mesh(geo('ico', function () { return new T.IcosahedronGeometry(1.1); }), mat(c, { wire: true, glow: 0.8 })));
      g.add(new T.Mesh(geo('icoIn', function () { return new T.IcosahedronGeometry(0.55); }), mat(c, { opacity: 0.6 })));
      return g;
    }
  };
  var GLYPHS = {
    'genocide': '◆', 'massacre': '▼', 'war': '⛨\uFE0E', 'concealment': '❐', 'industrial-disaster': '⚠\uFE0E', 'criminal-case': '§', 'claim': '?', 'war-crime': '✕', 'torture-detention': '▣', 'forced-removal': '➤',
    'enslavement-forced-labor': '⛓\uFE0E', 'repression': '⬢', 'famine': '◡', 'covert-intervention': '⬟', 'covert-program': '◉',
    'human-experimentation': '⬮', 'protest-resistance': '★', 'theory': '?', 'conquest-occupation': '⚑\uFE0E',
    'rights-law': '▥', 'welfare-opportunity': '⌂', 'humanitarian-aid': '✚', 'environment-health': '❦\uFE0E', 'redress-apology': '♥\uFE0E', 'justice-accountability': '⚖\uFE0E', 'science-security': '⚛\uFE0E'
  };

  // Soft glow halo behind each icon.
  var glowTex = null;
  function glowTexture() {
    if (glowTex) return glowTex;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,0.85)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.28)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    glowTex = new T.CanvasTexture(c); return glowTex;
  }
  var live = [];
  // Icons sit at objectAltitude 0.03 of a 100-unit globe radius = 3 units above the surface.
  var SURFACE = 3, LIFT = 1.45;
  var globalScale = 1;
  function make(e, type, color, opts) {
    opts = opts || {};
    var build = BUILDERS[opts.theory ? 'theory' : type] || BUILDERS['covert-intervention'];
    var outer = new T.Group();
    var spin = new T.Group();
    spin.add(build(color));
    outer.add(spin);
    // Ground marker: a thin stem down to a soft ring on the surface, so each icon reads as a pin
    // standing on its exact location (and never looks sunk into the globe).
    var stemMat = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.55, depthWrite: false });
    var stem = new T.Mesh(geo('stem', function () { var c = new T.CylinderGeometry(0.05, 0.05, 1, 6); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), stemMat);
    stem.userData.stem = true; outer.add(stem);
    var ring = new T.Mesh(geo('gring', function () { return new T.RingGeometry(0.55, 0.8, 32); }), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }));
    ring.userData.ground = true; outer.add(ring);
    // Invisible, slightly larger target so small or crowded icons are easy to click.
    var hit = new T.Mesh(geo('hit', function () { return new T.SphereGeometry(1.7, 10, 8); }), hitMat || (hitMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })));
    hit.position.z = LIFT; outer.add(hit);
    var glow = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: color, transparent: true, opacity: opts.theory ? 0.3 : 0.6, blending: T.AdditiveBlending, depthWrite: false }));
    glow.scale.set(5, 5, 1); glow.userData.glow = true; spin.add(glow);
    if (opts.now) {
      var pulse = new T.Mesh(geo('pulse', function () { return new T.RingGeometry(1.5, 1.75, 40); }), new T.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: 0.8, side: T.DoubleSide }));
      pulse.userData.pulse = true; outer.add(pulse);
    }
    outer.userData = { spin: spin, base: opts.size || 1, crowd: 1, crowdT: 1, glowSprite: glow, phase: Math.random() * Math.PI * 2, hover: 0, active: false, event: e };
    live.push(outer);
    return outer;
  }
  function setHover(obj, on) { if (obj) obj.userData.hoverTarget = on ? 1 : 0; }
  function setActive(id) { live.forEach(function (o) { o.userData.active = o.userData.event && o.userData.event.id === id; }); }
  function track(o) { if(live.indexOf(o)===-1)live.push(o); }
  function prune(keep) { live = live.filter(function (o) { return keep(o); }); }
  var last = performance.now();
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var calm = window.OAPrefs && window.OAPrefs.reducedMotion(), mo = calm ? 0 : 1;
    var t = calm ? 0 : now / 1000;
    for (var i = 0; i < live.length; i++) {
      var o = live[i], u = o.userData;
      u.hover += ((u.hoverTarget || 0) - u.hover) * Math.min(1, dt * 10);
      var boost = 1 + u.hover * 0.6 + (u.active ? 0.5 : 0);
      u.crowd += (u.crowdT - u.crowd) * Math.min(1, dt * 6);
      var s = u.base * globalScale * Math.max(u.crowd, u.hover * 0.9 + (u.active ? 1 : 0)) * boost;
      if (u.glowSprite) u.glowSprite.material.opacity = (0.5 + 0.25 * Math.sin(t * 2.4 + u.phase)) * (0.7 + u.hover * 0.8 + (u.active ? 0.6 : 0));
      o.scale.set(s, s, s);
      for (var k = 0; k < o.children.length; k++) {
        var pc = o.children[k];
        if (pc.userData.pulse) { if (calm) { pc.material.opacity = 0.5; pc.scale.setScalar(1.4); continue; } var f = (t * 0.7 + u.phase) % 1; pc.scale.setScalar(1 + f * 1.4); pc.material.opacity = 0.85 * (1 - f); }
      }
      u.spin.rotation.y += dt * (0.8 * mo + u.hover * 2.5);
      // Keep the icon (about 2 units tall) floating above the ground; bob gently.
      u.spin.position.z = LIFT + Math.sin(t * 1.8 + u.phase) * 0.35 * mo;
      var ground = -SURFACE / s;
      for (var q = 0; q < o.children.length; q++) {
        var gc = o.children[q];
        if (gc.userData.ground) { gc.position.z = ground + 0.02; gc.material.opacity = 0.35 + u.hover * 0.4 + (u.active ? 0.3 : 0); }
        if (gc.userData.stem) { gc.position.z = ground; gc.scale.z = Math.max(0.01, u.spin.position.z - 1 - ground); }
      }
      u.spin.traverse(function (m) {
        if (m.userData && m.userData.orbit) m.rotation.z += dt * 1.6 * mo;
        if (m.isSprite) return;
        if (m.material && m.material.emissiveIntensity != null && !m.material.wireframe) {
          if (m.material._baseGlow == null) m.material._baseGlow = m.material.emissiveIntensity;
          m.material.emissiveIntensity = m.material._baseGlow * (0.75 + 0.35 * Math.sin(t * 2.4 + u.phase)) + u.hover * 0.5;
        }
      });
    }
    requestAnimationFrame(tick);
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
    var icon = BUILDERS.genocide('#e63946'); sc.add(icon);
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
    make: make, setHover: setHover, setActive: setActive, prune: prune, track: track, glyphs: GLYPHS,
    setScale: function (s) { globalScale = s; },
    setCrowd: function (obj, f) { if (obj) obj.userData.crowdT = f; }
  };
})();
