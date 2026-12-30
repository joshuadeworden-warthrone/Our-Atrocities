/* What kind of place each record is about, so the Atlas does not force every subject into the same dot.
   The kinds and area codes are kept in data/map-places.json and explained in docs/map-places.md. */
(function () {
  'use strict';
  var T = function (s) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s; };
  var KINDS = {
    site: ['One place', 'It happened at a place the sources name.'],
    area: ['A city, region or country', 'It happened across an area. The marker is one point inside it.'],
    policy: ['A law, policy or system', 'It applied across a wide area. The marker stands for all of it, not for one spot.'],
    several: ['Several places or countries', 'It happened in more than one place or country. The marker shows one of them.'],
    uncertain: ['Approximate or uncertain', 'The sources do not fix the exact spot. The marker is near it, and we do not say how near.'],
    none: ['No single place', 'The subject has no place of its own. The marker stands at a place linked to it.']
  };
  // A record that is not in the list yet is placed by its recorded precision.
  var BY_PRECISION = { exact: 'site', city: 'area', region: 'area', regional: 'area', representative: 'area', approximate: 'uncertain' };
  var records = {};
  function entry(e) { return records[e.id] || (e.parent && records[e.parent] ? { kind: 'site' } : { kind: BY_PRECISION[(e.location || {}).precision] || 'uncertain' }); }
  function kind(e) { return entry(e).kind; }
  // A law or a worldwide subject could be marked anywhere, so its marker's spot says little.
  function wide(e) { return ['policy', 'several', 'none'].indexOf(kind(e)) !== -1; }
  function uncertain(e) { return kind(e) === 'uncertain' || (e.location || {}).precision === 'approximate'; }
  // How sure the marker's spot is. The marker's line says it, whatever its shape.
  var SPOTS = {
    exact: ['Exact spot', 'The sources name this spot.'],
    region: ['Town or region', 'The sources name the town or region, not the spot inside it.'],
    representative: ['Stands for a wider place', 'The marker stands for a whole country, system or movement.'],
    approximate: ['Approximate', 'The marker is near the place. We do not say how near.']
  };
  var BY_SPOT = { exact: 'exact', city: 'region', region: 'region', regional: 'region', representative: 'representative' };
  function spot(e) { return kind(e) === 'none' ? 'representative' : uncertain(e) ? 'approximate' : BY_SPOT[(e.location || {}).precision] || 'approximate'; }
  window.OAPlaces = {
    SPOTS: SPOTS, spot: spot,
    KINDS: KINDS, load: function (data) { records = data && data.records || {}; }, kind: kind, wide: wide, uncertain: uncertain,
    label: function (e) { return T(KINDS[kind(e)][0]); }, text: function (e) { return T(KINDS[kind(e)][1]); },
    areas: function (e) { return entry(e).areas || []; }
  };
})();
