/* Pictures for the globe, without stalls.
   A large picture has to be unpacked and copied to the graphics card. Done in one go, that stops the page for as long as
   it takes, in the middle of a camera move. Here the browser unpacks it in the background, and it is copied in strips, one
   per frame, before it is shown. Browsers that cannot do this get three.js's own loader. */
(function () {
  'use strict';
  var PER_FRAME = 1.5e6, line = Promise.resolve(), able = null;   // dots copied in one frame; one picture at a time
  // Some browsers take the option to turn a picture upside down and ignore it, so it is tried once on two dots.
  function check() {
    return able || (able = Promise.resolve().then(function () {
      var c = document.createElement('canvas'); c.width = 1; c.height = 2; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1);
      return createImageBitmap(c, 0, 0, 1, 2, HOW).then(function (b) { x.clearRect(0, 0, 1, 2); x.drawImage(b, 0, 0); return x.getImageData(0, 1, 1, 1).data[0] > 200 && x.getImageData(0, 0, 1, 1).data[0] < 50; });
    }).catch(function () { return false; }));
  }
  var HOW = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  function frame() { return new Promise(function (go) { var done = false, f = function () { if (!done) { done = true; go(); } }; requestAnimationFrame(f); setTimeout(f, 120); }); }   // a hidden tab draws no frames

  function plain(url, dress) {
    return new Promise(function (ok, no) { new window.THREE.TextureLoader().load(url, function (t) { dress(t); ok(t); }, undefined, no); });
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
