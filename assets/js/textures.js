/* Pictures for the globe, without stalls.
   A large picture has to be unpacked and copied to the graphics card. Done in one go, that stops the page for as long as
   it takes, in the middle of a camera move. Here the browser unpacks it in the background, and it is copied in strips, one
   per frame, before it is shown. Browsers that cannot do this get three.js's own loader. */
(function () {
  'use strict';
  var PER_FRAME = 1.5e6, line = Promise.resolve(), able = null;   // dots copied in one frame; one picture at a time
  // On an iPhone the strips came out in the wrong order: the north of the Earth stood again where the south should be (seen
  // 28 December 2026). A large screen or Safari's engine on Linux does not show it, so every Apple browser gets the plain loader.
  function apple() { return /Apple/.test(navigator.vendor || ''); }
  // Other browsers are tried once on a small picture, cut and turned the same way as the real one. Each row has its own gray.
  function check() {
    return able || (able = Promise.resolve().then(function () {
      if (apple()) return false;
      var c = document.createElement('canvas'), gray = function (y) { return 20 + y * 30; }; c.width = 4; c.height = 8; var x = c.getContext('2d');
      for (var y = 0; y < 8; y++) { x.fillStyle = 'rgb(' + [gray(y), gray(y), gray(y)] + ')'; x.fillRect(0, y, 4, 1); }
      return createImageBitmap(c, RAW).then(function (all) { return Promise.all([0, 3, 6].map(function (from) { return createImageBitmap(all, 0, from, 4, 2, HOW).then(function (b) {
        x.clearRect(0, 0, 4, 8); x.drawImage(b, 0, 0); var got = x.getImageData(1, 0, 1, 2).data; return Math.abs(got[0] - gray(from + 1)) < 6 && Math.abs(got[4] - gray(from)) < 6;
      }); })); }).then(function (good) { return good.every(Boolean); });
    }).catch(function () { return false; }));
  }
  var HOW = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  function frame() { return new Promise(function (go) { var done = false, f = function () { if (!done) { done = true; go(); } }; requestAnimationFrame(f); setTimeout(f, 120); }); }   // a hidden tab draws no frames

  function plain(url, dress) {
    return new Promise(function (ok, no) { new window.THREE.TextureLoader().load(url, function (t) {
      dress(t); var show = function () { ok(t); }; if (t.image && t.image.decode) t.image.decode().then(show, show); else show();   // unpacked before it is shown
    }, undefined, no); });
  }
  function strips(url, renderer, dress) {
    var T3 = window.THREE;
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, RAW); }).then(function (all) {
      var w = all.width, h = all.height, tex = new T3.DataTexture(null, w, h, T3.RGBAFormat, T3.UnsignedByteType), y = 0, rows = Math.max(64, Math.floor(PER_FRAME / w));
      tex.magFilter = T3.LinearFilter; tex.minFilter = T3.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.flipY = false; tex.unpackAlignment = 4;
      dress(tex); tex.source.dataReady = false; tex.needsUpdate = true; renderer.initTexture(tex); tex.generateMipmaps = false;   // room for the picture, still empty
      function next() {
        if (y >= h) { all.close(); tex.source.dataReady = true; return tex; }
        var n = Math.min(rows, h - y);
        return createImageBitmap(all, 0, y, w, n, HOW).then(function (part) { return frame().then(function () {
          var from = new T3.Texture(part); from.flipY = false; from.colorSpace = tex.colorSpace;
          y += n; tex.generateMipmaps = y >= h;   // the smaller sizes are made once, after the last strip
          renderer.copyTextureToTexture(from, tex, null, new T3.Vector2(0, h - y)); part.close(); return next();
        }); });
      }
      return Promise.resolve(next()).catch(function (e) { all.close(); tex.dispose(); throw e; });
    });
  }
  // dress(texture) sets its colors and sharpness before it is made. Resolves to a texture that is ready to draw.
  window.OATexture = { load: function (url, renderer, dress) {
    dress = dress || function () {};
    var job = line.then(check).then(function (good) {
      if (!good || !renderer.initTexture || !renderer.copyTextureToTexture) return plain(url, dress);
      return strips(url, renderer, dress).catch(function () { return plain(url, dress); });
    });
    line = job.catch(function () {}); return job;
  } };
})();
