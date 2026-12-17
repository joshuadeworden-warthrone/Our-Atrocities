/* Our Atrocities: 3D map icons, one shape per category. Needs window.THREE. */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;

  var cache = {};
  function geo(key, make) { return cache[key] || (cache[key] = make()); }
  function mat(color, opts) {
    opts = opts || {};
    return new T.MeshStandardMaterial({
      color: color, emissive: color, emissiveIntensity: opts.glow != null ? opts.glow : 0.45,
      metalness: opts.metal != null ? opts.metal : 0.35, roughness: opts.rough != null ? opts.rough : 0.3,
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
    'enslavement-forced-labor': function (c) {
      var g = new T.Group(), link = geo('link', function () { return new T.TorusGeometry(0.62, 0.2, 12, 32); });
      var a = new T.Mesh(link, mat(c, { metal: 0.8, rough: 0.25 })), b = new T.Mesh(link, mat(c, { metal: 0.8, rough: 0.25 }));
      a.position.x = -0.45; b.position.x = 0.45; b.rotation.y = Math.PI / 2; g.add(a); g.add(b); return g;
    },
    'repression': function (c) {
      var m = new T.Mesh(geo('hex', function () { return new T.CylinderGeometry(1.1, 1.1, 0.45, 6); }), mat(c, { flat: true }));
      m.rotation.x = Math.PI / 2; var g = new T.Group(); g.add(m); return g;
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
    'theory': function (c) {
      var g = new T.Group();
      g.add(new T.Mesh(geo('ico', function () { return new T.IcosahedronGeometry(1.1); }), mat(c, { wire: true, glow: 0.8 })));
      g.add(new T.Mesh(geo('icoIn', function () { return new T.IcosahedronGeometry(0.55); }), mat(c, { opacity: 0.6 })));
      return g;
    }
  };
  var GLYPHS = {
    'genocide': '◆', 'massacre': '▼', 'war-crime': '✕', 'torture-detention': '▣', 'forced-removal': '➤',
    'enslavement-forced-labor': '∞', 'repression': '⬢', 'covert-intervention': '⬟', 'covert-program': '◉',
    'human-experimentation': '⬮', 'protest-resistance': '★', 'theory': '?'
  };

  var live = [];
  var globalScale = 1;
  function make(e, type, color, opts) {
    opts = opts || {};
    var build = BUILDERS[opts.theory ? 'theory' : type] || BUILDERS['covert-intervention'];
    var outer = new T.Group();
    var spin = new T.Group();
    spin.add(build(color));
    outer.add(spin);
    outer.userData = { spin: spin, base: opts.size || 1, phase: Math.random() * Math.PI * 2, hover: 0, active: false, event: e };
    live.push(outer);
    return outer;
  }
  function setHover(obj, on) { if (obj) obj.userData.hoverTarget = on ? 1 : 0; }
  function setActive(id) { live.forEach(function (o) { o.userData.active = o.userData.event && o.userData.event.id === id; }); }
  function prune(keep) { live = live.filter(function (o) { return keep(o); }); }
  var last = performance.now();
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = now / 1000;
    for (var i = 0; i < live.length; i++) {
      var o = live[i], u = o.userData;
      u.hover += ((u.hoverTarget || 0) - u.hover) * Math.min(1, dt * 10);
      var boost = 1 + u.hover * 0.6 + (u.active ? 0.5 : 0);
      var s = u.base * globalScale * boost;
      o.scale.set(s, s, s);
      u.spin.rotation.y += dt * (0.8 + u.hover * 2.5);
      u.spin.position.z = Math.sin(t * 1.8 + u.phase) * 0.6;
      u.spin.traverse(function (m) {
        if (m.userData && m.userData.orbit) m.rotation.z += dt * 1.6;
        if (m.material && m.material.emissiveIntensity != null && !m.material.wireframe) {
          if (m.material._baseGlow == null) m.material._baseGlow = m.material.emissiveIntensity;
          m.material.emissiveIntensity = m.material._baseGlow * (0.75 + 0.35 * Math.sin(t * 2.4 + u.phase)) + u.hover * 0.5;
        }
      });
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.OAIcons = {
    make: make, setHover: setHover, setActive: setActive, prune: prune, glyphs: GLYPHS,
    setScale: function (s) { globalScale = s; }
  };
})();
