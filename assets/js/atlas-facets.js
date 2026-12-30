/* The counting behind the Atlas's research filters. It knows nothing about pages or maps, so it runs in Node too
   (scripts/test_atlas_facets.mjs). Every option of a filter becomes a row of bits, one bit for each record, and is only
   made when something asks for it. Combining and counting 500 records is then a few hundred machine steps, far below
   one frame, which is why there is no worker (docs/atlas-research.md has the measurements).

   var ix = OAFacets.index(records, [{k: 'region', of: function (record) { return ['Europe']; }}, …], function (record) { return [from, to]; });
   var r = ix.run({ values: {region: ['Europe']}, every: {}, from: 1900, to: 1999, within: null });
   r.records, r.n, r.has(record), r.counts('region')

   Between filters the answer is always "and". Inside one filter it is "or", or "and" where every[k] is true. */
(function () {
  'use strict';
  var root = typeof window === 'undefined' ? globalThis : window;
  function ones(x) { x -= x >>> 1 & 0x55555555; x = (x & 0x33333333) + (x >>> 2 & 0x33333333); return Math.imul(x + (x >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; }
  function size(a) { var n = 0; for (var i = 0; i < a.length; i++) n += ones(a[i]); return n; }
  function sizeOfBoth(a, b) { var n = 0; for (var i = 0; i < a.length; i++) n += ones(a[i] & b[i]); return n; }
  function and(a, b) { if (!a) return b; if (!b) return a; var o = new Uint32Array(a.length); for (var i = 0; i < a.length; i++) o[i] = a[i] & b[i]; return o; }

  function index(records, facets, years) {
    var N = records.length, W = (N + 31) >>> 5, at = new Map(), cols = {}, defs = {}, full = new Uint32Array(W), span = null;
    records.forEach(function (e, i) { at.set(e, i); full[i >>> 5] |= 1 << (i & 31); });
    facets.forEach(function (f) { defs[f.k] = f; });
    function bitsOf(test) { var b = new Uint32Array(W); for (var i = 0; i < N; i++) if (test(records[i])) b[i >>> 5] |= 1 << (i & 31); return b; }
    function column(k) {
      if (cols[k]) return cols[k];
      var m = cols[k] = new Map(), of = defs[k].of;
      records.forEach(function (e, i) { (of(e) || []).forEach(function (v) { if (v === '' || v == null) return; var b = m.get(v); if (!b) m.set(v, b = new Uint32Array(W)); b[i >>> 5] |= 1 << (i & 31); }); });
      return m;
    }
    // A record without a year is never dropped by a period, because nobody could tell the reader why.
    function period(from, to) {
      if (from == null && to == null) return null;
      span = span || records.map(years);
      var b = new Uint32Array(W);
      for (var i = 0; i < N; i++) { var s = span[i]; if (!(from != null && s[1] != null && s[1] < from) && !(to != null && s[0] != null && s[0] > to)) b[i >>> 5] |= 1 << (i & 31); }
      return b;
    }
    function chosen(k, values, every) {
      if (!values || !values.length) return null;
      var m = column(k), o = every ? full.slice() : new Uint32Array(W);
      values.forEach(function (v) { var b = m.get(v); for (var i = 0; i < W; i++) o[i] = every ? o[i] & (b ? b[i] : 0) : o[i] | (b ? b[i] : 0); });
      return o;
    }
    function run(q) {
      var parts = {}, every = q.every || {}, all = q.within || full;
      Object.keys(q.values || {}).forEach(function (k) { if (defs[k]) { var b = chosen(k, q.values[k], every[k]); if (b) parts[k] = b; } });
      var when = period(q.from, q.to); if (when) parts['when'] = when;
      Object.keys(parts).forEach(function (k) { all = and(all, parts[k]); });
      // Everything but one filter: what its options are counted against, so a choice never hides its own alternatives.
      function without(k) { var o = q.within || full; Object.keys(parts).forEach(function (p) { if (p !== k) o = and(o, parts[p]); }); return o; }
      return {
        bits: all, n: size(all),
        records: records.filter(function (e, i) { return all[i >>> 5] >>> (i & 31) & 1; }),
        has: function (e) { var i = at.get(e); return i != null && !!(all[i >>> 5] >>> (i & 31) & 1); },
        // How many records each option would leave: under "or" beside the other filters, under "and" beside everything chosen.
        counts: function (k) { var base = every[k] ? all : without(k), o = new Map(); column(k).forEach(function (b, v) { var n = sizeOfBoth(b, base); if (n) o.set(v, n); }); return o; },
        period: function (from, to) { var b = period(from, to); return b ? sizeOfBoth(b, without('when')) : size(without('when')); }
      };
    }
    return { size: N, run: run, bitsOf: bitsOf, stale: function (keys) { (keys || Object.keys(cols)).forEach(function (k) { delete cols[k]; }); } };
  }
  root.OAFacets = { index: index };
})();
