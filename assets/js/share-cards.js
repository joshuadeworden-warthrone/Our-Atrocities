/* Share cards: an image of one event or personal story, made in the reader's browser, to post or save.
 * Three shapes: a link preview (1200x630), a feed post (1080x1350) and a phone story (1080x1920).
 * app.js supplies the facts (eventCardData, personCardData); this file only lays them out and opens the dialog.
 * Photos are local copies listed in data/card-photos.json (scripts/build_card_photos.py), because a canvas cannot
 * export an image that came from another site. Without a photo the card shows the place on a globe instead. */
(function () {
  'use strict';

  var FORMATS = {
    link: { w: 1200, h: 630, label: 'Link post', hint: 'X, Facebook, Reddit' },
    feed: { w: 1080, h: 1350, label: 'Feed post', hint: 'Instagram, Threads' },
    story: { w: 1080, h: 1920, label: 'Story', hint: 'Instagram, TikTok, WhatsApp' }
  };
  var INK = '#f6f2ea', SOFT = '#d9d2c6', MUTED = '#a89f91', GOLD = '#d9b67c', BACK = '#0d0c0b', LINE = '#37322a';
  var SERIF = '"OA Card Serif", Georgia, serif', SANS = '"OA Card Sans", system-ui, sans-serif', WORDMARK = '"OA Wordmark", Georgia, serif';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* ---------- Things a card needs, each loaded once and only when a card is opened ---------- */
  function once(fn) { var p; return function () { return p || (p = fn().catch(function (err) { p = null; throw err; })); }; }
  function json(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }); }
  var LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212';
  var LATIN_EXT = 'U+0100-0101,U+0104-010F,U+0112-0127,U+012A-0130,U+0132-0151,U+0154-0167,U+016A-019F,U+01A2-01AE,U+01B1-02BA,U+1E00-1E9F,U+1EF2-1EFF';
  var VIETNAMESE = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF1';
  // The card's own fonts, so an image looks the same whichever device made it.
  var addFonts = once(function () {
    [['OA Card Serif', 'source-serif-4', '600', true], ['OA Card Sans', 'inter', '500', true], ['OA Card Sans', 'inter', '700', false]].forEach(function (f) {
      var sets = [['latin', LATIN], ['latin-ext', LATIN_EXT]].concat(f[3] ? [['vietnamese', VIETNAMESE]] : []);
      sets.forEach(function (s) {
        document.fonts.add(new FontFace(f[0], 'url(' + new URL('assets/fonts/' + f[1] + '-' + s[0] + '-' + f[2] + '-normal.woff2', document.baseURI).href + ')', { weight: f[2], unicodeRange: s[1] }));
      });
    });
    return Promise.resolve();
  });
  function fontsFor(text) {
    if (!window.FontFace || !document.fonts) return Promise.resolve();
    return addFonts().then(function () {
      return Promise.all(['600 40px "OA Card Serif"', '500 20px "OA Card Sans"', '700 20px "OA Card Sans"', '600 20px "OA Wordmark"'].map(function (f) { return document.fonts.load(f, text); }));
    }).catch(function () { /* system fonts are a fine fallback */ });
  }
  var photoList = once(function () { return json('data/card-photos.json').then(function (d) { return d.photos || {}; }); });
  var world = once(function () { return json('assets/vendor/countries-110m.json').then(function (d) { return window.topojson.feature(d, d.objects.countries).features; }); });
  var qrLibrary = once(function () {
    return new Promise(function (resolve, reject) {
      if (window.qrcode) { resolve(window.qrcode); return; }
      var s = document.createElement('script'); s.src = 'assets/vendor/qrcode-generator/qrcode.js';
      s.onload = function () { resolve(window.qrcode); }; s.onerror = reject; document.head.appendChild(s);
    });
  });
  function loadPhoto(id) {
    return photoList().then(function (list) {
      var p = list[id]; if (!p) return null;
      return new Promise(function (resolve) {
        var im = new Image();
        im.onload = function () { resolve({ image: im, focus: p.focus || [0.5, 0.4], zoom: p.zoom || 1 }); };
        im.onerror = function () { resolve(null); };
        im.src = 'assets/cards/' + encodeURIComponent(id) + '.webp';
      });
    }).catch(function () { return null; });
  }
  // One plain line per record, written from the record's own text, for the records that have one. The rest use their opening sentences.
  var cardLines = once(function () { return json('data/card-lines.json'); });
  function image(src) { return new Promise(function (resolve, reject) { var im = new Image(); im.onload = function () { resolve(im); }; im.onerror = reject; im.src = src; }); }
  var emblem = once(function () { return image('assets/img/logo-still.webp'); });
  // The Earth's surface, read once as pixels, for cards that have no photo.
  var earth = once(function () {
    return image('assets/img/earth-blue-marble-lite.webp').then(function (im) {
      var c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height);
    });
  });
  var optional = function (p) { return p.catch(function () { return null; }); };

  /* ---------- Text ---------- */
  function font(g, weight, size, family) { g.font = weight + ' ' + size + 'px ' + family; }
  function lines(g, text, width) {
    var out = [], line = '';
    String(text).split(/\s+/).forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (line && g.measureText(t).width > width) { out.push(line); line = w; } else line = t;
    });
    if (line) out.push(line);
    return out;
  }
  function clip(g, text, width) {
    text = String(text || '');
    if (g.measureText(text).width <= width) return text;
    while (text && g.measureText(text + '…').width > width) text = text.slice(0, -1);
    return text.replace(/[\s,;:·(]+$/, '') + '…';
  }
  // The largest size at which the whole text fits, between max and min; below min it is cut with an ellipsis.
  function fit(g, text, o) {
    for (var size = o.max; ; size -= 2) {
      font(g, o.weight, size, o.family);
      var l = lines(g, text, o.width), wide = l.some(function (x) { return g.measureText(x).width > o.width; });
      if ((l.length <= o.lines && !wide) || size <= o.min) {
        if (l.length > o.lines) { l = l.slice(0, o.lines); l[o.lines - 1] = clip(g, l[o.lines - 1] + ' …', o.width); }
        return { size: size, lines: l, leading: Math.round(size * o.leading) };
      }
    }
  }
  var ABBR = /(?:\b(?:Col|Gen|Lt|Capt|Sgt|Maj|Adm|Gov|Sen|Rep|Pres|Mr|Mrs|Ms|Dr|St|Mt|Ft|No|Jr|Sr|Inc|Co|vs|c|ca|approx|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec)|\b[A-Z]|\bU\.S|\bU\.N|\bD\.C)\.$/;
  function sentences(text) {
    var out = [];
    String(text || '').replace(/\s*\[s\d+\]/g, '').trim().split(/\s+(?=[A-Z0-9"\u201c(])/).forEach(function (part) {
      var last = out[out.length - 1];
      if (last && (!/[.!?]["\u201d')]*$/.test(last) || ABBR.test(last))) out[out.length - 1] = last + ' ' + part; else out.push(part);
    });
    return out;
  }
  // As many whole sentences as fit the space at a comfortable size, so a card never stops mid-thought.
  // Later sentences often carry the harm itself, so more words beat bigger words.
  // `complete` marks a line written for the card: its last sentence is often the point, so the title gives way to it.
  function fitSentences(g, text, o) {
    var all = sentences(text), comfortable = o.min + (o.max - o.min) * 0.2, size, n, l;
    for (n = Math.min(4, all.length); n > 0; n--) {
      if (n > 1 && all.slice(0, n).join(' ').length > 300) continue; // a card is read at a glance
      for (size = o.max; size >= (n > 1 && !(o.complete && n === all.length) ? comfortable : o.min); size--) {
        font(g, 500, size, SANS);
        l = lines(g, all.slice(0, n).join(' '), o.width);
        if (l.length * Math.round(size * 1.45) <= o.height) return { size: size, lines: l, leading: Math.round(size * 1.45), whole: n === all.length || (!o.complete && all.slice(0, n).join(' ').length > 110) };
      }
    }
    var room = Math.floor(o.height / Math.round(o.min * 1.45));
    if (!all.length || room < 1) return { size: o.min, lines: [], leading: 0, whole: !all.length };
    return fit(g, all[0], { weight: 500, family: SANS, max: o.min, min: o.min, width: o.width, lines: room, leading: 1.45 });
  }
  function write(g, t, x, y) { t.lines.forEach(function (l, i) { g.fillText(l, x, y + i * t.leading); }); return y + t.lines.length * t.leading; }
  function spaced(g, text, px) { if ('letterSpacing' in g) g.letterSpacing = px + 'px'; return text; }

  /* ---------- Pictures ---------- */
  function rgba(hex, a) { var n = parseInt(String(hex).slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function shade(g, x, y, w, h, vertical, stops) {
    var s = vertical ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
    stops.forEach(function (p) { s.addColorStop(p[0], rgba(BACK, p[1])); });
    g.fillStyle = s; g.fillRect(x, y, w, h);
  }
  function drawPhoto(g, photo, x, y, w, h) {
    var im = photo.image, s = Math.max(w / im.width, h / im.height) * photo.zoom, sw = w / s, sh = h / s;
    var sx = Math.max(0, Math.min(im.width - sw, im.width * photo.focus[0] - sw / 2));
    var sy = Math.max(0, Math.min(im.height - sh, im.height * photo.focus[1] - sh / 2));
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
    // Quiet the brightest photos so the words and the photo sit in one picture.
    g.fillStyle = rgba(BACK, 0.16); g.fillRect(x, y, w, h);
  }
  // The Earth as seen from above the event, the same Earth as in the emblem, with a gold ring on the place.
  function drawGlobe(g, surface, features, at, cx, cy, r, color) {
    var rad = Math.PI / 180, la0 = (at.lat - 10) * rad, ln0 = (at.lng + 8) * rad, sin0 = Math.sin(la0), cos0 = Math.cos(la0);
    var project = function (lng, lat) {
      var la = lat * rad, d = lng * rad - ln0;
      return [cx + Math.cos(la) * Math.sin(d) * r, cy - (cos0 * Math.sin(la) - sin0 * Math.cos(la) * Math.cos(d)) * r, sin0 * Math.sin(la) + cos0 * Math.cos(la) * Math.cos(d)];
    };
    var glow = g.createRadialGradient(cx, cy, r * 0.97, cx, cy, r * 1.16);
    glow.addColorStop(0, 'rgba(120,165,225,.38)'); glow.addColorStop(1, 'rgba(120,165,225,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, r * 1.16, 0, 7); g.fill();
    var size = Math.ceil(r * 2), c = document.createElement('canvas'), W = surface ? surface.width : 0, H = surface ? surface.height : 0; c.width = c.height = size;
    var b = c.getContext('2d'), out = b.createImageData(size, size), px = out.data, from = surface && surface.data;
    for (var j = 0; j < size; j++) for (var i = 0; i < size; i++) {
      var x = (i + 0.5) / r - 1, y = 1 - (j + 0.5) / r, rr = x * x + y * y; if (rr >= 1) continue;
      var z = Math.sqrt(1 - rr), o = (j * size + i) * 4, light = Math.max(0.16, Math.min(1.25, 0.28 + 1.05 * (-0.42 * x + 0.42 * y + 0.8 * z)));
      var rim = Math.pow(1 - z, 3) * 70, R = 18, G = 34, B = 58;
      if (from) {
        var u = ((ln0 + Math.atan2(x, z * cos0 - y * sin0)) / (2 * Math.PI) + 0.5) % 1, v = 0.5 - Math.asin(Math.max(-1, Math.min(1, y * cos0 + z * sin0))) / Math.PI; if (u < 0) u += 1;
        // Blend the four nearest points, so the coastlines stay smooth when enlarged.
        var fx = u * W - 0.5, fy = Math.max(0, Math.min(H - 1.001, v * H - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
        var p0 = (y0 * W + (x0 + W) % W) * 4, p1 = (y0 * W + (x0 + 1) % W) * 4, q0 = p0 + W * 4, q1 = p1 + W * 4;
        var mix = function (k) { return (from[p0 + k] * (1 - ax) + from[p1 + k] * ax) * (1 - ay) + (from[q0 + k] * (1 - ax) + from[q1 + k] * ax) * ay; };
        R = mix(0) * 1.25 + 6; G = mix(1) * 1.25 + 8; B = mix(2) * 1.2 + 12;
      }
      px[o] = R * light + rim * 0.5; px[o + 1] = G * light + rim * 0.8; px[o + 2] = B * light + rim * 1.3;
      px[o + 3] = Math.min(1, (1 - Math.sqrt(rr)) * r) * 255;
    }
    b.putImageData(out, 0, 0); g.drawImage(c, cx - r, cy - r);
    // Borders, faint, to help a reader place it.
    g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 0.9;
    (features || []).forEach(function (f) {
      (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach(function (rings) {
        rings.forEach(function (ring) { var on = false; g.beginPath(); ring.forEach(function (at) { var q = project(at[0], at[1]); if (q[2] > 0.02) { if (on) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); on = true; } else on = false; }); g.stroke(); });
      });
    });
    var m = project(at.lng, at.lat);
    g.fillStyle = 'rgba(13,12,11,.35)'; g.beginPath(); g.arc(m[0], m[1], 30, 0, 7); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.arc(m[0], m[1], 30, 0, 7); g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(m[0], m[1], 10, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
  }
  // One light for each person who was killed, for a serial murder case. The same case always gets the same picture.
  function drawLights(g, n, a, color, top, bottom) {
    var spots = [], seed = n * 7919 + 13, next = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var left = a.x + 50, w = a.w - 100, h = bottom - top, gap = Math.min(150, Math.sqrt(w * h / n) * 0.78), r = Math.max(3.2, Math.min(9, gap * 0.1));
    for (var tries = 0; spots.length < n; tries++) {
      var x = left + next() * w, y = top + next() * h, near = gap * Math.pow(0.97, Math.floor(tries / 400));
      if (spots.every(function (s) { return Math.hypot(s[0] - x, s[1] - y) >= near; })) spots.push([x, y]);
    }
    spots.forEach(function (s) {
      var size = r * (0.8 + next() * 0.5), glow = g.createRadialGradient(s[0], s[1], 0, s[0], s[1], size * 4.5);
      glow.addColorStop(0, rgba(color, 0.5)); glow.addColorStop(1, rgba(color, 0));
      g.fillStyle = glow; g.beginPath(); g.arc(s[0], s[1], size * 4.5, 0, 7); g.fill();
      g.fillStyle = '#fff3d8'; g.beginPath(); g.arc(s[0], s[1], size, 0, 7); g.fill();
    });
  }
  // The emblem and the name, as in the site's header. x is the left edge, y the middle of the emblem's globe. Returns the right edge.
  function drawBrand(g, mark, x, y, size) {
    var w = size * 3.1;
    if (mark) { var h = w * mark.height / mark.width; g.imageSmoothingQuality = 'high'; g.drawImage(mark, x, y - h * 0.6, w, h); x += w + size * 0.62; }
    font(g, 600, size, WORDMARK); spaced(g, '', size * 0.13); g.fillStyle = '#f4ecdb'; g.fillText('OUR ATROCITIES', x, y + size * 0.36);
    x += g.measureText('OUR ATROCITIES').width; spaced(g, '', 0); return x;
  }
  function drawQr(g, make, url, x, y, size) {
    var q = make(0, 'M'); q.addData(url); q.make();
    var n = q.getModuleCount(), cell = Math.floor(size / (n + 6)), inner = cell * n, pad = Math.round((size - inner) / 2);
    g.fillStyle = '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, size, size, 10); else g.rect(x, y, size, size); g.fill();
    g.fillStyle = '#0e0d0c';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + pad + c * cell, y + pad + r * cell, cell, cell);
  }

  /* ---------- Layout ---------- */
  // What each shape measures. "text" is the column the words sit in; the picture fills "art".
  function plan(name) {
    if (name === 'link') return { pad: 56, art: { x: 480, y: 0, w: 720, h: 630 }, text: { x: 56, w: 610, top: 48, bottom: 496 }, brand: [50, 560, 19],
      kicker: 19, title: { max: 84, min: 46, lines: 3 }, meta: 23, lede: { max: 30, min: 21 }, facts: { y: 545, label: 13, value: 27 }, credit: 13, gap: 1 };
    if (name === 'feed') return { pad: 68, art: { x: 0, y: 0, w: 1080, h: 760 }, text: { x: 68, w: 944, top: 540, bottom: 1016 }, brand: [60, 92, 30],
      kicker: 25, title: { max: 92, min: 52, lines: 3 }, meta: 29, lede: { max: 37, min: 27 }, facts: { y: 1072, label: 19, value: 38 }, credit: 17, gap: 1.5, foot: 1158 };
    return { pad: 80, art: { x: 0, y: 0, w: 1080, h: 1120 }, text: { x: 80, w: 920, top: 800, bottom: 1346 }, brand: [72, 190, 34],
      kicker: 28, title: { max: 104, min: 58, lines: 3 }, meta: 33, lede: { max: 42, min: 30 }, facts: { y: 1412, label: 21, value: 42 }, credit: 19, gap: 1.7, foot: 1520 };
  }
  function drawCard(d, name, parts) {
    var f = FORMATS[name], p = plan(name), tall = name !== 'link', c = document.createElement('canvas');
    c.width = f.w; c.height = f.h;
    var g = c.getContext('2d'), a = p.art, t = p.text;
    g.fillStyle = BACK; g.fillRect(0, 0, f.w, f.h); g.textBaseline = 'alphabetic';

    // Picture: the event's photo, or the globe turned to the place.
    if (parts.photo) {
      drawPhoto(g, parts.photo, a.x, a.y, a.w, a.h);
      if (tall) { shade(g, 0, 0, f.w, p.brand[1] * 2.3, true, [[0, 0.82], [0.5, 0.6], [1, 0]]); shade(g, 0, a.h * 0.5, f.w, a.h * 0.5 + 1, true, [[0, 0], [0.55, 0.8], [1, 1]]); }
      else { shade(g, a.x - 1, 0, 430, f.h, false, [[0, 1], [0.35, 0.86], [0.7, 0.4], [1, 0]]); shade(g, a.x, f.h - 230, a.w, 230, true, [[0, 0], [0.6, 0.72], [1, 0.94]]); }
    } else if (d.place) {
      if (tall) { drawGlobe(g, parts.earth, parts.world, d.place, f.w / 2, a.h * 0.51, a.h * 0.36, d.color); shade(g, 0, a.h * 0.55, f.w, a.h * 0.45 + 40, true, [[0, 0], [0.7, 0.9], [1, 1]]); }
      else { drawGlobe(g, parts.earth, parts.world, d.place, 950, 300, 262, d.color); shade(g, 600, 0, 200, f.h, false, [[0, 0.9], [1, 0]]); shade(g, a.x, f.h - 200, a.w, 200, true, [[0, 0], [0.7, 0.8], [1, 0.95]]); }
    } else if (d.lights) {
      drawLights(g, d.lights, tall ? a : { x: 660, y: 0, w: 540, h: 630 }, d.color, tall ? p.brand[1] + 90 : 60, tall ? t.top + 40 : 480);
      if (tall) shade(g, 0, a.h * 0.55, f.w, a.h * 0.45 + 40, true, [[0, 0], [0.8, 0.85], [1, 1]]);
    }
    var edge = drawBrand(g, parts.emblem, p.brand[0], p.brand[1], p.brand[2]);

    // Facts sit at a fixed height, so a row of cards lines up.
    var fx = p.facts, facts = tall ? d.facts : d.facts.slice(0, 2), start = tall ? t.x : edge + 58, room = tall ? t.w : 850 - start, gap = fx.value * 1.5, vs = fx.value, widths, sum;
    // Under the words on a tall card; beside the name on a wide one, after a thin rule.
    g.fillStyle = tall ? LINE : '#5a544a'; if (tall) g.fillRect(t.x, fx.y - fx.label * 2, room, 1); else g.fillRect(start - 30, fx.y - 14, 1, 52);
    // Each column takes the width its words need; if they need too much, all of them get smaller together.
    do {
      widths = facts.map(function (x) {
        font(g, 700, fx.label, SANS); spaced(g, '', fx.label * 0.1); var a = g.measureText(x[0].toUpperCase()).width; spaced(g, '', 0);
        font(g, 600, vs, SERIF); return Math.max(a, g.measureText(x[1]).width);
      });
      sum = widths.reduce(function (n, w) { return n + w; }, 0) + gap * (facts.length - 1);
    } while (sum > room && --vs > fx.value * 0.72);
    var left = start, spare = Math.max(0, Math.min((room - sum) / facts.length, fx.value * 2)), over = Math.max(0, sum - room), widest = widths.indexOf(Math.max.apply(null, widths));
    facts.forEach(function (x, i) {
      var w = widths[i] - (i === widest ? over : 0);
      font(g, 700, fx.label, SANS); spaced(g, '', fx.label * 0.1); g.fillStyle = MUTED; g.fillText(x[0].toUpperCase(), left, fx.y); spaced(g, '', 0);
      font(g, 600, vs, SERIF); g.fillStyle = x[2] || INK; g.fillText(i === widest && over ? clip(g, x[1], w) : x[1], left, fx.y + fx.value * 1.2);
      left += w + gap + spare;
    });

    // Words, measured first and then set against the facts row so short stories leave no hole in the middle.
    // Two labels that do not fit side by side become one, never a cut word.
    var label = d.kicker; font(g, 700, p.kicker, SANS); spaced(g, '', p.kicker * 0.09);
    if (!d.verdict && g.measureText(label.toUpperCase()).width > t.w - 30) { var bits = label.split(' · '), draft = bits[bits.length - 1] === 'Draft' ? ' · Draft' : ''; label = bits[0] + draft; while (g.measureText(label.toUpperCase()).width > t.w - 30 && p.kicker > 14) { p.kicker--; font(g, 700, p.kicker, SANS); } }
    spaced(g, '', 0);
    var kick = label.toUpperCase(), title, fixed, lede, most = p.title.max, first = null;
    // A date and place too long for one line lose the notes in brackets after the place first.
    var place = d.meta; font(g, 500, p.meta, SANS);
    if (g.measureText(place).width > t.w - 20 && place.lastIndexOf(' · ') > 0) { var at = place.lastIndexOf(' · '); place = place.slice(0, at) + place.slice(at).replace(/\s*\([^)]*\)/g, ''); }
    var meta = fit(g, place, { weight: 500, family: SANS, max: p.meta, min: Math.round(p.meta * 0.85), lines: 2, width: t.w - 20, leading: 1.4 });
    // A long title gives up size until the story under it says something: a whole sentence, and not only a very short one.
    do {
      var shape = { weight: 600, family: SERIF, max: most, min: Math.min(most, p.title.min), lines: p.title.lines, width: t.w - (tall ? 0 : 16), leading: 1.05 };
      title = fit(g, d.title, shape);
      // A very long title takes a fourth line before it loses any words.
      if (/…$/.test(title.lines[title.lines.length - 1])) { shape.lines = 4; shape.min = p.title.min * 0.72; title = fit(g, d.title, shape); }
      fixed = p.kicker * 1.1 + 18 * p.gap + title.lines.length * title.leading + 8 * p.gap + meta.lines.length * meta.leading + 18 * p.gap;
      lede = fitSentences(g, d.text, { max: p.lede.max, min: p.lede.min, width: t.w - 20, height: t.bottom - t.top - fixed, complete: !!d.own });
      most = title.size - 2; first = first || [title, fixed, lede];
    } while (!lede.whole && most >= p.title.min);
    // If a smaller title won no more of the story, keep the large one.
    if (first[2].lines.join(' ') === lede.lines.join(' ')) { title = first[0]; fixed = first[1]; lede = first[2]; }
    var used = fixed + lede.lines.length * lede.leading, y = tall ? t.bottom - used : t.top + Math.max(0, (t.bottom - t.top - used) * 0.5);
    y += p.kicker;
    font(g, 700, p.kicker, SANS); spaced(g, '', p.kicker * 0.09);
    if (d.verdict) {
      // A checked claim leads with the verdict, so the image cannot pass for the claim itself.
      var vw = g.measureText(d.verdict.toUpperCase()).width + p.kicker * 1.4;
      g.fillStyle = d.verdictColor; g.fillRect(t.x, y - p.kicker * 1.22, vw, p.kicker * 1.74);
      g.fillStyle = '#0f0e0d'; g.fillText(d.verdict.toUpperCase(), t.x + p.kicker * 0.7, y);
      g.fillStyle = MUTED; if (g.measureText(kick).width <= t.w - vw - 10) g.fillText(kick, t.x + vw + p.kicker * 0.8, y);
    } else {
      g.fillStyle = d.color; g.fillRect(t.x, y - p.kicker * 0.84, p.kicker * 0.32, p.kicker);
      g.fillText(clip(g, kick, t.w - 30), t.x + p.kicker * 0.85, y);
    }
    spaced(g, '', 0);
    y += 18 * p.gap + title.size * 0.86;
    font(g, 600, title.size, SERIF); g.fillStyle = INK; y = write(g, title, t.x, y) - title.leading + title.size * 0.22;
    y += 8 * p.gap + meta.size * 1.1;
    font(g, 500, meta.size, SANS); g.fillStyle = GOLD; y = write(g, meta, t.x, y) - meta.leading + meta.size * 0.2;
    y += 18 * p.gap + lede.size * 0.95;
    font(g, 500, lede.size, SANS); g.fillStyle = SOFT; write(g, lede, t.x, y);

    // Footer. Tall cards say where to read the record: images cannot carry links, so the tall cards carry a code to scan.
    if (tall) {
      var qs = name === 'feed' ? 144 : 190, qx = f.w - p.pad - qs, tw = parts.qr ? qx - t.x - 36 : t.w;
      if (parts.qr) drawQr(g, parts.qr, d.url, qx, p.foot, qs);
      var fy = p.foot + p.meta * 1.1;
      font(g, 700, p.meta, SANS); g.fillStyle = INK; g.fillText(parts.qr ? 'Scan to read the full record' : 'Read the full record', t.x, fy);
      font(g, 500, Math.round(p.meta * 0.78), SANS); g.fillStyle = MUTED;
      var sl = lines(g, d.sources.length ? 'Sources include ' + d.sources.join(', ') : 'Every claim links to its source', tw).slice(0, 3);
      if (sl.length === 3) sl[2] = clip(g, sl[2], tw);
      sl.forEach(function (l, i) { g.fillText(l, t.x, fy + p.meta * (1.45 + i * 1.12)); });
      if (parts.photo && d.credit) { font(g, 500, p.credit, SANS); g.fillStyle = '#8e8579'; g.fillText(clip(g, 'Photo: ' + d.credit, t.w), t.x, p.foot + qs + p.credit * 2.1); }
    } else {
      if (parts.photo && d.credit) {
        // Two lines if needed: the license comes last and must stay readable.
        font(g, 500, p.credit, SANS); g.fillStyle = 'rgba(244,238,228,.86)'; g.textAlign = 'right';
        var cl = lines(g, 'Photo: ' + d.credit, 300);
        if (cl.length > 3) cl = [cl[0], cl[1], clip(g, cl.slice(2).join(' '), 300)];
        cl.forEach(function (l, i) { g.fillText(l, f.w - 24, 608 - (cl.length - 1 - i) * 17); });
        g.textAlign = 'left';
      }
    }
    return c;
  }
  // format: link, feed or story. picture: "globe" leaves the photo out.
  function draw(d, format, picture) {
    return cardLines().catch(function () { return {}; }).then(function (own) { return drawWith(own[d.id] ? Object.assign({}, d, { text: own[d.id], own: true }) : d, format, picture); });
  }
  function drawWith(d, format, picture) {
    var text = [d.kicker, d.title, d.meta, d.text, d.credit, d.sources.join(), d.facts.join()].join(' ');
    return Promise.all([fontsFor(text + ' ABCDEFGHIJKLMNOPQRSTUVWXYZ…:'), picture === 'globe' || d.lights ? null : loadPhoto(d.id), format === 'link' ? null : optional(qrLibrary()), optional(emblem())])
      .then(function (r) {
        var parts = { photo: r[1], qr: r[2], emblem: r[3] };
        if (r[1] || !d.place) return drawCard(d, format, parts);
        return Promise.all([optional(earth()), optional(world())]).then(function (e) { parts.earth = e[0]; parts.world = e[1]; return drawCard(d, format, parts); });
      });
  }

  /* ---------- Dialog ---------- */
  function caption(d) {
    var first = '';
    sentences(d.text).slice(0, 4).every(function (s, i) { if (i && first.length + s.length > 330) return false; first += (first ? ' ' : '') + s; return true; });
    return d.title + (d.when ? ' (' + d.when + ')' : '') + '\n\n' + (d.verdict ? d.verdict + '. ' : '') + first + '\n\n' +
      (d.sources.length ? 'Sources include ' + d.sources.join(', ') + '.\n' : '') + 'Read the record: ' + d.url;
  }
  function networks(d) {
    var u = encodeURIComponent(d.url), line = d.title + (d.verdict ? ' (' + d.verdict.toLowerCase() + ')' : ''), t = encodeURIComponent(line), both = encodeURIComponent(line + ' ' + d.url);
    return [['X', 'https://x.com/intent/post?text=' + t + '&url=' + u], ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u], ['Bluesky', 'https://bsky.app/intent/compose?text=' + both],
      ['Reddit', 'https://www.reddit.com/submit?title=' + t + '&url=' + u], ['WhatsApp', 'https://wa.me/?text=' + both]];
  }
  var modal = null, opener = null, imageUrl = '';
  function close() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  }
  function radios(name, options, value) {
    return options.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === value ? ' checked' : '') + '><span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</span></label>';
    }).join('');
  }
  function open(d) {
    opener = document.activeElement;
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'share-modal'; modal.className = 'about'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'share-title');
      document.body.appendChild(modal);
      modal.addEventListener('click', function (ev) { if (ev.target === modal || ev.target.closest('[data-close]')) close(); });
      modal.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { ev.stopPropagation(); close(); return; }
        if (ev.key !== 'Tab') return;
        var els = [].slice.call(modal.querySelectorAll('button,a[href],input,textarea')).filter(function (x) { return x.offsetParent && !x.disabled; });
        if (ev.shiftKey && document.activeElement === els[0]) { ev.preventDefault(); els[els.length - 1].focus(); }
        else if (!ev.shiftKey && document.activeElement === els[els.length - 1]) { ev.preventDefault(); els[0].focus(); }
      });
    }
    modal.innerHTML = '<div class="about-card share-card"><button type="button" class="icon close" data-close="1" aria-label="Close">&times;</button><h2 id="share-title">' + (d.path ? 'Share this case' : 'Share this story') + '</h2>' +
      '<div class="share-grid"><div class="share-preview" aria-live="polite"><img alt=""></div><div class="share-options">' +
      '<fieldset><legend>Shape</legend>' + radios('share-format', Object.keys(FORMATS).map(function (k) { return [k, FORMATS[k].label, FORMATS[k].hint]; }), window.innerWidth <= 700 ? 'feed' : 'link') + '</fieldset>' +
      '<fieldset class="share-picture" hidden><legend>Picture</legend>' + radios('share-picture', [['photo', 'Photo'], ['globe', 'Globe']], 'photo') + '</fieldset>' +
      '<div class="share-buttons"><button type="button" class="primary" data-do="save">Download image</button>' +
      (navigator.share ? '<button type="button" data-do="native">Share…</button>' : '') + '<button type="button" data-do="image">Copy image</button><button type="button" data-do="link">Copy link</button></div>' +
      '<label class="share-caption">Caption<textarea rows="6">' + esc(caption(d)) + '</textarea></label><button type="button" data-do="caption">Copy caption</button>' +
      '<p class="share-networks"><span>Post the link to</span> ' + networks(d).map(function (n) { return '<a href="' + esc(n[1]) + '" target="_blank" rel="noopener">' + n[0] + '</a>'; }).join(' ') + '</p></div></div></div>';
    modal.hidden = false;
    var card = modal.firstChild, img = card.querySelector('img'), box = card.querySelector('.share-preview'), blob = null, turn = 0;
    var value = function (name) { return card.querySelector('input[name="' + name + '"]:checked').value; };
    var buttons = [].slice.call(card.querySelectorAll('[data-do="save"],[data-do="image"],[data-do="native"]'));
    var filename = function () { return 'our-atrocities-' + d.id + '-' + value('share-format') + '.png'; };
    function render() {
      var mine = ++turn, name = value('share-format');
      buttons.forEach(function (b) { b.disabled = true; });
      box.className = 'share-preview is-' + name;
      draw(d, name, value('share-picture')).then(function (c) { return new Promise(function (resolve) { c.toBlob(resolve, 'image/png'); }); }).then(function (made) {
        if (mine !== turn) return;
        if (!made) throw new Error('empty image');
        blob = made; if (imageUrl) URL.revokeObjectURL(imageUrl);
        imageUrl = URL.createObjectURL(made); img.src = imageUrl; img.alt = 'Share card for ' + d.title;
        buttons.forEach(function (b) { b.disabled = false; });
      }).catch(function () { if (mine === turn) box.innerHTML = '<p class="notes">This browser could not draw the image. The link and caption still work.</p>'; });
    }
    if (!d.path) photoList().then(function (list) { card.querySelector('.share-picture').hidden = !(list[d.id] && d.place); }).catch(function () {});
    card.addEventListener('change', function (ev) { if (ev.target.type === 'radio') render(); });
    card.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-do]'); if (!b) return;
      var said = function (msg) { var was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = msg; setTimeout(function () { b.textContent = was; }, 1800); };
      var copy = function (text) { navigator.clipboard.writeText(text).then(function () { said('Copied'); }, function () { prompt('Copy this', text); }); };
      var act = b.getAttribute('data-do');
      if (act === 'save') { var a = document.createElement('a'); a.href = imageUrl; a.download = filename(); document.body.appendChild(a); a.click(); a.remove(); }
      if (act === 'link') copy(d.url);
      if (act === 'caption') copy(card.querySelector('textarea').value);
      if (act === 'image') {
        if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) { said('Use Download'); return; }
        navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () { said('Copied'); }, function () { said('Use Download'); });
      }
      if (act === 'native') {
        var data = { title: d.title, text: d.title, url: d.url }, file = new File([blob], filename(), { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
        navigator.share(data).catch(function () { /* the reader closed the share sheet */ });
      }
    });
    render();
    card.querySelector('.close').focus();
  }

  window.OACards = { open: open, close: close, draw: draw };
})();
