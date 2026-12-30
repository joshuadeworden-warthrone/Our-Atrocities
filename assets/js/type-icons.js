/* The Atlas's own icon for each kind of event, on a 24 by 24 grid. One set for the globe, the 2D map, the 3D icons,
   the map key and the filters, so a symbol always means the same thing and looks the same on every device.
   Each icon is a list of parts. A part is an outline, then any holes in it. Outlines use only M, L, C and Z, because icons.js also builds the 3D icons from them. */
(function (root) {
  'use strict';
  var n = function (x) { return +x.toFixed(2); }, K = 0.5523;
  function poly() { var p = arguments, d = ''; for (var i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + n(p[i]) + ' ' + n(p[i + 1]); return d + 'Z'; }
  function oval(cx, cy, rx, ry, turn) {
    var c = Math.cos((turn || 0) * Math.PI / 180), s = Math.sin((turn || 0) * Math.PI / 180), at = function (x, y) { x *= rx; y *= ry; return n(cx + x * c - y * s) + ' ' + n(cy + x * s + y * c); };
    return 'M' + at(1, 0) + 'C' + at(1, K) + ' ' + at(K, 1) + ' ' + at(0, 1) + 'C' + at(-K, 1) + ' ' + at(-1, K) + ' ' + at(-1, 0) + 'C' + at(-1, -K) + ' ' + at(-K, -1) + ' ' + at(0, -1) + 'C' + at(K, -1) + ' ' + at(1, -K) + ' ' + at(1, 0) + 'Z';
  }
  function dot(cx, cy, r) { return oval(cx, cy, r, r); }
  function box(x, y, w, h, r) { // r: how round the corners are
    r = r || 0; if (!r) return poly(x, y, x + w, y, x + w, y + h, x, y + h);
    var k = r * (1 - K), X = x + w, Y = y + h, p = function () { return Array.prototype.map.call(arguments, n).join(' '); };
    return 'M' + p(x + r, y) + 'L' + p(X - r, y) + 'C' + p(X - k, y, X, y + k, X, y + r) + 'L' + p(X, Y - r) + 'C' + p(X, Y - k, X - k, Y, X - r, Y) + 'L' + p(x + r, Y) + 'C' + p(x + k, Y, x, Y - k, x, Y - r) + 'L' + p(x, y + r) + 'C' + p(x, y + k, x + k, y, x + r, y) + 'Z';
  }
  function bar(x1, y1, x2, y2, w) { var l = Math.hypot(x2 - x1, y2 - y1), a = (y2 - y1) / l * w / 2, b = (x2 - x1) / l * w / 2; return poly(x1 + a, y1 - b, x2 + a, y2 - b, x2 - a, y2 + b, x1 - a, y1 + b); }
  function turned(cx, cy, w, h, deg) { var a = deg * Math.PI / 180, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; return bar(cx - c, cy - s, cx + c, cy + s, h); }
  function stone(x, y, w, h) { var r = w / 2, k = r * (1 - K); return 'M' + n(x) + ' ' + n(y + h) + 'L' + n(x) + ' ' + n(y + r) + 'C' + n(x) + ' ' + n(y + k) + ' ' + n(x + k) + ' ' + n(y) + ' ' + n(x + r) + ' ' + n(y) + 'C' + n(x + w - k) + ' ' + n(y) + ' ' + n(x + w) + ' ' + n(y + k) + ' ' + n(x + w) + ' ' + n(y + r) + 'L' + n(x + w) + ' ' + n(y + h) + 'Z'; }
  function sword(f) { var x = function (v) { return f ? 24 - v : v; }; return [[poly(x(3), 3, x(6.2), 3.5, x(16.2), 14.2, x(14.2), 16.2, x(3.5), 6.2)], [bar(x(12.6), 18.1, x(18.1), 12.6, 2)], [bar(x(16.6), 16.6, x(20), 20, 2.3)], [dot(x(20.3), 20.3, 1.7)]]; }
  var question = 'M6.9 8.6C6.9 5.4 9.1 3 12.2 3C15.3 3 17.4 5 17.4 7.8C17.4 10 16.3 11.2 14.9 12.3C13.8 13.2 13.5 13.7 13.5 15.2L10.3 15.2C10.3 12.8 10.9 11.7 12.3 10.6C13.5 9.6 14 9 14 7.9C14 6.7 13.3 5.9 12.2 5.9C11 5.9 10.2 6.8 10.2 8.6Z';
  var SHIELD = 'M12 2.2C14.4 4 17.2 4.8 20.2 4.9L20.2 11.2C20.2 16 17.2 19.7 12 21.8C6.8 19.7 3.8 16 3.8 11.2L3.8 4.9C6.8 4.8 9.6 4 12 2.2Z';
  var ICONS = {
    // the site's own mark: a cut stone with a ring around it
    'genocide': [[poly(12, 1.8, 19.4, 12, 12, 22.2, 4.6, 12)],
      ['M4.8 9.2C2 9.9 .4 10.9 .4 12.2C.4 13.6 2.2 14.7 5 15.4L4 13.7C2.9 13.2 2.4 12.7 2.4 12.2C2.4 11.7 2.9 11.2 3.7 10.8Z'], ['M19.2 9.2C22 9.9 23.6 10.9 23.6 12.2C23.6 13.6 21.8 14.7 19 15.4L20 13.7C21.1 13.2 21.6 12.7 21.6 12.2C21.6 11.7 21.1 11.2 20.3 10.8Z']],
    'massacre': [[stone(8.2, 3.4, 7.6, 15.2)], [stone(1.6, 8.4, 5, 10.2)], [stone(17.4, 8.4, 5, 10.2)], [box(1, 19.9, 22, 2, .6)]],
    'war': sword(false).concat(sword(true)),
    'war-crime': [[SHIELD, poly(13.6, 3.6, 9.3, 10.6, 12.4, 11.9, 9.6, 20, 11.6, 20.6, 15.6, 10.7, 12.3, 9.3, 15.6, 4.4)]], // a shield, broken
    'torture-detention': [[box(2.6, 2.6, 18.8, 18.8, 1.8), box(5, 5, 2.5, 14), box(9.4, 5, 5.2, 14), box(16.5, 5, 2.5, 14)], [box(11, 5, 2, 14)]],
    'forced-removal': [[box(8, 3, 8, 6, 1.6), box(10, 5, 4, 4)], [box(2.2, 7.2, 3.2, 13.6, 1.4)], [box(6.8, 7.2, 10.4, 13.6)], [box(18.6, 7.2, 3.2, 13.6, 1.4)]],
    'enslavement-forced-labor': [[oval(7.6, 7.6, 6.3, 4.3, 45), oval(7.6, 7.6, 3.7, 1.75, 45)], [oval(16.4, 16.4, 6.3, 4.3, 45), oval(16.4, 16.4, 3.7, 1.75, 45)], [turned(12, 12, 8, 2.4, 45)]],
    'repression': [['M4.6 2.8L19.4 2.8C21 2.8 22 3.8 22 5.4L22 14.4C22 16 21 17 19.4 17L11.6 17L6.4 21.8L6.4 17L4.6 17C3 17 2 16 2 14.4L2 5.4C2 3.8 3 2.8 4.6 2.8Z', poly(8.6, 5.6, 12, 8.4, 15.4, 5.6, 16.8, 7.1, 13.5, 9.9, 16.8, 12.7, 15.4, 14.2, 12, 11.4, 8.6, 14.2, 7.2, 12.7, 10.5, 9.9, 7.2, 7.1)]],
    'famine': [[oval(12, 9.2, 10.4, 3.4), oval(12, 9.2, 7.9, 1.5)], ['M1.8 12C4.4 13.9 8 14.5 12 14.5C16 14.5 19.6 13.9 22.2 12C21.6 16.2 19 18.9 15.8 19.9L15.8 21.6L8.2 21.6L8.2 19.9C5 18.9 2.4 16.2 1.8 12Z']],
    'covert-intervention': [[dot(12, 12, 10), 'M12 5.6C14 5.6 15.4 7 15.4 8.9C15.4 10.3 14.7 11.3 13.6 11.9L14.9 18L9.1 18L10.4 11.9C9.3 11.3 8.6 10.3 8.6 8.9C8.6 7 10 5.6 12 5.6Z']],
    'covert-program': [['M1.2 12C3.9 7.6 7.6 5.2 12 5.2C16.4 5.2 20.1 7.6 22.8 12C20.1 16.4 16.4 18.8 12 18.8C7.6 18.8 3.9 16.4 1.2 12Z', dot(12, 12, 4.9)], [dot(12, 12, 2.7)]],
    'concealment': [[poly(4, 1.8, 14.6, 1.8, 20, 7.2, 20, 22.2, 4, 22.2), box(6.8, 6, 5.4, 1.9), box(6.8, 10.2, 10.4, 3), box(6.8, 15.4, 7, 3)]],
    'industrial-disaster': [[poly(2, 22, 2, 12.4, 8, 8.8, 8, 12.4, 14, 8.8, 14, 12.4, 15.2, 12.4, 15.8, 2.4, 19.8, 2.4, 20.6, 12.4, 22, 12.4, 22, 22), box(5, 15.6, 3, 3), box(10.5, 15.6, 3, 3), box(16, 15.6, 3, 3)]],
    'criminal-case': [[turned(9.6, 8.6, 8.2, 6, 45)], [turned(6, 12.2, 2.2, 8.4, 45)], [turned(13.2, 5, 2.2, 8.4, 45)], [bar(12.2, 11.2, 21, 20, 2.7)], [box(2, 19.6, 11.6, 2.6, .8)]],
    'claim': [[question], [dot(11.9, 19, 2.1)]],
    'human-experimentation': [[box(7.4, 1.8, 9.2, 2.6, 1)], ['M9 5.4L15 5.4L15 9.6L20.8 19C21.8 20.7 20.9 22.2 19 22.2L5 22.2C3.1 22.2 2.2 20.7 3.2 19L9 9.6Z', poly(11.2, 7.4, 12.8, 7.4, 12.8, 10.2, 15.2, 14.2, 8.8, 14.2, 11.2, 10.2)]],
    'conquest-occupation': [[box(3.4, 2.2, 2.5, 20, .8)], ['M7 3.6C10.2 1.9 12.6 5.6 21.4 3.4L18.6 8.9L21.4 14.3C12.8 16.5 10.2 12.8 7 14.5Z']],
    'protest-resistance': [[poly(9.4, 7.4, 20, 2.4, 20, 18, 9.4, 13)], [box(2, 7.4, 6.2, 5.6, 1.4)], [poly(3.8, 14.2, 7.6, 14.2, 9.3, 21.4, 5.5, 21.4)], [box(21.2, 8, 1.8, 4.6, .8)]],
    'rights-law': [[poly(12, 1.8, 22, 7.2, 22, 9, 2, 9, 2, 7.2)], [box(4, 10.4, 3, 7.4)], [box(10.5, 10.4, 3, 7.4)], [box(17, 10.4, 3, 7.4)], [box(2, 19.2, 20, 2.8, .6)]],
    'welfare-opportunity': [[poly(12, 2, 22.6, 11.2, 19.6, 11.2, 19.6, 21.8, 4.4, 21.8, 4.4, 11.2, 1.4, 11.2), 'M12 18.8C9.6 17 7.9 15.5 7.9 13.6C7.9 11.5 10.6 10.9 12 12.8C13.4 10.9 16.1 11.5 16.1 13.6C16.1 15.5 14.4 17 12 18.8Z']],
    'humanitarian-aid': [[poly(8.4, 2.4, 15.6, 2.4, 15.6, 8.4, 21.6, 8.4, 21.6, 15.6, 15.6, 15.6, 15.6, 21.6, 8.4, 21.6, 8.4, 15.6, 2.4, 15.6, 2.4, 8.4, 8.4, 8.4)]],
    'environment-health': [['M20.8 2.6C21.8 12.4 18 19 10.6 19C9 19 7.6 18.6 6.5 17.9L4.2 21.8L2 20.5L4.7 16C3 13 3.6 9 6.6 6.6C10.2 3.6 15.6 5.2 20.8 2.6Z', poly(7.3, 14.9, 16.6, 7.2, 8.6, 16)]],
    'redress-apology': [['M12 21.6C6 17.2 1.8 13.6 1.8 8.9C1.8 5.6 4.2 3.2 7.2 3.2C9.2 3.2 11 4.2 12 6C13 4.2 14.8 3.2 16.8 3.2C19.8 3.2 22.2 5.6 22.2 8.9C22.2 13.6 18 17.2 12 21.6Z']],
    'justice-accountability': [[box(10.9, 2, 2.2, 18.4, .6)], [box(6.4, 20, 11.2, 2.2, .8)], [box(3.4, 4.6, 17.2, 2.1, .8)], [poly(5, 6.8, 9.6, 14.2, .4, 14.2), poly(5, 9.6, 7, 13, 3, 13)], ['M.4 14.2L9.6 14.2C9 16.4 7.2 17.4 5 17.4C2.8 17.4 1 16.4 .4 14.2Z'], [poly(19, 6.8, 23.6, 14.2, 14.4, 14.2), poly(19, 9.6, 21, 13, 17, 13)], ['M14.4 14.2L23.6 14.2C23 16.4 21.2 17.4 19 17.4C16.8 17.4 15 16.4 14.4 14.2Z']],
    'science-security': [0, 60, 120].map(function (a) { return [oval(12, 12, 10.8, 4.4, a), oval(12, 12, 9.2, 2.8, a)]; }).concat([[dot(12, 12, 2.3)]])
  };
  function has(type) { return Object.prototype.hasOwnProperty.call(ICONS, type); }
  // Anything unproven or disproven always shows the question mark, whatever it is about.
  function kindOf(e) { var t = (e.type || {}).primary; return ['unproven', 'disproven'].indexOf(e.evidence_strength) !== -1 ? 'claim' : has(t) ? t : 'claim'; }
  function parts(type) { return ICONS[has(type) ? type : 'claim']; }
  function paths(type) { return parts(type).map(function (p) { return '<path fill-rule="evenodd" d="' + p.join('') + '"/>'; }).join(''); }
  root.OATypeIcons = { keys: Object.keys(ICONS), has: has, kindOf: kindOf, parts: parts, paths: paths, svg: function (type) { return '<svg class="oa-type-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' + paths(type) + '</svg>'; } };
})(typeof window !== 'undefined' ? window : globalThis);
