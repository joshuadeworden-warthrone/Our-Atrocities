/* Our Atrocities: globe, filters, story panel, sections and lessons. No build step. */
(function () {
  'use strict';

  // The words of a story, its labels and its share card live in story.js, which the Evidence Vault's record pages use too.
  var Story = window.OAStory;
  var TYPES = Story.TYPES, NOW_STATUS = Story.NOW_STATUS, THEORY_LEVELS = Story.THEORY_LEVELS, EVIDENCE = Story.EVIDENCE, TIER_NAMES = Story.TIER_NAMES, US_ROLE = Story.US_ROLE, typeInfo = Story.typeInfo, evidenceLabel = Story.evidenceLabel;
  var esc = Story.esc, isTheory = Story.isTheory, isGood = Story.isGood, personEvents = Story.personEvents, sourceNames = Story.sourceNames;
  var GOOD_TYPES = ['rights-law', 'welfare-opportunity', 'humanitarian-aid', 'environment-health', 'redress-apology', 'justice-accountability', 'science-security'];
  var SECTIONS = {
    all: { eyebrow: 'Whole archive', title: 'Every record', sub: 'History, claims, acts of humanity and current events together. Each card says which it is.' },
    covert: { eyebrow: 'Secrets Exposed', title: 'Documented investigations', sub: 'Secret programs, interventions and cover-ups supported by records.' },
    claims: { eyebrow: 'Claims Observatory', title: 'Claims checked against the record', sub: 'Unproven and disproven claims are not established historical events.' },
    good: { eyebrow: 'Acts of Humanity', title: 'Accountability & human progress', sub: 'Justice, reforms, rights and advances, with their limits shown too.' },
    now: { eyebrow: 'Now', title: 'Current Events and Cases in Court', sub: 'Ongoing events, with dated updates and where the courts stand.' }
  };
  var FACTS_CFG = { eyebrow: 'Facts & Atrocities', title: 'Documented Atrocities', sub: 'Built from primary records, investigations and scholarship. Each card is a marker on the globe.' };
  var COVERT_TYPES = ['covert-program', 'human-experimentation', 'covert-intervention', 'concealment', 'criminal-case'];
  var Classes = window.OAClasses;

  var $ = function (id) { return document.getElementById(id); };
  var events = [];
  var shown = [];
  var globe = null;
  var acknowledged = {};
  var state;   // set once the filters are described, below
  var partyColor = {};
  var PARTY_PALETTE = ['#e0a458', '#4f9dde', '#d7263d', '#7bc47f', '#c45bd6', '#f2e94e', '#f46036', '#5fd3c6', '#9b6b43', '#8a8fa3'];
  var zoomScale = 1, zoomTimer = null, atlasLabels = [], labelsVisible = true, bordersVisible=true, lastClusterSignature = '', markerList = [], atlasLabelRecords = [], use3DIcons = false;
  var learning = {}, media = {}, people = [];
  var finishEarth = function () {}, provinces = {};
  var placeFeatures = null, places = { aliases: {}, states: {}, countries: {} }, countryHistory = {}, stateHistory = {};
  var story = Story.create({
    get events() { return events; }, get people() { return people; }, get media() { return media; }, get learning() { return learning; },
    color: function (e) { return markerColor(e); }, glyph: function (e) { return glyph(e); }, answered: function () { if (tour.active) renderDots(); }
  });
  var study = story.study, usRole = story.usRole, sourceRef = story.sourceRef, cited = story.cited, figureHtml = story.figureHtml, personCard = story.personCard, peopleFor = story.peopleFor, quizHtml = story.quizHtml, bindLearning = story.bindLearning, saveStudy = story.saveStudy, storyHead = story.storyHead, storyHtml = story.storyHtml, teaser = story.teaser, siteBase = story.siteBase, reportUrl = story.reportUrl, share = story.share, eventCardData = story.eventCardData;
  var yearMin = 1500, yearMax = new Date().getFullYear();
  // "?view=text" shows the story as a plain reading page without the globe (the old
  // "Permanent page" link opened the same globe view, so it looked like a refresh).
  var TEXT_VIEW = /[?&]view=text\b/.test(location.search);
  // An event's reading page is its own page in the Evidence Vault now; only personal stories still use this view.
  if (TEXT_VIEW && !window.OA_START && /[#&]event=([\w-]+)/.test(location.hash)) { location.replace('events/' + location.hash.match(/[#&]event=([\w-]+)/)[1] + '.html' + (/[#&]claim=/.test(location.hash) ? location.hash : '')); return; }
  if (TEXT_VIEW) document.documentElement.classList.add('text-view');
  // A browser refresh always starts fresh: no story open, camera over the U.S. On a personal
  // story's page (people/<id>.html) the address returns to the Atlas, so the reload doesn't reopen that story.
  var NAV = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  if (NAV.type === 'reload' && !TEXT_VIEW) {
    if (window.OA_START) { window.OA_START = null; try { history.replaceState(null, '', new URL('atlas.html', document.baseURI)); } catch (e) {} }
    else if (/(^|[#&])(event|person)=/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  }
  // The Atlas opens as a clean Earth (state.quiet): no markers until the reader chooses a subject, a place or a period, searches,
  // or asks for every record. A link made before that names filters but no first year, and then still means 1992, as it did.
  var DEFAULT_FROM = 1992;

  // Pictures the share cards leave out because they show the dead, an execution or someone about to die are left out of
  // the lists too: a reader meets them inside the record, after its content note. Asked for when a list first opens.
  var photoHidden = {}, photoList = null;
  function rowPhotos() {
    if (!photoList) photoList = fetch('data/card-photos.json').then(function (r) { return r.json(); }).then(function (d) {
      Object.keys(d.skip || {}).forEach(function (id) { if (/remains|burial|execution|torture|injury|killed/.test(d.skip[id])) photoHidden[id] = 1; });
    }).catch(function () { events.forEach(function (e) { photoHidden[e.id] = 1; }); });
    return photoList;
  }

  function defaultState() {
    var s = { ask: '', q: '', from: null, to: null, killed: 0, quiet: true, focus: [], event: '', color: 'type', covert: false, section: '', join: {},
      borders: window.OABorders ? window.OABorders.wanted() : null, recon: window.OARecon ? window.OARecon.spec() : '' };
    FACETS.forEach(function (f) { if (f.k !== 'section') s[f.k] = []; });
    return s;
  }

  // Region from the event's country (first listed); a few cross-border entries fall back to coordinates.
  var REGIONS = {
    'North America': ['United States', 'Canada', 'Mexico'],
    'Central America & Caribbean': ['Cuba', 'Dominican Republic', 'El Salvador', 'Guatemala', 'Haiti', 'Nicaragua', 'Panama', 'Honduras', 'Puerto Rico', 'Grenada', 'Jamaica', 'Barbados'],
    'South America': ['Argentina', 'Chile', 'Venezuela', 'Brazil', 'Colombia', 'Peru', 'Bolivia', 'Paraguay', 'Uruguay', 'Ecuador'],
    'Europe': ['Austria', 'Belgium', 'Bosnia and Herzegovina', 'Czechia', 'East Germany', 'France', 'Germany', 'Kosovo', 'Netherlands', 'Poland', 'Russia', 'Soviet Union', 'Ukraine', 'United Kingdom', 'Serbia', 'Spain', 'Italy', 'Ireland', 'Switzerland', 'Greece', 'Cyprus', 'Iceland', 'Sweden', 'Denmark', 'Finland', 'Luxembourg'],
    'Middle East & North Africa': ['Iran', 'Iraq', 'Israel', 'Kuwait', 'Lebanon', 'Libya', 'Palestine', 'Saudi Arabia', 'Syria', 'Turkey', 'Yemen', 'Egypt', 'Algeria', 'Jordan', 'Tunisia', 'Bahrain', 'Türkiye'],
    'Sub-Saharan Africa': ['Benin', 'Democratic Republic of the Congo', 'Ethiopia', 'Mali', 'Namibia', 'Nigeria', 'Rwanda', 'Somalia', 'Sudan', 'Tanzania', 'Uganda', 'South Africa', 'Burundi', 'Kenya', 'Angola', 'Eritrea', 'Ghana', 'Senegal', 'Liberia', 'Mauritius'],
    'Central & South Asia': ['Afghanistan', 'Bangladesh', 'India', 'Kazakhstan', 'Pakistan', 'Sri Lanka', 'Turkmenistan', 'Uzbekistan', 'Nepal', 'Central Asia'],
    'East & Southeast Asia': ['Cambodia', 'China', 'Indonesia', 'Japan', 'Laos', 'Myanmar', 'North Korea', 'Philippines', 'South Korea', 'Thailand', 'Timor-Leste', 'Vietnam', 'Taiwan', 'Mongolia'],
    'Oceania & Pacific': ['Marshall Islands', 'Australia', 'New Zealand', 'Guam', 'Samoa', 'Papua New Guinea']
  };
  var regionOfCountry = {};
  Object.keys(REGIONS).forEach(function (r) { REGIONS[r].forEach(function (c) { regionOfCountry[c] = r; }); });
  function regionOf(e) {
    var c = countries(e)[0];
    if (c && regionOfCountry[c]) return regionOfCountry[c];
    var la = e.location.lat, ln = e.location.lng;
    if (ln < -30) return la < 12 ? 'South America' : 'North America';
    if (ln > 110 && la < -10) return 'Oceania & Pacific';
    if (la > 36 && ln < 45) return 'Europe';
    if (ln > 60) return la > 0 ? 'East & Southeast Asia' : 'Oceania & Pacific';
    return la < 12 && ln < 52 ? 'Sub-Saharan Africa' : 'Middle East & North Africa';
  }

  // A record in several countries belongs to each of their regions.
  function regionsOf(e) {
    var out = []; countries(e).forEach(function (c) { var r = regionOfCountry[c]; if (r && out.indexOf(r) === -1) out.push(r); });
    return out.length ? out : [regionOf(e)];
  }

  /* ---------- Light records first, each full text when it is asked for ----------
     The map, the lists, the filters and the first page of a lesson need only data/events-list.json (scripts/build_events_list.py),
     a fifth of the whole archive. The full text of a record comes from its own small file, data/records/<id>.json, and is
     put on the same object. Whatever shows whole records goes through withRecords(). */
  var brief = {}, fetched = {}, allRecords = [], patches = null, awaited = '';   // brief: the records whose full text is not here yet
  function fillRecord(id) {
    return fetched[id] || (fetched[id] = getMain('data/records/' + encodeURIComponent(id) + '.json').then(function (full) {
      var e = allRecords.find(function (x) { return x.id === id; });
      Object.assign(e, full); Story.patch([e], patches); delete brief[id];
    }).catch(function (err) { delete fetched[id]; throw err; }));
  }
  // key says what is being waited for, so a reader who has moved on is not pulled back.
  function withRecords(key, ids, go, fail) {
    ids = ids.filter(function (id) { return brief[id]; });
    if (!ids.length) { go(); return true; }
    awaited = key;
    Promise.all(ids.map(fillRecord)).then(function () { if (awaited === key) { awaited = ''; go(); } }, function () { if (awaited === key) { awaited = ''; fail(); } });
    return false;
  }
  var hasChildren = {};
  // What each research filter reads from a record. The panel that shows them is atlas-research.js, the counting is atlas-facets.js.
  // More than one value can be chosen in each. `sep` parts them in the address, where a name may hold a comma. `every`: a record must have all of them.
  var research = null;   // data/atlas/research.json, asked for when the panel first opens or a link names one of the filters marked `more`
  function more(k) { return function (e) { return research && research.records[e.id] && research.records[e.id][k] || []; }; }
  function sectionsOf(e) {
    if (isGood(e)) return isNow(e) ? ['good', 'now', 'all'] : ['good', 'all'];
    var out = ['all'];
    if (isTheory(e)) out.push('claims'); else { if (!e.theory || parties(e).length) out.push('history'); if (isCovert(e)) out.push('covert'); }
    if (isNow(e)) out.push('now');
    return out;
  }
  var FACETS = [
    { k: 'section', of: sectionsOf },
    { k: 'region', sep: '|', of: function (e) { return regionsOf(e); } },
    { k: 'country', sep: '|', of: function (e) { return countries(e); } },
    { k: 'usstate', hash: 'state', sep: '|', of: function (e) { return [e._state]; } },
    { k: 'theme', of: more('theme'), more: true },
    { k: 'subject', of: function (e) { return isGood(e) || isTheory(e) ? [] : [Classes.of(e).subject]; } },
    { k: 'types', hash: 'type', of: function (e) { return [e.type.primary].concat(e.type.secondary || []); } },
    // An allegation never counts as documented misconduct.
    { k: 'conduct', of: function (e) { return Classes.conduct(e).map(function (m) { return m.kind; }); } },
    { k: 'party', sep: '|', of: function (e) { return parties(e); } },
    { k: 'usrole', hash: 'us', of: function (e) { return [usRole(e)]; } },
    { k: 'body', of: more('body'), more: true },
    { k: 'who', of: more('who'), more: true },
    { k: 'review', hash: 'status', of: function (e) { return [e.status === 'published' ? 'published' : 'review']; } },
    { k: 'evidence', of: function (e) { return [e.evidence_strength]; } },
    { k: 'checked', of: function (e) { return [((e.record || {}).inquiry || {}).independent]; } },
    { k: 'has', every: true, of: function (e) { return featuresOf(e); } },
    { k: 'out', of: function (e) { return (e.came_out || []).map(function (t) { return t.how; }); } },
    { k: 'legal', of: function (e) { return (Classes.of(e).legal || []).map(function (x) { return x.status; }); } },
    { k: 'outcome', of: more('outcome'), more: true },
    { k: 'inquiry', of: more('inquiry'), more: true }
  ];
  state = defaultState();
  function facet(k) { return FACETS.find(function (f) { return f.k === k; }); }
  function featuresOf(e) {
    var out = more('has')(e).slice();
    if ((e.sources || []).some(function (s) { return s.tier === 1; })) out.push('t1');
    if ((e.declassified || []).length) out.push('dc');
    if (peopleFor(e.id).length) out.push('ps');
    if (hasChildren[e.id]) out.push('sub');
    return out;
  }
  function joinsAll(k) { var f = facet(k); return state.join[k] ? state.join[k] === 'all' : !!(f && f.every); }

  function yearOf(s) { var m = String(s || '').match(/-?\d{3,4}/); return m ? parseInt(m[0], 10) : null; }
  function startYear(e) { return yearOf(e.date && e.date.start); }
  function endYear(e) { return yearOf(e.date && e.date.end) || startYear(e); }
  function killedHigh(e) { var k = e.scale && e.scale.killed; return k ? (k.high || k.low || 0) : 0; }
  function markerColor(e) {
    if (state.color === 'party' && !isTheory(e)) return partyColor[parties(e)[0]] || '#ffffff';
    return story.typeColor(e);
  }
  function countries(e) {
    return String((e.location && e.location.country) || '').split(/\s*;\s*/).filter(Boolean);
  }
  var NO_PARTY = /^no state party$/i;
  function parties(e) { return (e.responsible || []).map(function (r) { return r.party; }).filter(function (p) { return p && !NO_PARTY.test(p); }); }

  function getJson(u) { return fetch(u).then(function (r) { return r.json(); }); }

  /* ---------- URL state ---------- */
  function readHash() {
    knownHash = location.hash;
    var s = defaultState();
    var raw = location.hash.replace(/^#/, '');
    // Pre-rendered pages (people/<id>.html) start the app at their story.
    if (!raw && window.OA_START) raw = new URLSearchParams(window.OA_START).toString();
    var p = new URLSearchParams(raw);
    s.ask = p.get('ask') || ''; s.totals = p.get('show') === 'totals' ? 'on' : '';
    s.q = s.ask ? '' : (p.get('q') || '');
    FACETS.forEach(function (f) {
      if (f.k === 'section') return;
      var v = p.get(f.hash || f.k) || ''; s[f.k] = v.split(f.sep || ',').filter(Boolean);
      if (f.more && v) researchReady();
    });
    (p.get('join') || '').split(',').forEach(function (x) { var i = x.split('.'); if (facet(i[0]) && (i[1] === 'any' || i[1] === 'all')) s.join[i[0]] = i[1]; });
    s.usrole = s.usrole.filter(function (k) { return US_ROLE[k]; }); s.region = s.region.filter(function (r) { return REGIONS[r]; });
    s.to = p.get('to') ? parseInt(p.get('to'), 10) : null;
    s.killed = parseInt(p.get('killed') || '0', 10) || 0;
    s.section = SECTIONS[p.get('section')] ? p.get('section') : '';
    // A view shared before the clean opening carries its place (at, group, view) but no years: it still means the records since 1992.
    // One shared from a clean Earth says from=none.
    s.quiet = p.get('from') === 'none' || !(s.ask || s.q || p.get('from') || p.get('at') || p.get('group') || p.get('view') || s.to != null || s.killed || s.section || FACETS.some(function (f) { return f.k !== 'section' && s[f.k].length; }));
    s.from = s.quiet || p.get('from') === 'all' ? null : p.get('from') ? parseInt(p.get('from'), 10) : DEFAULT_FROM;
    s.event = p.get('event') || '';
    s.person = p.get('person') || '';
    s.color = p.get('color') === 'party' ? 'party' : 'type';
    s.borders = window.OABorders && p.get('borders') ? window.OABorders.parse(p.get('borders')) : null;
    s.recon = s.borders != null && p.get('recon') || '';
    s.covert = s.section === 'covert';
    sharedView = readView(p);
    return s;
  }
  /* A shared view: where the map was, which view, which group was open and how the map was set. The address bar keeps
     only the filters while reading; "Share view" adds the rest, and opening such a link puts it all back once. */
  var sharedView = null;
  function readView(p) {
    var at = (p.get('at') || '').split(',').map(Number), v = {}, o = (p.get('map') || '').split('.');
    if (at.length === 3 && at.every(isFinite) && p.get('at') && Math.abs(at[0]) <= 90 && at[2] > 0) v.at = { lat: at[0], lng: ((at[1] + 540) % 360) - 180, altitude: Math.max(.13, Math.min(4, at[2])) };
    if (['map', 'list'].indexOf(p.get('view')) !== -1) v.mode = p.get('view');   // "list" was a view of its own until the records moved into the research panel
    if (p.get('group')) v.group = p.get('group').split(',');
    if (p.get('layers')) v.layers = p.get('layers').split('.');
    if (p.get('map')) v.set = { labels: o.indexOf('nolabels') === -1, borders: o.indexOf('noborders') === -1, markers: o.indexOf('icons') !== -1,
      layers: { precision: o.indexOf('nospots') === -1, base: o.indexOf('terrain') !== -1 ? 'terrain' : 'photo', density: ['detailed', 'compact'].find(function (x) { return o.indexOf(x) !== -1; }) || 'balanced', names: ['fewer', 'more'].find(function (x) { return o.indexOf(x) !== -1; }) || 'balanced' } };
    return Object.keys(v).length ? v : null;
  }
  function viewLink() {
    var trip = window.OAExpeditions && window.OAExpeditions.link(); if (trip) return trip;
    var here = window.OAMotion && window.OAMotion.here(); if (here) return location.href.split('#')[0] + '#travel=' + here;
    var A = window.OAAtlas, p = new URLSearchParams(location.hash.replace(/^#/, '')), mode = A ? A.mode() : 'globe', at = null, set = [];
    if (mode === 'map') { var f = A.flatView(); at = [f.lat, f.lng, 2.3 / f.scale]; }
    else if (globe) { var g = globe.pointOfView(); at = [g.lat, g.lng, g.altitude]; }
    if (at) p.set('at', at.map(function (n) { return +n.toFixed(2); }).join(','));
    if (mode !== 'globe') p.set('view', mode);
    if (state.quiet) p.set('from', 'none');
    var group = A && A.openGroup(); if (group && group.length <= 25) p.set('group', group.map(function (e) { return e.id; }).join(','));
    if (A) {
      var o = A.layerOptions(), on = function (k) { return document.querySelector('[data-map-action=' + k + ']').getAttribute('aria-pressed') === 'true'; };
      if (!on('labels')) set.push('nolabels'); if (!on('borders')) set.push('noborders'); if (use3DIcons) set.push('icons');
      if (!o.precision) set.push('nospots'); if (o.base === 'terrain') set.push('terrain'); if (o.density !== 'balanced') set.push(o.density); if (o.names !== 'balanced') set.push(o.names);
    }
    if (set.length) p.set('map', set.join('.'));
    var layers = window.OALayers && window.OALayers.share(); if (layers) p.set('layers', layers);
    return location.href.split('#')[0] + '#' + p.toString().replace(/%2C/g, ',');
  }
  function applyView(v) {
    var A = window.OAAtlas; if (!v || !A || TEXT_VIEW) return;
    if (v.set) {
      ['labels', 'borders'].forEach(function (k) { document.querySelector('[data-map-action=' + k + ']').setAttribute('aria-pressed', String(v.set[k])); });
      labelsVisible = v.set.labels; bordersVisible = v.set.borders;
      if (window.OAIcons) { use3DIcons = v.set.markers; document.querySelector('[data-map-action=markers]').setAttribute('aria-pressed', String(use3DIcons)); }
      A.setLayers(v.set.layers);
      if (globe) globe.polygonStrokeColor(globe.polygonStrokeColor());
    }
    A.showMode(v.mode === 'map' ? 'map' : 'globe'); if (v.mode === 'list') openResearch('records');
    if (v.layers) layersReady().then(function (l) { l.set(v.layers); }).catch(function () {});
    if (v.group) { var members = v.group.map(function (id) { return events.find(function (e) { return e.id === id; }); }).filter(Boolean); if (members.length) { if (state.quiet) { state.focus = v.group; update(); } A.openCluster(members, null); } }
    if (v.at) {
      flight++;
      if (v.mode === 'map') A.setFlat(v.at.lat, v.at.lng, 2.3 / v.at.altitude);
      if (globe) { globe.controls().autoRotate = false; globe.pointOfView(v.at, 0); }
    }
  }
  function copyView(btn) { copyLink(btn, viewLink()); }
  function copyLink(btn, url) {
    var was = btn.textContent, t = window.OAPrefs && window.OAPrefs.t || String;
    var done = function () { btn.textContent = t('Link copied'); setTimeout(function () { btn.textContent = was; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt(t('Copy this link'), url); });
    else prompt(t('Copy this link'), url);
  }
  // The address as last read or written here. If it differs, a link was just followed and "hashchange" is on its
  // way: writing now would erase that link, so the story it names would never open.
  var knownHash = null;
  // opening: a story is about to show, so Back should close it. A closed story leaves its entry behind, and the next one reuses it.
  function writeHash(opening) {
    if (knownHash !== null && location.hash !== knownHash) return;
    var h = filterHash();
    var url = location.pathname + location.search + (h ? '#' + h : ''), was = (history.state || {}).oa;
    if (opening) history[was === 'closed' ? 'replaceState' : 'pushState']({ oa: 'story' }, '', url);
    else history.replaceState(was ? { oa: state.event || state.person ? was : 'closed' } : null, '', url);
    knownHash = location.hash;
  }
  function filterHash() {
    var p = new URLSearchParams();
    if (state.ask) p.set('ask', state.ask);
    if (state.q) p.set('q', state.q);
    if (!state.quiet) p.set('from', state.from == null ? 'all' : state.from);
    if (state.to != null) p.set('to', state.to);
    if (totals) p.set('show', 'totals');
    FACETS.forEach(function (f) { if (f.k !== 'section' && state[f.k].length) p.set(f.hash || f.k, state[f.k].join(f.sep || ',')); });
    var joins = Object.keys(state.join).filter(function (k) { return state[k].length > 1; }).map(function (k) { return k + '.' + state.join[k]; });
    if (joins.length) p.set('join', joins.join(','));
    if (state.killed) p.set('killed', state.killed);
    if (state.event) p.set('event', state.event);
    if (state.person) p.set('person', state.person);
    if (state.color === 'party') p.set('color', 'party');
    if (state.section) p.set('section', state.section);
    if (state.borders != null) p.set('borders', state.borders);
    if (state.borders != null && state.recon) p.set('recon', state.recon);
    return p.toString().replace(/%2C/g, ',').replace(/%7C/g, '|');
  }
  // The keyboard goes back to whatever opened a story once it closes. Lists and markers are redrawn, so find it by its record.
  var storyOpener = null;
  function rememberOpener() {
    var el = document.activeElement;
    if (!$('story').hidden || !el || el === document.body) return;
    storyOpener = { el: el, record: el.getAttribute('data-record') };
  }
  function returnFocus() {
    var from = storyOpener; storyOpener = null;
    if (from) setTimeout(function () { giveFocus(from); }, 0);   // after the list has been redrawn
  }
  function giveFocus(from) {
    var el = from.el, now = document.activeElement;
    if (now && now !== document.body && now !== el && now.isConnected && !now.closest('#story')) return;
    if (!el.isConnected && from.record) el = Array.prototype.find.call(document.querySelectorAll('[data-record]'), function (x) { return x.getAttribute('data-record') === from.record && x.getClientRects().length; });   // the views not on screen hold markers too
    if (el && el.isConnected && el.focus) el.focus({ preventScroll: true });
  }

  /* ---------- Filtering ---------- */
  function isCovert(e) {
    var ts = [e.type.primary].concat(e.type.secondary || []);
    return isTheory(e) || !!e.theory || !!e.corporate || ts.some(function (t) { return COVERT_TYPES.indexOf(t) !== -1; });
  }
  function isNow(e) { return !!(e.current && e.current.status); }
  function inSection(e) { return sectionsOf(e).indexOf(state.section || 'history') !== -1; }
  // A Theia search (#ask=<question>) shows exactly Theia's answer on the globe, across every tab and era.
  // Theia ranks the entries; app.js only asks it for the ids. Other filters can still narrow the set.
  var askCache = { q: '', ids: null, corrected: '' };
  function askIds() {
    if (!state.ask) return null;
    if (askCache.q === state.ask) return askCache.ids;
    askCache = { q: state.ask, ids: null, corrected: '' };
    var q = state.ask;
    if (window.Theia && window.Theia.mapIds) window.Theia.mapIds(q).then(function (ids) {
      if (askCache.q !== q) return;
      askCache.ids = {}; ids.forEach(function (id) { askCache.ids[id] = 1; });
      update();
    });
    return null;
  }
  var filterSearchCache={q:'',ids:null};
  function filterSearchIds(){
    if(!state.q)return null;
    if(filterSearchCache.q===state.q)return filterSearchCache.ids;
    var q=state.q;filterSearchCache={q:q,ids:null};
    if(window.Theia&&window.Theia.searchScoped)window.Theia.searchScoped(q,events.map(function(e){return e.id;})).then(function(ids){if(filterSearchCache.q!==q)return;filterSearchCache.ids=new Set(ids);if(state.q===q)update();}).catch(function(){});
    return null;
  }
  /* One answer for everything on the page: the globe, the flat map, the list of records, the counts and the timeline all read
     result(). It is worked out once for each change of the filters, and the parts it needs once for the archive. */
  var filterIndex = null, answer = null, answerKey = '', answerIds = null, facts = 0;
  function indexed() {
    if (!filterIndex) filterIndex = window.OAFacets.index(events, FACETS, function (e) { return [startYear(e), endYear(e)]; });
    return filterIndex;
  }
  function refreshFacts(keys) { if (filterIndex) filterIndex.stale(keys); facts++; answerKey = ''; }
  function filterKey() { return JSON.stringify([state.ask, state.q, state.from, state.to, state.killed, state.section, state.join].concat(FACETS.map(function (f) { return f.k === 'section' ? 0 : state[f.k]; }))); }
  function wordsWithin(ids) {   // the records a search found, before any filter
    if (state.ask) return ids && indexed().bitsOf(function (e) { return ids[e.id]; });
    if (!state.q && !state.killed) return null;
    var q = state.q.toLowerCase();
    return indexed().bitsOf(function (e) {
      if (state.killed && killedHigh(e) < state.killed) return false;
      if (!q) return true;
      if (ids) return ids.has(e.id);
      return [e.title, e.location && e.location.name, e.location && e.location.country, (e.responsible || []).map(function (r) { return r.party + ' ' + (r.unit || ''); }).join(' ')].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }
  function result() {
    var ids = state.ask ? askIds() : state.q ? filterSearchIds() : null, key = filterKey();
    if (answer && key === answerKey && ids === answerIds) return answer;
    answerKey = key; answerIds = ids;
    var values = {}, every = {};
    // While Theia is still looking, everything stays on the map; her answer reaches across every collection.
    if (!state.ask) values.section = [state.section || 'history'];
    if (!state.ask || ids) FACETS.forEach(function (f) { if (f.k !== 'section' && state[f.k].length) { values[f.k] = state[f.k]; every[f.k] = joinsAll(f.k); } });
    return answer = indexed().run({ values: values, every: every, from: state.from, to: state.to, within: wordsWithin(ids) });
  }
  function matches(e) { return result().has(e); }
  function activeFilterCount() {
    var n = (state.ask || state.q ? 1 : 0) + (state.from != null || state.to != null ? 1 : 0) + (state.killed ? 1 : 0);
    FACETS.forEach(function (f) { if (f.k !== 'section') n += state[f.k].length; });
    return n;
  }
  // The last changes of the filters, newest last, so that one press takes one back. Dragging the timeline is one change.
  var FILTER_PARTS = ['ask', 'q', 'from', 'to', 'killed', 'section', 'covert', 'join', 'quiet', 'focus'].concat(FACETS.filter(function (f) { return f.k !== 'section'; }).map(function (f) { return f.k; }));
  var undoList = [], lastFilters = null, lastFilterKey = '', undoing = false;
  function rememberFilters() {
    var key = filterKey() + state.quiet, now = {}; FILTER_PARTS.forEach(function (k) { now[k] = state[k]; }); now = JSON.parse(JSON.stringify(now));
    if (lastFilters && key !== lastFilterKey && !undoing) {
      var dragged = JSON.stringify(Object.assign({}, lastFilters, { from: 0, to: 0, quiet: 0 })) === JSON.stringify(Object.assign({}, now, { from: 0, to: 0, quiet: 0 })), top = undoList[undoList.length - 1], t = Date.now();
      if (!(dragged && top && top.dragged && t - top.t < 1500)) { undoList.push({ was: lastFilters, dragged: dragged, t: t }); if (undoList.length > 40) undoList.shift(); } else top.t = t;
    }
    lastFilters = now; lastFilterKey = key; undoing = false;
  }
  function undoFilters() {
    var last = undoList.pop(); if (!last) return;
    Object.assign(state, JSON.parse(JSON.stringify(last.was))); undoing = true;
    syncControls(); renderLegend(); refreshColors(); update();
  }

  /* ---------- Ways in, and the research panel ---------- */
  var es = function () { return !!(window.OAPrefs && window.OAPrefs.lang() === 'es'); };
  function L(en, sp) { return es() ? sp : en; }
  function syncControls() {
    $('f-color').value = state.color;
    document.body.classList.toggle('covert-mode', state.covert);
    document.body.classList.toggle('good-mode', state.section === 'good');
    document.body.classList.toggle('now-mode', state.section === 'now');
    Array.prototype.forEach.call(document.querySelectorAll('.section-btn'), function (b) {
      b.setAttribute('aria-pressed', !state.quiet && b.getAttribute('data-section') === state.section ? 'true' : 'false');
    });
    syncTimeline();
  }
  // A choice from the ways in starts from the whole of history, not from a year the reader never set.
  function startFrom(change) {
    var keep = { color: state.color, borders: state.borders, recon: state.recon };
    if (tour.active) endTour();
    if (window.OAAtlas) window.OAAtlas.closeCluster(false);
    if (!$('story').hidden) closeStory();
    state = Object.assign(defaultState(), keep, { quiet: false, totals: 'on' }, change); state.covert = state.section === 'covert';
    var tq = $('theia-q'); if (tq) tq.value = '';
    syncControls(); renderLegend(); refreshColors(); update();
  }
  function showEverything() { picked = true; startFrom({}); }
  function showAll() { state.totals = 'off'; picked = true; discover(''); openTimeline(false); update(); }   // every marker, however many
  // One facet, chosen from the research panel. Everything else stays as it is.
  function choose(k, values, join) {
    if (k === 'section') { state.section = values[0] === 'history' ? '' : values[0] || ''; state.covert = state.section === 'covert'; }
    else { state[k] = values; if (join) state.join[k] = join; if (values.length < 2 && !join) delete state.join[k]; }
    if (facet(k).more) researchReady();
    if (state.quiet) state.totals = 'on';   // someone who came by a link to single records keeps seeing them
    state.quiet = !state.section && !activeFilterCount();
    syncControls(); renderLegend(); refreshColors(); update();
  }
  // Clear all, or only the filters named. With nothing left to filter by, the Earth is clean again.
  function clearFacets(keys, period) {
    (keys || FACETS.map(function (f) { return f.k; })).forEach(function (k) { if (k === 'section') { state.section = ''; state.covert = false; } else { state[k] = []; delete state.join[k]; } });
    if (!keys || period) { state.from = state.to = null; }
    if (!keys) { state.ask = state.q = ''; state.killed = 0; state.focus = []; var tq = $('theia-q'); if (tq) tq.value = ''; }
    if (state.quiet) state.totals = 'on';   // someone who came by a link to single records keeps seeing them
    state.quiet = !state.section && !activeFilterCount();
    syncControls(); renderLegend(); refreshColors(); update();
  }
  var researchIn = null, researchData = null;
  // The facts behind themes, people, institutions, documents and outcomes. The map never waits for them.
  function researchReady() {
    return researchData = researchData || getJson('data/atlas/research.json').then(function (d) {
      research = d; refreshFacts(FACETS.filter(function (f) { return f.more || f.k === 'has'; }).map(function (f) { return f.k; }));
      if (events.length) update(); return d;
    }).catch(function (e) { researchData = null; throw e; });
  }
  function researchPart() {
    if (!researchIn) { researchIn = addPart('atlas-research').then(function () { window.OAAtlasResearch.start(researchHost); return window.OAAtlasResearch; }); researchIn.catch(function () { researchIn = null; }); }
    return researchIn;
  }
  function openResearch(tab) {
    if (state.borders == null && window.innerWidth <= 900) openTimeline(false);
    closeFilters(true);
    researchPart().then(function (R) { R.open(tab); }, function () {
      $('research-body').innerHTML = '<p class="notes">' + esc(L('The filters could not be loaded. Close this panel and open it again, or use the', 'No se pudieron cargar los filtros. Cierra este panel y ábrelo de nuevo, o usa la')) + ' <a href="index.html">' + esc(L('Evidence Vault', 'Bóveda de evidencias')) + '</a>.</p>';
    });
  }
  var researchHost = {
    get state() { return state; }, get events() { return events; }, get names() { return research; }, get parties() { return research && research.parties || {}; },
    facets: function () { return FACETS; }, facet: facet, joinsAll: joinsAll, ready: researchReady, result: result, active: activeFilterCount, sections: SECTIONS, facts: FACTS_CFG,
    whole: function () { return indexed().run({ values: { section: ['all'] } }); },
    choose: choose, clear: clearFacets, undo: undoFilters, canUndo: function () { return undoList.length; }, everything: showEverything,
    period: function (from, to) { setRange(from, to); }, years: function () { return [yearMin, yearMax]; }, eras: function () { return ERAS; }, year: fmtYear,
    shown: function () { return shown; }, open: function (id) { openStory(id); }, close: function () { closeFilters(); $('toggle-filters').focus(); },
    link: function () { return location.href.split('#')[0].replace(/[^/]*$/, 'atlas.html') + hashOf(); }, hash: hashOf, copy: function (b) { copyView(b); },
    regions: function () { return Object.keys(REGIONS); }, places: placeList, place: choosePlace, begin: startFrom, panel: function () { closeFilters(true); }, room: function () { rest(); centerGlobe(); }, frame: function () { picked = true; frameEvents(shown, shown[0]); }, discover: discover, way: function () { return way; },
    glimpse: glimpse, all: showAll, get totals() { return totals; }, list: function () { discover(''); openResearch('records'); }, within: regionOfCountry,
    lessons: function () { return photosIn.catch(function () {}).then(lessonCards); }, lesson: function (key, again) { discover(''); if (again) resetLesson(key); startTour(key, !again); },
    // The page opens at the press, or the browser would stop it as a pop-up. The full texts then arrive in it.
    worksheet: function (key) {
      var w = window.open('', '_blank'); if (!w) return false; w.document.write('<p style="font:16px sans-serif;margin:40px">' + esc(L('Preparing the worksheet…', 'Preparando la hoja…')) + '</p>');
      Promise.all((tours[key].steps || []).map(function (s) { return s.event && brief[s.event] ? fillRecord(s.event).catch(function () {}) : null; })).then(function () { openWorksheet(key, w); });
      return true;
    },
    part: addPart,
    lessonLink: function (key, b) { copyText(siteBase() + 'atlas.html#lesson=' + key, b, L('Link copied', 'Enlace copiado')); },
    journeyTab: function () { var t = journeyTab; journeyTab = ''; return t; },
    expeditions: function () { return Promise.all([getJson('data/atlas/expeditions.json'), getJson('data/atlas/film-places.json').catch(function () { return { films: [] }; }), window.OAMotion && window.OAMotion.ready ? window.OAMotion.ready().catch(function () {}) : null]).then(function (d) { return d[0].expeditions.concat(d[1].films); }); }, expedition: function (id, stop) { openExpedition(id, stop); },
    closeUps: function () { return window.OAMotion && window.OAMotion.places ? window.OAMotion.places() : []; },
    land: function () { return placeFeatures ? placeFeatures.countries : []; }, preview: previewStops, borders: function (y) { if (window.OABorders) window.OABorders.set(y); }
  };
  function hashOf() { var p = new URLSearchParams(filterHash()); ['event', 'person'].forEach(function (k) { p.delete(k); }); return '#' + p.toString().replace(/%2C/g, ',').replace(/%7C/g, '|'); }

  // Subject, Place, Period and Journeys. One is open at a time, and each shows only its own choices.
  var way = '';
  function discover(mode) {
    var up = shelfUp();
    if (mode === 'period') { mode = ''; openTimeline(!document.body.classList.contains('timeline-open')); if (document.body.classList.contains('timeline-open')) $('t-from').focus({ preventScroll: true }); }
    else if (mode) { if (mode === way && mode !== 'narrow') mode = ''; openTimeline(false); }
    if (way === 'journeys' && mode !== way) glimpse('');   // a journey that was only looked at leaves the Earth as it was
    way = mode; $('discover').hidden = !mode; document.body.classList.toggle('discover-open', !!mode);
    Array.prototype.forEach.call(document.querySelectorAll('[data-discover]'), function (b) { var k = b.getAttribute('data-discover'); if (k !== 'period') b.setAttribute('aria-expanded', String(k === mode)); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-way]'), function (d) { d.hidden = d.getAttribute('data-way') !== mode; });
    if (mode) {
      $('discover').scrollTop = 0; closeFilters(); if (!$('story').hidden) closeStory();
      showTopics(false); if (window.OAAtlas) window.OAAtlas.closeCluster(false);
      researchPart().then(function (R) { if (way === mode) { R.discover(mode); shelfMoved(); requestAnimationFrame(function () { if (way === mode) shelfMoved(); }); } }).catch(function () {});   // once more in the next frame: a panel that empties and fills within one frame was measured empty, and its size never changes for the observer
    }
    if (up || shelfUp()) shelfMoved();
  }
  function openTimeline(on) {
    if (document.body.classList.contains('timeline-open') === on) return;
    if (!on) landed = false;
    document.body.classList.toggle('timeline-open', on); $('discover-period').setAttribute('aria-expanded', String(on));
    if (on) { eraCounts(); researchPart().then(function (R) { if (document.body.classList.contains('timeline-open')) R.discover('period'); }).catch(function () {}); }
    timelineRoom(); syncTimeline(); shelfMoved();
  }
  // Countries and states a reader can name, with how many records stand in each.
  var placeRows = null;
  function placeList() {
    if (placeRows) return placeRows;
    var n = {}, st = {}, rows = [];
    events.forEach(function (e) { if (isTheory(e)) return; countries(e).forEach(function (c) { n[c] = (n[c] || 0) + 1; }); if (e._state) st[e._state] = (st[e._state] || 0) + 1; });
    var drawn = {};
    if (placeFeatures) {
      placeFeatures.countries.forEach(function (f) { var name = countryName(f); drawn[name] = 1; rows.push({ name: name, kind: 'country', n: n[name] || 0, region: regionOfCountry[name] || '' }); });
      placeFeatures.states.forEach(function (f) { rows.push({ name: f.properties.name, kind: 'state', n: st[f.properties.name] || 0, region: 'North America' }); });
    }
    Object.keys(n).forEach(function (c) { if (!drawn[c]) rows.push({ name: c, kind: 'past', n: n[c], region: regionOfCountry[c] || '' }); });
    rows.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return placeFeatures ? placeRows = rows : rows;
  }
  // A place chosen by name opens its profile. A name without an outline on today's map, such as the Soviet Union, is a filter.
  function choosePlace(row) {
    discover('');
    var f = placeFeatures && row.kind !== 'past' && placeFeatures[row.kind === 'state' ? 'states' : 'countries'].find(function (x) { return (row.kind === 'state' ? x.properties.name : countryName(x)) === row.name; });
    if (f) { if (!$('story').hidden) closeStory(); openPlace(f, { turn: true }); } else { startFrom({ country: [row.name] }); frameEvents(shown, shown[0]); }
  }
  var closeFilters;   // set by setupFilters()
  function setupFilters() {
    var partyCount = {};
    events.forEach(function (e) { parties(e).forEach(function (p) { partyCount[p] = (partyCount[p] || 0) + 1; }); });
    Object.keys(partyCount).sort(function (a, b) { return partyCount[b] - partyCount[a] || a.localeCompare(b); })
      .forEach(function (p, i) { partyColor[p] = PARTY_PALETTE[i % PARTY_PALETTE.length]; });
    $('f-color').addEventListener('change', function () { state.color = this.value; renderLegend(); refreshColors(); writeHash(); });
    var years = events.map(startYear).filter(function (y) { return y != null; });
    yearMin = Math.floor(Math.min.apply(null, years) / 10) * 10;
    $('toggle-good').hidden = !events.some(isGood);
    $('toggle-now').hidden = !events.some(isNow);
    Array.prototype.forEach.call(document.querySelectorAll('.section-btn'), function (b) { b.addEventListener('click', function () { setSection(b.getAttribute('data-section')); }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-discover]'), function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); discover(b.getAttribute('data-discover')); }); });
    $('discover').addEventListener('click', function (ev) { if (ev.target.closest('[data-discover-close]')) { var was = way; discover(''); var b = document.querySelector('[data-discover="' + was + '"]'); if (b) b.focus(); } });
    $('t-close').addEventListener('click', function () { if (state.borders != null && window.OABorders) window.OABorders.set(null); openTimeline(false); $('discover-period').focus(); });
    $('share-view').addEventListener('click', function () { copyView(this); });
    var layers = $('oa-layer-panel');
    closeFilters = function (open) {
      open = open === true;
      $('filters').classList.toggle('open', open);
      document.body.classList.toggle('filters-open', open);
      if (open) { discover(''); if (window.OAAtlas) window.OAAtlas.closeCluster(false); showTopics(false); }
      if (open && window.innerWidth <= 700 && !$('story').hidden) closeStory();
      if (open && layers) layers.open = false;
      if (!open && window.OAAtlas && window.OAAtlas.list) window.OAAtlas.list(false);
      $('toggle-filters').setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    $('toggle-filters').addEventListener('click', function () { if ($('filters').classList.contains('open')) closeFilters(); else openResearch(); });
    $('close-filters').addEventListener('click', function () { closeFilters(false); $('toggle-filters').focus(); });
    $('oa-atlas-status-open').addEventListener('click', function () { openResearch('records'); });
    $('oa-show-all').addEventListener('click', showAll);
    $('skip-records').addEventListener('click', function (ev) { ev.preventDefault(); openResearch('records'); });
    if (layers) layers.addEventListener('toggle', function () { if (layers.open) { closeFilters(false); discover(''); } });
  }

  /* ---------- Globe ---------- */
  function setupGlobe() {
    if (typeof Globe !== 'function') throw new Error('Globe library missing');
    var P = window.OAPrefs || {}, lite = P.lite ? P.lite() : false;
    globe = Globe({ rendererConfig: { antialias: !lite, powerPreference: lite ? 'low-power' : 'high-performance' } })($('globe'))
      .globeImageUrl('assets/img/earth-blue-marble-lite.webp')   // the small image first, so the globe shows early; finishEarth() sharpens it
      .backgroundColor('#0b0b0a')
      .atmosphereColor('#8099B6')
      .atmosphereAltitude(0.12)
      .htmlLat(function (e) { return plat(e); })
      .htmlLng(function (e) { return plng(e); })
      .htmlAltitude(0.01)
      .htmlElement(function(e) { return e.total ? totalElement(e) : e.cluster ? clusterElement(e) : e.geoLabel ? geoLabelElement(e) : nodeElement(e); })
      .htmlTransitionDuration(0)
      .htmlElementVisibilityModifier(function (el, visible) { el.classList.toggle('behind', !visible); })
      .objectLat(function (e) { return plat(e); })
      .objectLng(function (e) { return plng(e); })
      .objectAltitude(0.008)
      .objectFacesSurface(true)
      .objectThreeObject(iconObject)
      .objectLabel(function (e) {
        var ti = typeInfo[e.type.primary] || {};
        return '<div style="box-sizing:border-box;max-width:280px;white-space:normal;overflow-wrap:break-word;background:rgba(10,14,24,.94);padding:7px 11px;border-radius:8px;font:13px system-ui;border:1px solid ' + markerColor(e) + '">' +
          '<span style="color:' + markerColor(e) + '">' + glyph(e) + ' ' + esc(isTheory(e) ? evidenceLabel[e.evidence_strength] : (ti.label || '')) + '</span><br>' +
          '<b>' + esc(e.title) + '</b><br><span style="opacity:.75">' + esc(e.date.display) + ' · click to open</span></div>';
      })
      .onObjectClick(function (e, ev) { if(window.OAAtlas&&window.OAAtlas.suppressGeography(ev))return;markerClick(e); })
      .onObjectHover(function (e) {
        if (hoverObj && window.OAIcons) window.OAIcons.setHover(hoverObj, false);
        hoverObj = e ? iconCache[iconKey(e)] : null;
        if (hoverObj && window.OAIcons) window.OAIcons.setHover(hoverObj, true);
        $('globe').style.cursor = e ? 'pointer' : '';
      })
      .onGlobeClick(function (at, ev) { if(window.OAAtlas&&window.OAAtlas.suppressGeography(ev))return; if (finding() && at) dropPin(at.lat, at.lng); else if (borderData && at) openBorder(window.OABorders.at(borderData, at.lng, at.lat), at.lng, at.lat); })
      .pointsData([]).pointLat('lat').pointLng('lng').pointColor(function () { return '#ffffff'; }).pointAltitude(0.015).pointRadius(0.45).pointsTransitionDuration(0)
      .ringLat(function (e) { return plat(e); })
      .ringLng(function (e) { return plng(e); })
      .ringColor(function (e) { var c = markerColor(e); return function (t) { return hexA(c, 1 - t); }; })
      .ringMaxRadius(3)
      .ringPropagationSpeed(1.2)
      .ringRepeatPeriod(1800)
      .arcColor(function () { return ['rgba(224,164,88,0.15)', 'rgba(224,164,88,0.95)']; })
      .arcStroke(0.45)
      .arcDashLength(0.5)
      .arcDashGap(0.25)
      .arcDashAnimateTime(2200)
      .arcAltitudeAutoScale(0.35);

    globe.__oaBase = 'photo';
    // Shiny oceans: a water mask drives the specular highlight, so land stays matte.
    try {
      var gm = globe.globeMaterial(), T3 = window.THREE;
      // Sharp enough on phones without drawing 9x the pixels.
      var dpr = window.devicePixelRatio || 1, small = window.innerWidth <= 700;
      paceOf(globe, Math.min(dpr, lite ? 1 : small ? 1.5 : 2));
      if (gm && T3 && T3.TextureLoader && !lite) {
        gm.bumpScale = 6;
      }
      if (lite) gm.shininess = 6;
    } catch (err) { /* cosmetic only */ }
    if (typeof globe.showGraticules === 'function') globe.showGraticules(false);
    if (window.topojson) {
      var hovered = null;
      Promise.all([getJson('assets/vendor/countries-110m.json'), getJson('assets/vendor/us-states-10m.json').catch(function () { return null; })])
        .then(function (res) {
          var countries = topojson.feature(res[0], res[0].objects.countries).features;
          countries.forEach(function (f) { f.properties.kind = 'country'; });
          var states = [];
          if (res[1]) {
            states = topojson.feature(res[1], res[1].objects.states).features;
            states.forEach(function (f) { f.properties.kind = 'state'; });
          }
          placeFeatures = { countries: countries, states: states };
          assignPlaces();
          if (window.OAAtlas) {
            modernLabels = atlasLabels = window.OAAtlas.geographicLabels(countries.concat(states));
            if (borderData) atlasLabels = window.OAAtlas.geographicLabels(borderData.features);
            window.OAAtlas.features(countries, modernLabels, states);
            updateAtlasLabels();
          }
          modernPolygons = states.concat(countries);   // the globe opens over the United States
          // The surface of every land is there to be pointed at. Only the one under the pointer is drawn: drawing the clear ones too took more than half of the work of every frame.
          var cap = function (color, opacity) { return new window.THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, side: window.THREE.DoubleSide, forceSinglePass: true, visible: opacity > 0 }); };
          var capMaterials = { none: cap('#000000', 0), state: cap('#e0a458', .42), country: cap('#e0a458', .26) };
          globe.polygonAltitude(function (d) { return d.properties.kind === 'state' ? 0.005 : 0.004; })
            // a color of some kind is what gives a land a surface at all; its look comes from the material
            .polygonCapColor(function () { return '#000000'; })
            .polygonCapMaterial(function (d) { return d !== hovered ? capMaterials.none : d.properties.kind === 'state' ? capMaterials.state : capMaterials.country; })
            .polygonSideColor(function () { return null; })   // no side walls: they cannot be seen
            .polygonStrokeColor(function (d) { return !bordersVisible?'rgba(0,0,0,0)':d.properties.kind === 'state' ? 'rgba(201,164,106,0.33)' : 'rgba(210,221,231,0.33)'; })
            .polygonLabel(function (d) {
              return '<span style="font:12px system-ui;background:rgba(10,14,24,.85);padding:3px 7px;border-radius:5px">' +
                esc(d.properties.name) + (d.properties.kind === 'state' ? ' <span style="opacity:.7">(U.S. state)</span>' : '') + '</span>';
            })
            .onPolygonHover(function (d) {
              if (d && d.properties.kind === 'country' && d.properties.name === 'United States of America' && hovered && hovered.properties.kind === 'state') return;
              hovered = d || null;
              globe.polygonCapMaterial(globe.polygonCapMaterial());
            })
            .onPolygonClick(function (d, ev, at) {
              if(window.OAAtlas&&window.OAAtlas.suppressGeography(ev))return;
              if (finding()) { if (at && typeof at.lat === 'number') dropPin(at.lat, at.lng); return; }
              // States sit on top of the U.S. outline: a click or tap inside a state opens that state, not the whole country.
              if (d && d.properties.kind === 'country' && d.properties.name === 'United States of America') {
                var st = at && typeof at.lat === 'number' && states.find(function (f) { return featureContains(f, at.lng, at.lat); });
                if (st) d = st;
                else if (hovered && hovered.properties.kind === 'state') d = hovered;
              }
              openPlace(d);
            })
            .polygonsTransitionDuration(0);
          drawModern();
        }).catch(function () { /* borders are optional */ });
    }

    if (window.OAIcons) window.OAIcons.setView({ camera: function () { return globe.camera(); }, height: function () { return window.innerHeight; } });
    if (typeof globe.onZoom === 'function') {
      globe.onZoom(function (pov) {
        settledMarkers = null; scheduleCrowding();scheduleMarkerSeparation();
        if (!labelTimer) labelTimer = setTimeout(function () { labelTimer = null; updateAtlasLabels(); }, 60);
        var z = Math.max(0.75, Math.min(1.35, 1.6 - pov.altitude * 0.35));
        $('globe').style.setProperty('--zoom', z.toFixed(2));
        if(window.OAMotion)window.OAMotion.moved(pov);
        if(window.OALayers)window.OALayers.moved();
        if(window.OAExpeditions)window.OAExpeditions.moved();
        if(!window.OAAtlas||window.OAAtlas.layerOptions().base==='photo')sharpTiles(pov.altitude);
      });
    }
    // Close up, swap the 4K Earth image for a sharper NASA Blue Marble one (public domain), loaded once on the first zoom-in:
    // 16K on desktops whose graphics card supports it, 8K elsewhere. Lite mode keeps the small image.
    var sharpState = 0;
    function sharpTiles(alt) {
      // Not where a place's own sharper pictures cover the ground.
      if (lite || sharpState || alt > 1.3 || alt < .08) return;
      var T3 = window.THREE, r = globe.renderer(), gm = globe.globeMaterial();
      if (!T3 || !window.OATexture || !r || !gm) return;
      sharpState = 1;
      var max = r.capabilities ? r.capabilities.maxTextureSize : 4096;
      var url = max >= 16384 && window.innerWidth > 700 && (navigator.deviceMemory || 8) >= 4 ? 'assets/img/earth-blue-marble-16k.jpg'
        : max >= 8192 ? 'assets/img/earth-blue-marble-8k.webp' : null;
      if (!url) return;
      window.OATexture.load(url, r, function (tex) {
        if (T3.SRGBColorSpace) tex.colorSpace = T3.SRGBColorSpace;
        tex.anisotropy = r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 1;
      }).then(function (tex) {
        if(window.OAAtlas&&window.OAAtlas.layerOptions().base!=='photo'){tex.dispose();sharpState=0;return;}
        var old = gm.map; gm.map = tex; gm.needsUpdate = true;
        if (old && old !== tex) old.dispose();
        sharpState = 2;
      }, function () { sharpState = 0; });
    }
    // Once the globe is on screen, fetch what only makes it look better: the 4K Earth, the relief and the shine on the oceans.
    finishEarth = function () {
      finishEarth = function () {};
      if (lite) return;
      var T3 = window.THREE, gm = globe.globeMaterial();
      if (!T3 || !window.OATexture || !gm) { globe.globeImageUrl('assets/img/earth-blue-marble.webp').bumpImageUrl('assets/img/earth-topology.webp'); return; }
      window.OATexture.load('assets/img/earth-blue-marble.webp', globe.renderer(), function (tex) { if (T3.SRGBColorSpace) tex.colorSpace = T3.SRGBColorSpace; }).then(function (tex) {
        // The reader may already have zoomed in to a sharper image or chosen the terrain base.
        if (sharpState === 2 || (window.OAAtlas && window.OAAtlas.layerOptions().base !== 'photo')) { tex.dispose(); return; }
        var old = gm.map; gm.map = tex; gm.needsUpdate = true;
        if (old && old !== tex) old.dispose();
      }, function () { /* the small Earth stays */ });
      globe.bumpImageUrl('assets/img/earth-topology.webp');
      new T3.TextureLoader().load('assets/img/earth-water.webp', function (tex) {
        gm.specularMap = tex; gm.specular = new T3.Color('#5f7a9c'); gm.shininess = 18; gm.needsUpdate = true;
      });
    };
    var controls = globe.controls();
    controls.autoRotate = false;
    document.addEventListener('oa-prefs', function () { if (P.reducedMotion && P.reducedMotion()) { controls.autoRotate = false; globe.ringsData([]); } else scheduleCrowding(); });
    controls.autoRotateSpeed = 0.35;
    globe.pointOfView({ lat: 39, lng: -98, altitude: 2.3 }); // open over the United States
    var stop = function () { controls.autoRotate = false; };
    $('globe').addEventListener('pointerdown', stop);
    $('globe').addEventListener('wheel', stop, { passive: true });
    window.addEventListener('resize', function () { globe.width(window.innerWidth).height(window.innerHeight);centerGlobe(true);scheduleMarkerSeparation(); });
    watchCover();
    var panels = new MutationObserver(function () { centerGlobe(); });
    panels.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    ['topics', 'tour'].forEach(function (id) { panels.observe($(id), { attributes: true, attributeFilter: ['hidden'] }); });
    centerGlobe(true);
  }
  // Records that share a spot are fanned out so each can be seen from afar. From close up every marker stands on its true place.
  var closeUp = false;
  function plat(e) { return e._lat != null && !closeUp ? e._lat : e.location.lat; }
  function plng(e) { return e._lng != null && !closeUp ? e._lng : e.location.lng; }
  // Atlas in Motion (atlas-motion.js) carries the camera from the whole Earth to one street.
  function startMotion() {
    var M = window.OAMotion; if (!M || TEXT_VIEW) return;
    M.start(globe, {
      close: function (on) { closeUp = on; settledMarkers = null; if (!globe) return; globe.htmlAltitude(on ? 0 : .01); renderClustered(true); drawModern(); },
      fade: function (k) { if (borderLayer) borderLayer.fade(k); },
      year: function (y) { if (window.OABorders && window.OABorders.wanted() !== y) window.OABorders.set(y); },
      // Shows the records of that year when the place's own record would otherwise be out of sight. True if it changed anything.
      only: function (id, y) { var e = events.find(function (x) { return x.id === id; }); if (e && state.quiet) { state.focus = [id]; update(); return false; } if (!e || $('b-only').checked || matches(e)) return false; $('b-only').click(); return $('b-only').checked; },
      count: function (y) { return events.filter(inSection).filter(function (e) { var a = startYear(e), b = endYear(e); return a != null && a <= y && b >= y; }).length; },
      clear: function () { if (tour.active) endTour(true); if (!$('story').hidden) closeStory(); if (window.OAAtlas) window.OAAtlas.closeGroup(); showTopics(false); },
      open: function (id) { openStory(id, { noFly: true }); },
      stop: function () { flight++; if (globe) globe.controls().autoRotate = false; },
      room: function () { if (state.borders == null) openTimeline(false); },   // the World panel takes the place of the timeline
      settle: function () { settledMarkers = null; updateAtlasLabels(); scheduleMarkerSeparation(); }
    });
  }
  // Atlas Layers (atlas-layers.js) are asked for when the Layers panel first opens, or by a shared link.
  var eventsOff = false, layersIn = null;
  function stamp() { var own = document.querySelector('script[src*="assets/js/app.js"]'); return own && (/\?.*$/.exec(own.getAttribute('src')) || [''])[0] || ''; }
  function addPart(name) {   // a style sheet and a script of the same name
    var v = stamp(), add = function (el) { return new Promise(function (ok, no) { el.onload = ok; el.onerror = no; document.head.appendChild(el); }); };
    var css = document.createElement('link'), js = document.createElement('script');
    css.rel = 'stylesheet'; css.href = 'assets/css/' + name + '.css' + v; js.src = 'assets/js/' + name + '.js' + v;
    return Promise.all([add(css), add(js)]);
  }
  function layersReady() {
    if (layersIn) return layersIn;
    layersIn = addPart('atlas-layers').then(function () { return window.OALayers.start(layersHost); }).then(function () { return window.OALayers; });
    layersIn.catch(function () { layersIn = null; $('oal-panel').innerHTML = '<p class="oa-layer-hint">' + esc(window.OAPrefs && window.OAPrefs.lang() === 'es' ? 'No se pudieron cargar las capas. Cierra el panel y ábrelo de nuevo.' : 'The layers could not be loaded. Close the panel and open it again.') + '</p>'; });
    return layersIn;
  }
  var layersHost = {
    globe: function () { return globe; },
    mode: function () { return window.OAAtlas.mode(); },
    flat: function () { return window.OAAtlas.flatView(); },
    years: function () { return state.borders != null ? { from: state.borders, to: state.borders } : { from: state.from, to: state.to }; },
    shown: function () { return shown; },
    good: function () { return events.filter(isGood); },
    record: function (id) { return events.find(function (e) { return e.id === id; }); },
    credit: function (id, src) { return (media[id] || []).find(function (m) { return m.src === src; }); },
    borders: function () { return state.borders; },
    toggleBorders: function () { $('t-borders').click(); },
    placesReady: function () { return window.OAMotion && window.OAMotion.ready ? window.OAMotion.ready() : Promise.resolve(); },
    places: function () { return window.OAMotion ? window.OAMotion.places() : []; },
    travel: function (id) { window.OAMotion.travel({ place: id, pace: 'standard' }); },
    events: function (on) { eventsOff = !on; window.OAAtlas.events(on); if (on && state.quiet && !state.focus.length && !document.body.classList.contains('oax-open')) { showEverything(); return; } renderClustered(true); },
    clear: function () { if (tour.active) endTour(true); if (!$('story').hidden) closeStory(); window.OAAtlas.closeGroup(); showTopics(false); },
    open: function (id) { openStory(id, { keep: true }); },
    disc: function () { return globeDisc(); },
    // Brings a place to a point of the screen, without coming closer. With `fit`, that many degrees fill that much room.
    show: function (at, to, fit) {
      if (window.OAAtlas.mode() === 'map') {
        var svg = $('oa-map-svg'), scale = Math.max(2.2, window.OAAtlas.flatView().scale); if (fit) { var one = window.OAAtlas.flatView().scale, px = svg.getScreenCTM().a / one / .36; scale = Math.max(1, Math.min(9, fit.room / Math.max(4, fit.wide * 1.25) / px)); } window.OAAtlas.setFlat(at.lat, at.lng, scale);
        var m = svg.getScreenCTM(), r = svg.getBoundingClientRect(); window.OAAtlas.setFlat(at.lat + (to.y - r.top - r.height / 2) / m.d * .36, at.lng - (to.x - r.left - r.width / 2) / m.a * .36, scale); return;
      }
      if (!globe) return; flight++; globe.controls().autoRotate = false; if (window.OAMotion) window.OAMotion.stop();
      var alt = globe.pointOfView().altitude, disc = globeDisc(); if (fit) { var was = alt; alt = Math.max(lowest(at) + .02, Math.min(2.5, fit.wide / fit.room * Math.PI / 180 * window.innerHeight / 2 / Math.tan(globe.camera().fov * Math.PI / 360))); disc = { x: disc.x, y: disc.y, r: disc.r * (was + 1) / (alt + 1) }; }
      var deg = Math.min(alt * Math.tan(globe.camera().fov * Math.PI / 360) * 2 / window.innerHeight * 180 / Math.PI, 70 / disc.r);
      var lat = Math.max(-80, Math.min(80, at.lat + (to.y - disc.y) * deg));
      globe.pointOfView({ lat: lat, lng: at.lng - (to.x - disc.x) * deg / Math.max(.3, Math.cos(lat * Math.PI / 180)), altitude: alt }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
    },
    near: function (at) {
      if (window.OAAtlas.mode() === 'map') { window.OAAtlas.setFlat(at.lat, at.lng, window.OAAtlas.flatView().scale * 2.2); return; }
      if (!globe) return; flight++; globe.controls().autoRotate = false; if (window.OAMotion) window.OAMotion.stop();
      globe.pointOfView(framing({ location: at }, Math.max(.16, globe.pointOfView().altitude * .45)), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
    }
  };
  // Historical Expeditions (expeditions.js) are asked for when a reader opens one, or by a link: #expedition=<id>.<stop>.
  var expeditionsIn = null;
  function openExpedition(id, stop, line, film) {
    if (TEXT_VIEW) return;
    discover('');
    if (!expeditionsIn) {
      expeditionsIn = addPart('expeditions').then(function () { return window.OAExpeditions.start(expeditionHost, stamp()); });
      expeditionsIn.catch(function () { expeditionsIn = null; });
    }
    expeditionsIn.then(function () { window.OAExpeditions.open(id, stop, line); }, function () { location.href = (film ? 'museum/' : 'expeditions/') + (id || 'the-road-to-the-bomb') + '.html'; });
  }
  function expeditionLink() {   // #expedition=<id>.<stop>, or #film=<id>.<scene>.<line> from a documentary
    var m = /[#&]expedition=([\w-]+)(?:\.(\d+))?/.exec(location.hash), f = /[#&]film=([\w-]+)(?:\.([\w-]+))?(?:\.(\d+))?/.exec(location.hash);
    return m ? { id: m[1], stop: +m[2] || 0 } : f ? { id: f[1], stop: f[2] || 0, line: +f[3] || 0, film: true } : null;
  }
  var expeditionHost = Object.assign({}, layersHost, {
    hold: function () { flight++; if (globe) globe.controls().autoRotate = false; if (window.OAMotion) window.OAMotion.stop(); },
    year: function (y) { if (window.OABorders && window.OABorders.wanted() !== y) window.OABorders.set(y); },
    eventsOn: function () { return !eventsOff; }, records: function (on) { layersHost.events(on); },
    flatTo: function (lat, lng, scale) { window.OAAtlas.setFlat(lat, lng, scale); }, toMap: function () { window.OAAtlas.showMode(globe ? 'globe' : 'map'); },
    center: function () { centerGlobe(); }, settle: function () { settledMarkers = null; updateAtlasLabels(); },
    lessons: function () { openLessons(); },
    copy: function (b, url) { copyLink(b, url); }
  });
  // The lowest the camera may go over a place, in Earth radii.
  function lowest(p) { return window.OAMotion ? window.OAMotion.floor(p.lat, p.lng) : .13; }
  // Spread out markers that share the same spot (many records sit in Washington, DC).
  function spreadPositions() {
    var groups = {};
    events.forEach(function (e) { var k = e.location.lat.toFixed(1) + ',' + e.location.lng.toFixed(1); (groups[k] = groups[k] || []).push(e); });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k]; if (g.length < 2) return;
      g.forEach(function (e, i) {
        if (i === 0) return;
        var a = i * 2.39996, r = 0.75 * Math.sqrt(i);
        e._lat = e.location.lat + r * Math.sin(a);
        e._lng = e.location.lng + r * Math.cos(a) / Math.max(0.3, Math.cos(e.location.lat * Math.PI / 180));
      });
    });
  }
  var nodeCache = {};
  function nodeSize(e) { return e.parent ? 27 : 32; }
  function nodeElement(e) {
    var el = nodeCache[e.id];
    if (!el) {
      el = document.createElement('div');
      el.className = 'node-anchor';el.dataset.markerId=e.id;
      el.innerHTML = '<button type="button" class="node" aria-label="' + esc(e.title) + '"><span class="oa-node-symbol" aria-hidden="true">' + glyph(e) + '</span></button>' +
        '<span class="node-shadow"></span><span class="node-label"><b>' + esc(e.title) + '</b><br>' + esc(e.date.display) + '<small class="oa-node-where"></small></span>';
      if(window.OAAtlas)window.OAAtlas.bindMarker(el.querySelector('.node'));
      el.querySelector('.node').addEventListener('click', function (ev) { ev.stopPropagation(); markerClick(e); });
      el.addEventListener('mouseenter', function () { labelHover = el; fitLabel(el); kickLabelLoop(); showArea(e); });
      el.addEventListener('focusin', function () { labelHover = el; fitLabel(el); kickLabelLoop(); showArea(e); });
      el.addEventListener('mouseleave', function () { if (labelHover === el) labelHover = null; showArea(openRecord()); });
      el.style.setProperty('--d', (-(Object.keys(nodeCache).length * 0.37) % 3).toFixed(2) + 's');
      nodeCache[e.id] = el;
    }
    el.style.setProperty('--c', markerColor(e));
    el.style.setProperty('--s', nodeSize(e) + 'px');
    el.classList.toggle('theory', isTheory(e));
    var precision=window.OAResearch?window.OAResearch.precision(e):{label:'Location precision not recorded',exact:false};var where=window.OAPlaces;el.className=el.className.replace(/ ?kind-\w+/,'')+(where?' kind-'+where.kind(e):'');
    if(where)el.dataset.spot=where.spot(e);el.querySelector('.node').setAttribute('aria-label',e.title+' · '+precision.label+(where?' · '+where.label(e):''));
    el.querySelector('.oa-node-where').textContent=where?where.label(e)+' · '+(window.OAPrefs&&window.OAPrefs.t||String)(where.SPOTS[where.spot(e)][0]):precision.label;
    el.classList.toggle('active', state.event === e.id);
    return el;
  }
  // Keep a marker's popup label fully on screen and inside the map area (never under the header,
  // the story panel or off the edge), shifting it sideways or flipping it below the marker (the editor, Dec 18).
  var labelHover = null, labelLoop = 0;
  function fitLabel(a) {
    var l = a && a.querySelector('.node-label'); if (!l) return;
    // Inside what the header and the open panels leave free: above the marker, else below it, else wherever it fits.
    var room = freeArea(), top = room.top + 6, bottom = room.bottom - 6, left = room.left + 8, right = room.right - 8;
    var nb = a.querySelector('.node,.oa-cluster-button').getBoundingClientRect(), h = l.offsetHeight, w = l.offsetWidth;
    var above = nb.top - 10 - h, under = nb.bottom + 10, below = above < top && (under + h <= bottom || bottom - nb.bottom > nb.top - top);
    a.classList.toggle('label-below', below);
    var x0 = nb.left + nb.width / 2 - w / 2, y0 = below ? under : above;
    var set = function (k, v) { v = Math.round(v) + 'px'; if (l.style.getPropertyValue(k) !== v) l.style.setProperty(k, v); };
    set('--oa-lx', Math.max(left, Math.min(x0, right - w)) - x0);
    set('--oa-ly', Math.max(top, Math.min(y0, bottom - h)) - y0);
  }
  function kickLabelLoop() {
    if (labelLoop) return;
    labelLoop = requestAnimationFrame(function step() {
      var act = state.event && nodeCache[state.event];
      if (labelHover && !labelHover.isConnected) labelHover = null;
      if (act && act.isConnected) fitLabel(act);
      if (labelHover && labelHover !== act) fitLabel(labelHover);
      labelLoop = (labelHover || act) ? requestAnimationFrame(step) : 0;
    });
  }
  var iconCache = {}, hoverObj = null, stableClusters = new Map(), stableGeoLabels = new Map(), visibleAtlasMarkers = [];
  function glyph(e) { return window.OATypeIcons ? window.OATypeIcons.svg(window.OATypeIcons.kindOf(e)) : ''; } // our own drawing, already HTML
  function iconKey(e) { return e.id + '|' + markerColor(e); }
  function iconObject(e) {
    var k = iconKey(e);
    if (!iconCache[k]) {
      iconCache[k] = window.OAIcons.make(e, window.OATypeIcons.kindOf(e), markerColor(e), { now: isNow(e), size: e.parent ? 0.82 : 1 });
    }
    if(window.OAIcons.track)window.OAIcons.track(iconCache[k]);
    return iconCache[k];
  }
  // Cluster counts represent records, never casualty severity. At close zoom co-located
  // records remain accessible through a chooser instead of being hidden behind each other.
  // The Earth is drawn sharp. When this device cannot keep up while the Earth moves, it is drawn a little softer until it
  // stands still, and sharp again at once. A fast device never sees the difference. docs/speed.md
  function paceOf(globe, sharp) {
    var STEPS = [1, .75, .55], at = 0, slow = 0, last = 0, seen = 0, spent = 0, moving = false, idle = 0, was = null, at0 = 0;
    var draw = globe.renderer(), set = function (i) { if (i === at) return; at = i; draw.setPixelRatio(sharp * STEPS[i]); };
    draw.setPixelRatio(sharp);
    var frame = function (t) {
      // A tenth of a pixel or so in a sixtieth of a second is the last of a glide: it counts as standing still. It is measured by the clock,
      // because a glide takes the same number of frames everywhere, which on a very slow device would keep the Earth soft for half a minute.
      var v = globe.pointOfView(), ticks = at0 ? Math.max(1, (t - at0) / 16.7) : 1, far = was ? Math.abs(v.lat - was.lat) + Math.abs(v.lng - was.lng) : 9;
      var going = !was || far > v.altitude * .02 * ticks || Math.abs(v.altitude - was.altitude) > v.altitude * .0005 * ticks || (globe.controls().autoRotate && far > v.altitude * .02);
      was = v; at0 = t; idle = going ? 0 : idle + 1; if (going && at < slow) set(slow);
      if (idle > 3) { moving = false; last = 0; if (at) set(0); return; }
      if (last && t - last < 1500) { seen++; spent += t - last; }
      last = t;
      if (seen >= 8) { if (spent / seen > 38 && at < STEPS.length - 1) { slow = at + 1; set(slow); } seen = spent = 0; }
      requestAnimationFrame(frame);
    };
    globe.controls().addEventListener('change', function () { if (moving) return; moving = true; idle = 0; seen = spent = last = 0; requestAnimationFrame(frame); });
  }
  // Nothing is drawn behind a panel that covers the Earth.
  var restTimer = 0, resting = false;
  function covered() {
    return !$('about').hidden || document.body.classList.contains('cluster-expanded') || window.innerWidth <= 700 && document.body.classList.contains('filters-open') && !document.body.classList.contains('research-low');
  }
  function rest() {
    if (!globe || !globe.pauseAnimation) return;
    clearTimeout(restTimer);
    if (!covered()) { if (resting) { resting = false; if (!window.OAAtlas || window.OAAtlas.mode() === 'globe') globe.resumeAnimation(); } return; }
    if (!resting) restTimer = setTimeout(function () { if (covered()) { resting = true; globe.pauseAnimation(); } }, 700);   // after the panel has slid in
  }
  function watchCover() {
    var o = new MutationObserver(rest); o.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    ['about'].forEach(function (id) { o.observe($(id), { attributes: true, attributeFilter: ['hidden'] }); });
    window.addEventListener('resize', rest);
  }
  // A group that comes back, because a filter or the timeline went there and back, brings its own element with it.
  var clusterCache = new Map();
  function clusterElement(e) {
    var key = state.color + ':' + (e.kind || '') + ':' + e.colocated + ':' + e.members.map(function (m) { return m.id; }).join(), old = clusterCache.get(key);
    if (old) { clusterCache.delete(key); clusterCache.set(key, old); old.group = e; old.el.dataset.markerId = e.id; old.el.classList.remove('behind'); if (window.OAAtlas) window.OAAtlas.markOpenGroup(old.el); return old.el; }
    var made = { group: e, el: null }; made.el = newClusterElement(e, made); clusterCache.set(key, made);
    if (clusterCache.size > 240) clusterCache.delete(clusterCache.keys().next().value);
    return made.el;
  }
  function newClusterElement(e, now) {
    var el = document.createElement('div'); el.className = 'oa-cluster-anchor';el.dataset.markerId=e.id;
    var button = document.createElement('button'); button.type = 'button'; button.className = 'oa-cluster-button';
    button.innerHTML = '<span class="oa-cluster-number">'+e.members.length+'</span>';
    if(e.kind)el.classList.add('kind-'+e.kind);
    if(window.OAAtlas){el.dataset.group=window.OAAtlas.groupKey(e.members);window.OAAtlas.markOpenGroup(el);}
    if(window.OAAtlas){
      button.style.setProperty('--ring',window.OAAtlas.clusterRing(e.members,markerColor));
      var lines=window.OAAtlas.groupLabel(e).split('\n'),peek=document.createElement('span');peek.className='node-label oa-cluster-peek';peek.setAttribute('aria-hidden','true');
      peek.innerHTML='<b>'+esc(lines[0])+'</b>'+lines.slice(1).map(function(l){return '<span>'+esc(l)+'</span>';}).join('');el.appendChild(peek);
    }
    button.style.setProperty('--cluster-size',Math.min(40,34+Math.round(Math.log2(e.members.length)*1.5))+'px'); button.setAttribute('aria-label', e.members.length + ' records in this area');
    button.dataset.clusterSize=e.members.length;button.dataset.colocated=String(e.colocated);
    el.appendChild(button);
    ['mouseenter','focusin'].forEach(function(on){el.addEventListener(on,function(){labelHover=el;fitLabel(el);kickLabelLoop();});});
    el.addEventListener('mouseleave',function(){if(labelHover===el)labelHover=null;});
    if(window.OAAtlas)window.OAAtlas.bindMarker(button);
    button.addEventListener('click', function(ev) {
      ev.stopPropagation();
      if (finding()) { dropPin(now.group.location.lat, now.group.location.lng); return; }
      if (window.OAAtlas) window.OAAtlas.openCluster(now.group.members, button);
    });
    return el;
  }
  function geoLabelElement(e){
    var el=document.createElement('div');el.className='oa-geographic-label '+(e.kind==='state'?'is-state':'is-country');el.setAttribute('aria-hidden','true');
    var name=document.createElement('span');name.textContent=e.name;el.appendChild(name);e.el=el;fitGeoLabel(e);return el;
  }
  function fitGeoLabel(e){
    if(!e.el)return;e.el.style.setProperty('--size',e.size.toFixed(1)+'px');e.el.style.setProperty('--up',e.dy.toFixed(0)+'px');
  }
  var settledMarkers = null, labelTimer = null;   // where the markers ended up once the globe came to rest
  // Two totals never cover each other: the smaller one steps aside, or waits until the Earth has turned.
  function tidyTotals() {
    if (!totals || !globe.getScreenCoords) return;
    var a = freeArea(), taken = [], p = globe.pointOfView(), rad = Math.PI / 180;
    Array.prototype.map.call(document.querySelectorAll('.oa-total-anchor'), function (el) { var b = el.firstChild, t = el.total; return { el: el, b: b, t: t, w: b.offsetWidth / 2 + 3, h: b.offsetHeight / 2 + 3 }; }).sort(function (x, y) { return y.t.n - x.t.n; }).forEach(function (o) {
      var c = globe.getScreenCoords(plat(o.t), plng(o.t), .01), faces = Math.sin(p.lat * rad) * Math.sin(plat(o.t) * rad) + Math.cos(p.lat * rad) * Math.cos(plat(o.t) * rad) * Math.cos((plng(o.t) - p.lng) * rad) > 1 / (1 + p.altitude) + .04, at = null;
      if (faces) [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].some(function (d) {
        var x = c.x + d[0] * o.w * 1.1, y = c.y + d[1] * o.h * 1.3; if (x - o.w < a.left || x + o.w > a.right || y - o.h < a.top || y + o.h > a.bottom) return false;
        if (taken.some(function (q) { return Math.abs(q.x - x) < q.w + o.w && Math.abs(q.y - y) < q.h + o.h; })) return false;
        at = { x: x, y: y, w: o.w, h: o.h, dx: x - c.x, dy: y - c.y }; return true;
      });
      o.el.classList.toggle('is-waiting', !at); if (at) { taken.push(at); o.b.style.translate = at.dx.toFixed(1) + 'px ' + at.dy.toFixed(1) + 'px'; }
    });
  }
  function updateAtlasLabels() {
    if(!globe||!atlasLabels.length)return;
    tidyTotals();
    var p=globe.pointOfView(),alt=p.altitude,rad=Math.PI/180,free=freeArea(),disc=globeDisc(),spots=[],placed=[];
    if(labelsVisible&&!(totals&&!eventsOff)&&typeof globe.getScreenCoords==='function'&&window.OAAtlas){
      atlasLabels.forEach(function(l){
        if(l.kind==='state'&&alt>=.58)return;
        var dot=Math.sin(p.lat*rad)*Math.sin(l.lat*rad)+Math.cos(p.lat*rad)*Math.cos(l.lat*rad)*Math.cos((l.lng-p.lng)*rad);
        if(dot<1/(1+alt)+.1)return;   // a name at the very edge would hang in space
        var at=globe.getScreenCoords(l.lat,l.lng,.01);spots.push({label:l,name:l.name,area:l.area,kind:l.kind,x:at.x,y:at.y});
      });
      var markers=settledMarkers?settledMarkers.slice():visibleAtlasMarkers.map(function(e){var m=globe.getScreenCoords(plat(e),plng(e),.01);return {x:m.x,y:m.y,r:18};});
      ['.oa-view-switch','.oa-map-control','#oa-atlas-status','.first-hint'].forEach(function(q){var el=document.querySelector(q),r=el&&el.getBoundingClientRect();if(r&&r.width)markers.push({x:r.left+r.width/2,y:r.top+r.height/2,rw:r.width/2+4,rh:r.height/2+4});});
      placed=window.OAAtlas.placeLabels(spots,markers,{perDegree:disc.r*rad*Math.sqrt((alt+2)/Math.max(.05,alt)),detail:window.OAAtlas.layerOptions().names,bounds:{left:free.left+8,top:Math.max(free.top,window.innerWidth<=700?150:0)+4,right:free.right-8,bottom:free.bottom-(window.innerWidth<=700?180:4)}});
    }
    var next=new Map();atlasLabelRecords=placed.map(function(o){var l=o.label.label,id='geo:'+l.kind+':'+l.name+':'+l.lat.toFixed(1)+','+l.lng.toFixed(1),old=stableGeoLabels.get(id)||{id:id,geoLabel:true,name:l.name,kind:l.kind,location:{lat:l.lat,lng:l.lng}};old.size=o.size;old.dy=o.dy;fitGeoLabel(old);next.set(id,old);return old;});stableGeoLabels=next;
    scheduleCrowding();
  }
  function setNodes(list) {
    markerList = list.slice(); renderClustered(true);updateAtlasLabels();
  }
  function renderClustered(force) {
    if(!globe)return;
    var alt=globe.pointOfView().altitude, data=window.OAAtlas ? window.OAAtlas.cluster(markerList,alt,state.event||tourEventId,tour.active?'lesson':window.OAAtlas.layerOptions().density) : {singles:markerList,clusters:[]};
    if(eventsOff&&!tour.active)data={singles:markerList.filter(function(e){return e.id===state.event;}),clusters:[]};
    var nextClusters=new Map();data.clusters=data.clusters.map(function(g){var old=stableClusters.get(g.id)||g;nextClusters.set(g.id,old);return old;});stableClusters=nextClusters;visibleAtlasMarkers=data.clusters.concat(data.singles);
    var sums=totals&&!eventsOff?totals:[];
    var key=data.singles.map(function(e){return iconKey(e);}).join(',')+';'+data.clusters.map(function(e){return e.id;}).join(',')+';'+atlasLabelRecords.map(function(e){return e.id;}).join(',')+';'+use3DIcons+closeUp+sums.map(function(t){return t.id;}).join(',');
    if(!force && key===lastClusterSignature)return;lastClusterSignature=key;
    if(window.OAIcons && use3DIcons && !closeUp) {
      var keys={}; data.singles.forEach(function(e){keys[iconKey(e)]=1;});
      window.OAIcons.prune(function(o){return o.userData.event && keys[iconKey(o.userData.event)] && iconCache[iconKey(o.userData.event)]===o;});
      globe.objectsData(data.singles);
      globe.htmlElementsData(atlasLabelRecords.concat(sums,data.clusters));
    } else {globe.objectsData([]);globe.htmlElementsData(atlasLabelRecords.concat(sums,data.clusters,data.singles));}
    globe.ringsData([]);
    scheduleMarkerSeparation();
  }
  var markerSeparationTimer=null;
  // Avoid measuring and rewriting DOM during camera gestures; the screen
  // offsets remain anchored and a single layout pass runs when motion settles.
  function scheduleMarkerSeparation(){
    clearTimeout(markerSeparationTimer);
    markerSeparationTimer=setTimeout(function(){if(window.OAAtlas)requestAnimationFrame(function(){
      settledMarkers=window.OAAtlas.separateGlobeMarkers(globeDisc());if(settledMarkers)updateAtlasLabels();
    });},350);
  }
  var crowdTimer = null;
  function scheduleCrowding() {if(crowdTimer)return;crowdTimer=setTimeout(function(){crowdTimer=null;renderClustered(false);},125);}
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(2) + ')';
  }

  /* ---------- Legend ---------- */
  var legendOpen = false;
  function renderLegend() {
    var lg = $('legend');
    lg.setAttribute('aria-hidden', 'false');
    var rows;
    if (state.color === 'party') {
      rows = Object.keys(partyColor).slice(0, 10).map(function (p) {
        return '<div class="lg-row"><span class="swatch" style="background:' + partyColor[p] + '"></span>' + esc(p) + '</div>';
      }).join('');
    } else {
      // Only the types that appear in the current section; clicking a row filters the map to it.
      var used = {};
      events.filter(inSection).forEach(function (e) { used[e.type.primary] = 1; });
      rows = TYPES.filter(function (t) { return used[t[0]]; }).map(function (t) {
        var gl = window.OATypeIcons ? window.OATypeIcons.svg(t[0]) : '';
        var on = state.types.indexOf(t[0]) !== -1;
        return '<button type="button" class="lg-row" data-type="' + esc(t[0]) + '" aria-pressed="' + on + '" title="Show only this type (click again to clear)">' +
          (gl ? '<span class="glyph" style="color:' + t[2] + '">' + gl + '</span>' : '<span class="swatch" style="background:' + t[2] + '"></span>') + esc(t[1]) + '</button>';
      }).join('');
    }
    if (window.OAPlaces) rows = '<h4>' + esc((window.OAPrefs && window.OAPrefs.t || String)('Shape: what kind of place')) + '</h4>' + Object.keys(window.OAPlaces.KINDS).map(function (k) {
      return '<div class="lg-row kind-' + k + '"><i class="oa-kind-mark" aria-hidden="true"></i>' + esc((window.OAPrefs && window.OAPrefs.t || String)(window.OAPlaces.KINDS[k][0])) + '</div>';
    }).join('') + '<h4>' + esc((window.OAPrefs && window.OAPrefs.t || String)('Line: how sure the spot is')) + '</h4>' + Object.keys(window.OAPlaces.SPOTS).map(function (k) {
      return '<div class="lg-row"><i class="oa-kind-mark" data-spot="' + k + '" aria-hidden="true"></i>' + esc((window.OAPrefs && window.OAPrefs.t || String)(window.OAPlaces.SPOTS[k][0])) + '</div>';
    }).join('') + '<h4>' + esc((window.OAPrefs && window.OAPrefs.t || String)('Color and symbol: what happened')) + '</h4>' + rows;
    lg.classList.toggle('collapsed', !legendOpen);
    lg.innerHTML = '<button type="button" class="legend-head" aria-expanded="' + legendOpen + '">' + L('Map key', 'Clave del mapa') + ' <span aria-hidden="true">' + (legendOpen ? '&#9662;' : '&#9652;') + '</span></button><div class="legend-rows">' + rows + '</div>';
  }
  function setupLegend() {
    $('legend').addEventListener('click', function (ev) {
      if (ev.target.closest('.legend-head')) { legendOpen = !legendOpen; renderLegend(); return; }
      var r = ev.target.closest('button[data-type]'); if (!r) return;
      var t = r.getAttribute('data-type');
      state.types = state.types.length === 1 && state.types[0] === t ? [] : [t]; state.quiet = false;
      syncControls(); renderLegend(); update();
    });
  }

  /* ---------- Story panel ---------- */
  function shareButtons() {
    return '<div class="story-nav"><button type="button" data-share="1">Share link</button><button type="button" data-card="1">Share card</button></div>';
  }
  /* ---------- Camera flights ---------- */
  var flight = 0;
  function framing(e, altitude) {
    return { lat: plat(e), lng: plng(e), altitude: altitude };   // centerGlobe() has already moved the middle of the globe out from under the open panel
  }
  // The part of the window the panels leave free, in pixels. offsetLeft ignores a panel's sliding-in, so this is where it will end up.
  function freeArea() {
    var W = window.innerWidth, H = window.innerHeight, body = document.body.classList, a = { left: 0, right: W, top: 0, bottom: H };
    var at = function (el) { return el && !el.hidden && getComputedStyle(el).display !== 'none' ? el : null; }, dock = at(document.querySelector('.oa-mapbar')), row = at(document.querySelector('.main-row')), head = at(document.querySelector('.topbar'));
    a.top = Math.max(head ? head.getBoundingClientRect().bottom : 0, row ? row.getBoundingClientRect().bottom : 0);
    if (dock) a.bottom = dock.getBoundingClientRect().top;
    var side = body.contains('story-open') ? at($('story')) : body.contains('cluster-open') ? at($('oa-cluster-tray')) : body.contains('recon-open') ? at($('oa-recon')) : body.contains('filters-open') ? at($('filters')) : null;
    var left = body.contains('oax-open') && at($('oax')) || (tour.active ? at($('tour')) : at($('topics')));
    // What stands along the bottom: an open shelf, the timeline, or on a narrow screen the panel itself. offsetTop, because a panel may still be sliding in.
    [at($('discover')), at($('timeline')), side, left].forEach(function (el, i) { if (el && (i < 2 || el.offsetWidth > W * .6)) a.bottom = Math.min(a.bottom, el.offsetTop); });
    if (side && side.offsetWidth <= W * .6) a.right = Math.max(W * .3, side.offsetLeft);
    if (left && left.offsetWidth <= W * .6) a.left = Math.min(a.right - 120, left.offsetLeft + left.offsetWidth);
    if (!(a.bottom - a.top > 90)) { a.top = 0; a.bottom = H; }
    return a;
  }
  // Slide the globe to the middle of what the panels leave free. The camera keeps looking at the same place.
  var globeShift = [0, 0], shiftTimer = 0;
  function timelineRoom() {
    var r = $('timeline').getBoundingClientRect(); if (!r.height) { document.documentElement.style.setProperty('--oa-timeline-room', '62px'); return; }
    document.documentElement.style.setProperty('--oa-timeline-room', Math.ceil(window.innerHeight - r.top + 10) + 'px');
  }
  function centerGlobe(now) {
    if (!globe || !globe.globeOffset) return;
    var a = freeArea(), from = globeShift.slice(), to = [Math.round((a.left + a.right - window.innerWidth) / 2), Math.round((a.top + a.bottom - window.innerHeight) / 2)];
    if (shiftTimer) { if (shiftTimer.to[0] === to[0] && shiftTimer.to[1] === to[1] && !now) return; cancelAnimationFrame(shiftTimer.id); shiftTimer = 0; }
    if (from[0] === to[0] && from[1] === to[1]) return;
    var put = function (x, y) { globeShift = [x, y]; globe.globeOffset(globeShift); };
    // The globe takes its new place a moment later, so an expedition's pins and line are drawn again after that.
    var settle = function () { shiftTimer = 0; settledMarkers = null; updateAtlasLabels(); scheduleMarkerSeparation(); setTimeout(function () { if (window.OAExpeditions) window.OAExpeditions.moved(); }, 60); };
    if (now || window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion()) { put(to[0], to[1]); settle(); return; }
    var job = shiftTimer = { to: to, id: 0 }, start = performance.now();
    job.id = requestAnimationFrame(function step(t) {
      var k = Math.min(1, Math.max(0, (t - start) / 420)), e = 1 - Math.pow(1 - k, 3);
      put(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e);
      if (k < 1) job.id = requestAnimationFrame(step); else settle();
    });
  }
  /* While a shelf is open along the bottom, the whole Earth stands above it. Closing the shelf brings the old distance back, or goes to what was chosen. */
  var farBefore = null, picked = false;
  // An address that names a place or a year is shown as it was shared, and years of borders are read at any distance.
  var landed = false;
  function shelfUp() { return document.body.classList.contains('discover-open') || document.body.classList.contains('timeline-open') && !landed && state.borders == null; }
  function wholeEarth() {
    var a = freeArea(), r = Math.min(a.right - a.left, a.bottom - a.top) / 2 * .93, k = window.innerHeight / 2 / Math.tan(globe.camera().fov * Math.PI / 360) / r;
    return Math.min(8, Math.sqrt(1 + k * k) - 1);
  }
  function shelfMoved() {
    if (!globe || window.OAMotion && window.OAMotion.here && window.OAMotion.here()) return;
    var on = shelfUp(), p = globe.pointOfView(), calm = window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion() ? 0 : 520;
    centerGlobe();
    if (on) { if (farBefore == null) { farBefore = p.altitude; picked = false; } flight++; globe.pointOfView({ altitude: wholeEarth() }, calm); }
    else if (farBefore != null) {
      var was = farBefore; farBefore = null;
      if (!$('story').hidden || tour.active) return;   // the record or place that was opened decides
      if (picked && shown.length && !state.quiet) frameEvents(shown, shown[0]); else { flight++; globe.pointOfView({ altitude: was }, calm); }
    }
  }
  // The globe as a circle on the screen.
  function globeDisc() {
    var d = 1 + globe.pointOfView().altitude, half = Math.tan(globe.camera().fov * Math.PI / 360);
    return { x: window.innerWidth / 2 + globeShift[0], y: window.innerHeight / 2 + globeShift[1], r: window.innerHeight / 2 / half / Math.sqrt(d * d - 1) };
  }
  // Turn the globe to a place only when it is out of sight or close to the edge.
  function bringIntoView(at) {
    if (!globe) return;
    var p = globe.pointOfView(), rad = Math.PI / 180, dot = Math.sin(p.lat * rad) * Math.sin(at.lat * rad) + Math.cos(p.lat * rad) * Math.cos(at.lat * rad) * Math.cos((at.lng - p.lng) * rad);
    var a = freeArea(), s = globe.getScreenCoords(at.lat, at.lng, .01), to = [(a.left + a.right - window.innerWidth) / 2, (a.top + a.bottom - window.innerHeight) / 2], x = s.x - globeShift[0] + to[0], y = s.y - globeShift[1] + to[1];
    if (dot > 1 / (1 + p.altitude) + .18 && x > a.left + 60 && x < a.right - (window.innerWidth <= 700 ? 40 : 170) && y > a.top + 50 && y < a.bottom - 50) return;
    flight++; globe.controls().autoRotate = false;
    globe.pointOfView({ lat: at.lat, lng: at.lng, altitude: p.altitude }, window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion() ? 0 : 700);
  }
  function flyTo(e) {
    if (!globe) return;
    var my = ++flight;
    globe.controls().autoRotate = false;
    var cur = globe.pointOfView();
    var high = Math.max(cur.altitude, 1.8);
    var near = framing(e, 0.55);
    var dist = Math.abs(cur.lat - plat(e)) + Math.abs(((cur.lng - plng(e) + 540) % 360) - 180);
    var turn = dist > 25 ? 1100 : 300;
    globe.pointOfView({ lat: near.lat, lng: near.lng, altitude: high }, turn);
    setTimeout(function () { if (my === flight) globe.pointOfView(near, 1700); }, turn + 50);
  }
  function flyOut(pov) {
    if (!globe) return;
    flight++;
    var cur = globe.pointOfView();
    pov = pov || { lat: cur.lat, lng: cur.lng, altitude: 2.2 };
    // On a phone the lesson panel covers the lower half, so lift the globe into the part still in view.
    if (tour.active && tour.phase !== 'find' && window.innerWidth <= 700) {
      var on = tour.i >= 0 && tour.steps[Math.min(tour.i, tour.steps.length - 1)].event;
      pov = { lat: Math.max(-60, (tour.phase === 'check' ? plat(on) : pov.lat) - 38), lng: tour.phase === 'check' ? plng(on) : pov.lng, altitude: 2.8 };
    }
    globe.pointOfView(pov, 1400);
  }

  // Turn the globe so a set of events is in view; if they are spread too wide, face the best match.
  var frameTimer = null;
  function frameEvents(list, first, beside) {
    if (!globe || !list.length || !$('story').hidden && !beside) return;
    var rad = Math.PI / 180;
    var vec = function (la, ln) { return [Math.cos(la * rad) * Math.cos(ln * rad), Math.cos(la * rad) * Math.sin(ln * rad), Math.sin(la * rad)]; };
    var angle = function (a, b) { return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / rad; };
    var pts = list.map(function (e) { return vec(plat(e), plng(e)); });
    var mid = [0, 1, 2].map(function (i) { return pts.reduce(function (t, p) { return t + p[i]; }, 0); });
    var len = Math.hypot(mid[0], mid[1], mid[2]) || 1; mid = mid.map(function (x) { return x / len; });
    var spread = Math.max.apply(null, pts.map(function (p) { return angle(mid, p); }));
    if (spread > 70) { mid = vec(plat(first), plng(first)); spread = 70; }
    var altitude = 0.7 + spread * 0.023;
    if (window.innerWidth <= 700) altitude = Math.min(3, altitude * 1.35);
    if (shelfUp()) altitude = Math.max(altitude, wholeEarth());
    flight++;
    globe.controls().autoRotate = false;
    var still = window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion();
    globe.pointOfView({ lat: Math.max(-80, Math.asin(mid[2]) / rad), lng: Math.atan2(mid[1], mid[0]) / rad, altitude: altitude }, still ? 0 : 900);
  }

  function openStory(id, opts) {
    if (state.borders == null && !tour.active) openTimeline(false);
    if(window.OAAtlas)window.OAAtlas.closeCluster(false);
    var e = events.find(function (x) { return x.id === id; });
    if (!e) return;
    opts = opts || {}; var recordPage = function () { location.href = 'events/' + encodeURIComponent(id) + '.html'; };
    if (TEXT_VIEW) { recordPage(); return; }   // from a personal story to the record page
    if (brief[id]) {
      rememberOpener();
      var wait = $('story');
      wait.classList.remove('is-static', 'gated'); wait.innerHTML = storyHead(e) + '<p class="notes" role="status">Loading this record…</p>';
      // The review date is not in the short list, and the buttons belong to the whole record.
      wait.querySelectorAll('.oa-provenance,.oa-provenance-note,.oa-story-actions').forEach(function (x) { x.remove(); });
      wait.setAttribute('data-story', e.id); wait.hidden = false; wait.scrollTop = 0; wait.focus();
      wait.querySelector('.close').addEventListener('click', closeStory);
      withRecords('story:' + id, [id], function () { if (!wait.hidden) openStory(id, opts); }, recordPage);
      return;
    }
    awaited = '';
    if (!tour.active && !state.quiet && !inSection(e) && !(opts && opts.keep)) {
      var sec = isGood(e) ? 'good' : isTheory(e) ? 'claims' : isCovert(e) ? 'covert' : isNow(e) && state.section === 'now' ? 'now' : '';
      if (state.section !== sec) { state.section = sec; state.covert = sec === 'covert'; syncControls(); renderLegend(); refreshColors(); update(); showTopics(false); }
    }
    if (!tour.active && state.from != null && endYear(e) != null && endYear(e) < state.from) {
      // Opening an older event moves the timeline back far enough to show it.
      state.from = null; syncTimeline(); update();
    }
    rememberOpener();
    var opening = state.event !== id && !tour.active;
    state.event = id; writeHash(opening); setMapped(); if(globe) setNodes(mapped); if(window.OAAtlas)window.OAAtlas.update(mapped,id);
    Object.keys(nodeCache).forEach(function (k) { nodeCache[k].classList.toggle('active', k === id); });
    if (window.OAIcons) window.OAIcons.setActive(id);
    kickLabelLoop();
    var el = $('story');
    el.classList.remove('is-static', 'gated');   // the built page's own text gives way to the full story
    if (e.content_warning && !acknowledged[id]) {
      el.innerHTML = storyHead(e) + '<div class="warning"><p><b>Content note.</b> This account describes killing and abuse in factual detail.</p>' +
        '<button type="button" id="ack">Continue reading</button></div>';
    } else {
      el.innerHTML = storyHtml(e) + shareButtons();
      if (window.OAEventWeb) window.OAEventWeb.draw(el);
    }
    el.setAttribute('data-story', e.id);
    if (opts.place) backToPlace(el, opts.place); placeOpen = null; placeTurn++;
    storyBorders(e, el); storyPlace(e, el); showArea(e);
    if (window.innerWidth <= 700) closeFilters();
    if (tour.active && window.innerWidth <= 700) $('tour').hidden = true;
    if (window.OAAtlasResearch) window.OAAtlasResearch.wayBack();
    el.hidden = false;
    el.scrollTop = 0;
    el.focus();
    var ack = $('ack');
    if (ack) ack.addEventListener('click', function () { acknowledged[id] = true; openStory(id, { noFly: true, place: opts.place, keep: opts.keep }); });
    el.querySelector('.close').addEventListener('click', closeStory);
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-go'), at = tour.active ? tour.steps.findIndex(function (s) { return s.event.id === id; }) : -1;
        if (at !== -1) { goTo(at); return; }   // "Earlier" and "Later" stay inside the lesson
        if (tour.active) endTour(); openStory(id, { place: opts.place, keep: opts.keep });
      });
    });
    bindLearning(e, el);
    var sb = el.querySelector('[data-share]');
    if (sb) sb.addEventListener('click', function () { share(e, sb); });
    var cb = el.querySelector('[data-card]');
    if (cb) cb.addEventListener('click', function () { openShareCard(eventCardData(e)); });
    bindPeople(el);
    // Sentence-level evidence loads after the story shows; the text reads the same without it.
    if (window.OAClaims && e.claim_evidence) window.OAClaims.enhance(e, el, { cited: cited, sourceRef: sourceRef });
    if (window.OAClaims && window.OAClaims.rate) window.OAClaims.rate(e, el, { ratedList: story.ratedList });
    if (!opts || !opts.noFly) flyTo(e);
  }

  /* ---------- Personal stories ---------- */
  function bindPeople(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-person]'), function (b) {
      b.addEventListener('click', function () { openPerson(b.getAttribute('data-person')); });
    });
  }
  function personHtml(p) {
    var evs = personEvents(p).map(function (id) { return events.find(function (x) { return x.id === id; }); }).filter(Boolean);
    var src = function (sid) { return sourceRef(p, sid); };
    var h = '<button type="button" class="icon close" aria-label="Close">&times;</button>';
    h += '<h2><span class="eyebrow">Personal story' + (evs[0] ? ' · ' + esc(evs[0].title) : '') + '</span>' + esc(p.name) + '</h2>';
    if (evs.length) h += '<p class="part-of">Part of ' + evs.map(function (x) { return '<button type="button" class="link" data-go="' + esc(x.id) + '">' + esc(x.title) + '</button>'; }).join(' · ') + '</p>';
    h += '<p class="meta">' + esc(p.role || '') + (p.life ? ' · ' + esc(p.life) : '') + '</p>';
    if (p.portrait && p.portrait.src) h += '<figure class="photo oa-person-portrait"><img src="' + esc(p.portrait.src) + '" alt="' + esc(p.portrait.alt || p.name) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><div hidden class="oa-portrait-unavailable">Archival image unavailable. Follow the source link below.</div><figcaption>' +
      (p.portrait.link ? '<a href="' + esc(p.portrait.link) + '" target="_blank" rel="noopener">' + esc(p.portrait.credit || 'Source') + '</a>' : esc(p.portrait.credit || '')) +
      (p.portrait.license_url?' · <a href="'+esc(p.portrait.license_url)+'" target="_blank" rel="noopener">'+esc(p.portrait.license)+'</a>':' · '+esc(p.portrait.license||'Rights information at source'))+'</figcaption></figure>';
    else h += '<div class="oa-portrait-unavailable"><strong>Portrait not yet cleared</strong><span>The archive has not established a suitable, rights-cleared image of this person.</span></div>';
    h += '<div class="oa-evidence-grid"><div><small>Evidence</small><b>'+esc(evidenceLabel[p.evidence_strength]||'Not assessed')+'</b></div><div><small>Editorial review</small><b>'+(p.status==='published'?'Published':'Under review')+'</b></div><div><small>Source citations</small><b>'+(p.sources||[]).length+'</b></div></div>';
    h += '<div class="oa-story-actions"><a href="people/'+esc(p.id)+'.html">Read the full profile ↗</a><a href="people/index.html">Human Cost</a></div>';
    if (p.status !== 'published') h += '<div class="banner">Draft under review. Facts and quotes are still being checked against the sources below.</div>';
    (p.story || []).forEach(function (para) { h += '<p class="person-para">' + cited(p, para) + '</p>'; });
    (p.quotes || []).filter(function (q) { return q.quote; }).forEach(function (q) {
      h += '<blockquote>“' + esc(q.quote) + '”<cite>' + esc(q.speaker || '') + (q.date ? ', ' + esc(q.date) : '') + src(q.source_id) + '</cite></blockquote>';
    });
    if (p.afterward) h += '<h3>Afterward</h3><p>' + esc(p.afterward) + '</p>';
    if (p.family_wishes || p.remembered_by) h += '<div class="remember"><b>How they are remembered</b><p>' + esc(p.family_wishes || p.remembered_by) + '</p></div>';
    var tl = (p.timeline || []).filter(function (t) { return t.text; });
    if (tl.length) h += '<h3>Key dates</h3><ol class="key-dates">' + tl.map(function (t) { return '<li><b>' + esc(t.date) + '</b> ' + esc(t.text) + src(t.source_id) + '</li>'; }).join('') + '</ol>';
    var others = evs.length ? peopleFor(evs[0].id).filter(function (x) { return x.id !== p.id; }) : [];
    if (others.length) h += '<h3>More personal stories</h3><div class="people-grid">' + others.map(personCard).join('') + '</div>';
    h += '<h3>Sources and references</h3><ol class="oa-source-cards">' + (p.sources || []).map(function (s) {
      return '<li id="src-' + esc(p.id) + '-' + esc(s.id) + '"><a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.title) + '</a>, ' + esc(s.publisher || '') + '. <span class="notes">' + esc(TIER_NAMES[s.tier] || '') + '</span></li>';
    }).join('') + '</ol>';
    h += '<div class="story-nav"><button type="button" data-card="1">Share card</button><button type="button" data-cite-title="' + esc(p.name) + '" data-cite-path="people/' + esc(p.id) + '.html" data-cite-date="' + esc((p.changelog || []).map(function (c) { return c.date || ''; }).sort().pop() || '') + '">Cite this page</button></div>';
    h += '<p class="notes">' + (p.last_checked ? 'Last checked ' + esc(p.last_checked) + '. ' : '') +
      '<a href="' + reportUrl(p.name, 'people/' + p.id + '.html') + '" rel="noopener" target="_blank">Report a mistake</a></p>';
    return h;
  }
  function openPerson(id, opts) {
    var p = people.find(function (x) { return x.id === id; });
    if (!p) return;
    var ev = events.find(function (x) { return x.id === personEvents(p)[0]; });
    rememberOpener();
    var opening = state.person !== id && !tour.active;
    state.person = id; state.event = ''; writeHash(opening);
    if (window.OAIcons) window.OAIcons.setActive(ev ? ev.id : null);
    var el = $('story');
    if (window.OA_READ === id) acknowledged['p:' + id] = true;   // they pressed Continue before the scripts arrived
    el.classList.remove('is-static', 'gated');
    if (p.content_warning && !acknowledged['p:' + id]) {
      el.innerHTML = '<button type="button" class="icon close" aria-label="Close">&times;</button><div class="warning"><h2>' + esc(p.name) + '</h2><p>This story describes violence and loss.</p><button type="button" id="ack">Continue reading</button></div>';
    } else el.innerHTML = personHtml(p);
    el.setAttribute('data-story', 'person:' + id);
    if (window.innerWidth <= 700) closeFilters();
    el.hidden = false; el.scrollTop = 0; el.focus();
    var ack = $('ack');
    if (ack) ack.addEventListener('click', function () { acknowledged['p:' + id] = true; openPerson(id, { noFly: true }); });
    el.querySelector('.close').addEventListener('click', function () { state.person = ''; closeStory(); });
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { state.person = ''; openStory(b.getAttribute('data-go')); }); });
    bindPeople(el);
    var cb = el.querySelector('[data-card]');
    if (cb) cb.addEventListener('click', function () { openShareCard(personCardData(p, ev)); });
    if ((!opts || !opts.noFly) && (p.location || ev)) flyTo(p.location && typeof p.location.lat === 'number' ? { location: p.location } : ev);
  }

  /* ---------- Share cards (image for social media) ---------- */
  function personCardData(p, ev) {
    var at = p.location && typeof p.location.lat === 'number' ? p.location : ev && ev.location, facts = [];
    if (ev) facts.push(['Part of', ev.title.split(': ')[0]]);
    facts.push(['Sources', String((p.sources || []).length)]);
    return { id: p.id, url: siteBase() + 'people/' + p.id + '.html', title: p.name, when: '', kicker: 'Personal story' + (p.status === 'published' ? '' : ' · Draft'),
      meta: [p.role, p.life].filter(Boolean).join(' · '), color: ev ? (typeInfo[ev.type.primary] || {}).color || '#e0a458' : '#e0a458', text: p.summary || (p.story || [])[0] || '',
      facts: facts, sources: sourceNames(p), credit: p.portrait && [String(p.portrait.credit || '').replace(/\s*\(cropped source image\)/i, ''), p.portrait.license].filter(Boolean).join(', '), place: at ? { lat: at.lat, lng: at.lng } : null };
  }
  function openShareCard(d) { if (window.OACards) window.OACards.open(d); }

  /* ---------- On this day ---------- */
  function onThisDay(now) {
    var md = function (d) { return ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var days = {}, out = [];
    for (var k = -3; k <= 3; k++) { var d = new Date(now); d.setDate(d.getDate() + k); days[md(d)] = k; }
    var add = function (e, date, text) { var m = String(date || '').match(/^(\d{4})-(\d\d-\d\d)/); if (m && days[m[2]] != null) out.push({ e: e, year: parseInt(m[1], 10), text: text, off: days[m[2]], md: m[2] }); };
    events.filter(function (e) { return !isTheory(e) || state.covert; }).forEach(function (e) {
      add(e, e.date.start, 'Began: ' + e.title); if (e.date.end !== e.date.start) add(e, e.date.end, 'Ended: ' + e.title);
      (e.timeline || []).forEach(function (t) { add(e, t.date, t.event); });
      (e.declassified || []).forEach(function (t) { add(e, t.date, t.what); });
    });
    var seen = {};
    out = out.filter(function (x) { var k = x.e.id + x.year + x.text; if (seen[k]) return false; seen[k] = 1; return true; });
    var exact = out.filter(function (x) { return x.off === 0; });
    var list = exact.length ? exact : out;
    list.exact = !!exact.length;
    return list.sort(function (a, b) { return a.year - b.year; });
  }
  function setupOnThisDay() {
    var now = new Date(), items = onThisDay(now);
    var label = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    var fmtMd = function (m) { var d = new Date(2000, parseInt(m.slice(0, 2), 10) - 1, parseInt(m.slice(3), 10)); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
    var title = items.exact || !items.length ? 'On this day, ' + label : 'This week in history';
    var b = document.createElement('button'); b.type = 'button'; b.id = 'otd-btn'; b.className = 'otd-btn';b.setAttribute('aria-controls','otd');b.setAttribute('aria-expanded','false');
    b.innerHTML = '<span class="btn-ico ico-clock" aria-hidden="true"></span>On this day · ' + esc(label) + (items.length ? ' <b>' + items.length + '</b>' : '');
    if (!items.exact && items.length) b.innerHTML = '<span class="btn-ico ico-clock" aria-hidden="true"></span>This week in history <b>' + items.length + '</b>';
    ($('discover-otd') || document.body).appendChild(b);
    var panel = document.createElement('div'); panel.id = 'otd'; panel.className = 'otd'; panel.hidden = true;
    panel.innerHTML = '<div class="otd-head"><b>' + esc(title) + '</b><button type="button" class="icon" data-close aria-label="Close">&times;</button></div>' +
      (items.length ? '<ol>' + items.map(function (x) {
        return '<li><button type="button" data-go="' + esc(x.e.id) + '"><span class="yr">' + x.year + (items.exact ? '' : '<small>' + esc(fmtMd(x.md)) + '</small>') + '</span><span><b>' + esc(x.e.title) + '</b><br>' + esc(x.text) + '</span></button></li>';
      }).join('') + '</ol><div class="otd-footer"><button type="button" class="primary otd-share" data-share-day>'+(items.exact?'Share today\'s story':'Share this week\'s story')+'</button></div>' : '<p class="notes">No dated events on the map fall on this day yet. Check back tomorrow.</p>');
    document.body.appendChild(panel);
    b.addEventListener('click', function () { panel.hidden = !panel.hidden; if (!panel.hidden) { discover(''); panel.querySelector('[data-close]').focus({ preventScroll: true }); }b.setAttribute('aria-expanded',String(!panel.hidden)); });
    panel.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close]')) { panel.hidden = true;b.setAttribute('aria-expanded','false');$('discover-journeys').focus({preventScroll:true});return; }
      if (ev.target.closest('[data-share-day]')) {
        // One post a day: a share card for today's top story, labelled with the date.
        var x = items[0], d = eventCardData(x.e);
        d.kicker = (items.exact ? 'On this day, ' + label : 'This week in history') + ' · ' + x.year;
        openShareCard(d); return;
      }
      var g = ev.target.closest('[data-go]'); if (g) { if (window.innerWidth <= 700){panel.hidden=true;b.setAttribute('aria-expanded','false');}openStory(g.getAttribute('data-go')); }
    });
  }
  function closeStory() {
    var read = state.event || state.person, place = placeOpen; placeOpen = null; placeTurn++;
    var wasOpen = !$('story').hidden;
    awaited = '';
    $('story').hidden = true;
    if (state.person) { state.person = ''; }
    if (wasOpen && read && !tour.active && !(window.OAMotion && window.OAMotion.here())) flyOut();   // opened from close to the ground: stay there
    if (tour.active) $('tour').hidden = false;
    state.event = ''; showArea(null); writeHash(); setMapped(); if(globe)setNodes(mapped); if(window.OAAtlas)window.OAAtlas.update(mapped,'',totals);
    Object.keys(nodeCache).forEach(function (k) { nodeCache[k].classList.remove('active'); });
    if (window.OAIcons) window.OAIcons.setActive(null);
    if (wasOpen) returnFocus();
    if (wasOpen && !place && window.OAAtlasResearch) window.OAAtlasResearch.back();   // on a phone the record had taken the place of the list
  }

  /* ---------- Timeline ---------- */
  // Readers drag the two handles themselves. Beneath the track, era bands lay out the whole span of history
  // (antiquity to today); each band is sized by the slider scale, so recent decades get more room. Click a band
  // to show that era. Positions run 0..1000.
  var BINS = 48, TL_MAX = 1000;
  var ERAS = [
    { es: ['Antigüedad', 'Antigüedad', 'Ant.'], name: 'Ancient', short: 'Ancient', tight: 'Anc.', to: 499, w: 1 },
    { es: ['Edad Media', 'Edad Media', 'E. Media'], name: 'Medieval', short: 'Medieval', tight: 'Med.', from: 500, to: 1499, w: 1.1 },
    { es: ['Edad Moderna (1500–1799)', '1500–1799', '1500+'], name: 'Early modern (1500–1799)', short: '1500–1799', tight: '1500+', from: 1500, to: 1799, w: 1.4 },
    { es: ['El siglo XIX', 'Siglo XIX', 'S. XIX'], name: 'The 1800s', short: '1800s', from: 1800, to: 1899, w: 1.6 },
    { es: ['Guerras mundiales (1900–1945)', 'Guerras mundiales', '1900–45'], name: 'World wars (1900–1945)', short: 'World wars', tight: '1900–45', from: 1900, to: 1945, w: 1.8 },
    { es: ['Guerra Fría (1946–1991)', 'Guerra Fría', '1946–91'], name: 'Cold War (1946–1991)', short: 'Cold War', tight: 'Cold War', from: 1946, to: 1991, w: 2 },
    { es: ['Desde 1992', 'Desde 1992', '1992+'], name: 'Since 1992', short: 'Since 1992', tight: '1992+', from: 1992, w: 2.2 }
  ];
  function eraName(er, i) { return es() ? er.es[i] : [er.name, er.short, er.tight || er.short][i]; }   // name stays the key atlas-research.js knows it by
  var tlStops = null, liveEras = [];
  function buildStops() {
    // Keep only eras that overlap the data, and size each band by its weight.
    liveEras = ERAS.filter(function (er) { return (er.to == null || er.to >= yearMin) && (er.from == null || er.from <= yearMax); });
    var total = liveEras.reduce(function (a, er) { return a + er.w; }, 0), pos = 0;
    tlStops = [[0, yearMin]];
    liveEras.forEach(function (er, i) {
      pos += er.w / total * TL_MAX;
      var end = i === liveEras.length - 1 ? yearMax : er.to + 1;
      er.p0 = tlStops[tlStops.length - 1][0]; er.p1 = pos;
      tlStops.push([pos, end]);
    });
    tlStops[tlStops.length - 1][0] = TL_MAX;
  }
  function posToYear(p) {
    for (var i = 1; i < tlStops.length; i++) {
      var a = tlStops[i - 1], b = tlStops[i];
      if (p <= b[0]) return Math.round(a[1] + (b[1] - a[1]) * (p - a[0]) / ((b[0] - a[0]) || 1));
    }
    return yearMax;
  }
  function yearToPos(y) {
    if (y <= yearMin) return 0;
    for (var i = 1; i < tlStops.length; i++) {
      var a = tlStops[i - 1], b = tlStops[i];
      if (y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) || 1);
    }
    return TL_MAX;
  }
  function fmtYear(y) { return y < 0 ? (-y) + L(' BCE', ' a. C.') : String(y); }
  function binOf(y) { return Math.min(BINS - 1, Math.max(0, Math.floor(yearToPos(y) / TL_MAX * BINS))); }
  function setRange(from, to) {
    state.from = from == null || from <= yearMin ? null : from;
    state.to = to == null || to >= yearMax ? null : to;
    if (state.quiet) state.totals = 'on'; state.quiet = false; syncTimeline(); update();
  }
  function setupTimeline() {
    buildStops();
    if (es()) { document.querySelector('#timeline .shelf-h').textContent = 'Elige un período'; $('t-all').textContent = 'Todos los años'; $('t-next').textContent = 'Siguiente: elige un lugar'; $('t-eras').setAttribute('aria-label', 'Épocas: elige una para mostrarla'); }
    [$('t-from'), $('t-to')].forEach(function (r) { r.min = 0; r.max = TL_MAX; r.step = 1; });
    var onInput = function () {
      var pa = parseInt($('t-from').value, 10), pb = parseInt($('t-to').value, 10);
      if (pa > pb) { if (this === $('t-from')) { pa = pb; $('t-from').value = pa; } else { pb = pa; $('t-to').value = pb; } }
      var a = posToYear(pa), b = posToYear(pb);
      state.from = a <= yearMin ? null : a;
      state.to = b >= yearMax ? null : b;
      if (state.quiet) state.totals = 'on'; state.quiet = false; syncSel(); update();
    };
    $('t-from').addEventListener('input', onInput);
    $('t-to').addEventListener('input', onInput);
    // The list and the Layers panel end where the timeline begins, however tall it is.
    if (window.ResizeObserver) { new ResizeObserver(timelineRoom).observe($('timeline')); var fit = 0, grown = new ResizeObserver(function () { clearTimeout(fit); if (shelfUp()) fit = setTimeout(shelfMoved, 60); }); grown.observe($('discover')); grown.observe($('timeline')); }   // the Earth keeps fitting above the shelf as its contents arrive
    // With reduced motion the timeline still moves through a transition of a hundredth of a millisecond, so on a slow device it arrives after the event.
    $('timeline').addEventListener('transitionend', timelineRoom);
    window.addEventListener('resize', function () { timelineRoom(); setTimeout(timelineRoom, 200); }); timelineRoom();  // the width rules can apply a moment after the event
    $('t-eras').innerHTML = liveEras.map(function (er, i) {
      return '<button type="button" data-i="' + i + '" style="left:' + (er.p0 / 10) + '%;width:' + ((er.p1 - er.p0) / 10) + '%" title="' + esc(eraName(er, 0)) + '" aria-label="' + esc(eraName(er, 0)) + '"><span class="era-full">' + esc(eraName(er, 1)) + '</span><span class="era-tight">' + esc(eraName(er, 2)) + '</span><small></small></button>';
    }).join('');
    $('t-eras').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-i]'); if (!b) return;
      var er = liveEras[+b.getAttribute('data-i')];
      setRange(er.from == null ? null : er.from, er.to == null ? null : er.to);
    });
    $('t-all').addEventListener('click', function () { setRange(null, null); });
    $('t-next').addEventListener('click', function () { picked = true; discover('narrow'); });
  }
  function syncSel() {
    var f = state.from != null ? yearToPos(state.from) : 0, t = state.to != null ? yearToPos(state.to) : TL_MAX;
    $('t-sel').style.left = (f / 10) + '%'; $('t-sel').style.width = ((t - f) / 10) + '%';
    var fy = state.from != null ? state.from : yearMin, ty = state.to != null ? state.to : yearMax;
    Array.prototype.forEach.call(document.querySelectorAll('#t-eras button'), function (b) {
      var er = liveEras[+b.getAttribute('data-i')], ef = er.from == null ? yearMin : er.from, et = er.to == null ? yearMax : er.to;
      b.classList.toggle('on', ef >= fy && et <= ty && (state.from != null || state.to != null));
      b.classList.toggle('part', !(ef >= fy && et <= ty) && et >= fy && ef <= ty);
    });
    $('t-all').hidden = state.from == null && state.to == null;
  }
  // How many records every era holds, with the other choices in force.
  function eraCounts() {
    var r = state.quiet ? researchHost.whole() : result();
    Array.prototype.forEach.call(document.querySelectorAll('#t-eras button'), function (b) { var er = liveEras[+b.getAttribute('data-i')], n = r.period(er.from == null ? null : er.from, er.to == null ? null : er.to); b.lastChild.textContent = n; b.setAttribute('aria-label', eraName(er, 0) + ', ' + n + ' ' + L('records', 'registros')); });
    $('t-next').hidden = state.from == null && state.to == null;
  }
  function syncTimeline() {
    if (!tlStops) return;
    $('t-from').value = state.from != null ? yearToPos(state.from) : 0;
    $('t-to').value = state.to != null ? yearToPos(state.to) : TL_MAX;
    syncSel();
    $('timeline').classList.remove('is-loading');
  }
  function renderHistogram() {
    var counts = new Array(BINS).fill(0), on = new Array(BINS).fill(false);
    var shownIds = {};
    shown.forEach(function (e) { shownIds[e.id] = 1; });
    var pool = events.filter(inSection);
    pool.forEach(function (e) {
      var a = startYear(e), b = endYear(e);
      if (a == null) return;
      var lo = binOf(state.from != null ? state.from : yearMin), hi = binOf(state.to != null ? state.to : yearMax);
      for (var i = binOf(a); i <= binOf(b); i++) { counts[i]++; if (shownIds[e.id] && i >= lo && i <= hi) on[i] = true; }
    });
    var cur = {};
    var te = tourEventId && events.find(function (e) { return e.id === tourEventId; });
    if (te && startYear(te) != null) for (var j = binOf(startYear(te)); j <= binOf(endYear(te)); j++) cur[j] = true;
    var max = Math.max.apply(null, counts) || 1;
    $('histogram').innerHTML = counts.map(function (c, i) {
      return '<div' + (cur[i] ? ' class="cur"' : on[i] ? ' class="on"' : '') + ' style="height:' + Math.round(c / max * 100) + '%"></div>';
    }).join('');
    $('t-from-label').textContent = fmtYear(state.from != null ? state.from : yearMin);
    $('t-to-label').textContent = fmtYear(state.to != null ? state.to : yearMax);
    $('t-count').textContent = shown.length + ' of ' + pool.length + ' events';
    syncSel();
  }

  /* ---------- About ---------- */
  function setupAbout() {
    var open = function () { $('about').hidden = false; $('about-start').focus(); };
    var close = function () { $('about').hidden = true; try { localStorage.setItem('oa-seen-about', '1'); } catch (e) {} };
    $('open-about').addEventListener('click', open);
    $('about-start').addEventListener('click', close);
    $('about').addEventListener('click', function (ev) { if (ev.target === $('about')) close(); });
    // What a clean Earth is for, in one line. The stylesheet shows it only while the map is empty and nothing is open.
    var hint = document.createElement('div');
    hint.className = 'first-hint';
    hint.innerHTML = '<span><b>' + esc(L('Open a subject to begin', 'Abre un tema para empezar')) + '</b>' + esc(L('Choose Now, History, Secrets Exposed and more. You can also turn the Earth and press a country.', 'Elige Ahora, Historia, Secretos revelados y más. También puedes girar la Tierra y pulsar un país.')) + '</span><button type="button" class="primary" data-hint="subjects">' + esc(L('Open the subjects', 'Abrir los temas')) + '</button><button type="button" data-hint="records" aria-controls="filters"></button><i aria-hidden="true"></i>';
    document.body.appendChild(hint);
    hint.querySelector('[data-hint=records]').addEventListener('click', function () { openResearch('records'); });
    hint.querySelector('[data-hint=subjects]').addEventListener('click', function () { discover('subject'); $('discover-subject').focus({ preventScroll: true }); });
    // The arrow of the tip stands over the button it speaks of, however wide the menu is.
    var aim = function () { var b = $('discover-subject').getBoundingClientRect(), t = hint.getBoundingClientRect(); if (t.width) hint.style.setProperty('--aim', Math.max(22, Math.min(t.width - 22, b.left + b.width / 2 - t.left)) + 'px'); };
    if (window.ResizeObserver) new ResizeObserver(aim).observe(hint); window.addEventListener('resize', aim);
    return close;
  }
  function refreshColors() {
    if (globe) setNodes(mapped);
  }

  /* ---------- Topic cards (Covert & theories) ---------- */
  var TOPIC_GROUPS = [
    ['Corporate Cover-ups', function (e) { return !isTheory(e) && (e.corporate || /tobacco/i.test(e.id)); }],
    ['Political Cover-ups', function (e) { return !isTheory(e) && (e.type.primary === 'concealment' || /iran-contra/i.test(e.id)); }],
    ['Documented Secret Programs', function (e) { return !isTheory(e) && e.type.primary === 'covert-program'; }],
    ['Human Experimentation', function (e) { return !isTheory(e) && e.type.primary === 'human-experimentation'; }],
    ['Covert Interventions Abroad', function (e) { return !isTheory(e) && e.type.primary === 'covert-intervention'; }],
    ['Other Documented Cases', function (e) { return !isTheory(e); }],
    ['Unproven Theories', function (e) { return e.evidence_strength === 'unproven'; }],
    ['Disproven Theories', function (e) { return e.evidence_strength === 'disproven'; }]
  ];
  // Featured files (the editor, Dec 17). Matched on id or title so new entries slot in by name.
  // Six declassified files, then three disproven theories, so readers see real secrets beside myths.
  var FEATURED = [[/mkultra/i], [/cointelpro/i], [/northwoods/i], [/tonkin/i], [/ajax/i], [/prism/i, /nsa-mass/i], [/moon-landing/i], [/nine-eleven-inside-job/i], [/rothschild/i]];
  function featuredList(pool) {
    var out = [];
    FEATURED.forEach(function (slot) {
      for (var i = 0; i < slot.length; i++) {
        var hit = pool.find(function (e) { return out.indexOf(e) === -1 && slot[i].test(e.id + ' ' + e.title); });
        if (hit) { out.push(hit); return; }
      }
    });
    return out;
  }
  function revealedYear(e) {
    var d = (e.declassified || []).map(function (x) { return yearOf(x.date); }).filter(function (y) { return y != null; }).sort();
    return d[0] || null;
  }
  function fileCard(e) {
    var c = markerColor(e), m = (media[e.id] || [])[0], rv = revealedYear(e);
    return '<article class="lesson-card file-card" style="--c:' + c + '">' +
      '<div class="lesson-art"><span class="lesson-glyph">' + glyph(e) + '</span>' +
      (m ? '<img src="' + esc(m.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
      '<span class="file-badge badge ' + esc(e.evidence_strength) + '">' + esc(evidenceLabel[e.evidence_strength] || e.evidence_strength) + '</span></div>' +
      '<div class="lesson-info"><span class="eyebrow">' + esc((typeInfo[e.type.primary] || {}).label || '') + ' · ' + esc(e.date.display) + '</span>' +
      '<h3>' + esc(e.title) + '</h3><p class="record-teaser" title="'+esc(teaser(e))+'">' + esc(teaser(e)) + '</p>' +
      (rv ? '<p class="chapters">Came to light: ' + rv + '</p>' : '') +
      '<button type="button" class="primary" data-go="' + esc(e.id) + '">' + (isTheory(e) ? 'Check the claim' : 'Open the file') + '</button></div></article>';
  }
  function lastUpdate(e) {
    var u = ((e.current && e.current.updates) || []).map(function (x) { return x.date || ''; }).sort();
    return u[u.length - 1] || (e.current && e.current.as_of) || '';
  }
  function topicGroups() {
    if (state.section === 'good') {
      return [['Justice, redress & accountability', function(e){return ['redress-apology','justice-accountability'].indexOf(e.type.primary)!==-1;}],
        ['Civil rights & reform',function(e){return e.type.primary==='rights-law';}],
        ['Human progress',function(){return true;}]];
    }
    if (state.section === 'now') {
      return [['Before the Courts', function (e) { return e.current.status === 'in-court' || (e.court || []).length; }],
        ['Ongoing', function (e) { return e.current.status === 'ongoing'; }],
        ['Recent', function () { return true; }]];
    }
    return TOPIC_GROUPS;
  }
  function cardBadge(e) {
    if (state.section === 'now') return '<span class="badge now">' + esc(NOW_STATUS[e.current.status] || e.current.status) + (lastUpdate(e) ? ' · ' + esc(lastUpdate(e)) : '') + '</span>';
    if (state.section === 'good') return '';
    return '<span class="badge ' + esc(e.evidence_strength) + '">' + esc(evidenceLabel[e.evidence_strength] || e.evidence_strength) + '</span>';
  }
  function compactCard(e) {
    var rv = revealedYear(e);
    var nk = events.filter(function (x) { return x.parent === e.id; }).length;
    return '<button type="button" class="topic-card" data-go="' + esc(e.id) + '" style="--c:' + markerColor(e) + '">' +
      '<span class="card-top"><span class="card-glyph">' + glyph(e) + '</span>' + cardBadge(e) + '</span>' +
      '<b>' + esc(e.title) + '</b><span class="yrs">' + esc(e.date.display) + (rv && state.section === 'covert' ? ' · came to light ' + rv : '') + '</span>' +
      '<span class="teaser" title="'+esc(teaser(e))+'">' + esc(teaser(e)) + '</span>' + (nk ? '<span class="deeper">' + nk + ' incidents inside</span>' : '') + '</button>';
  }
  function groupHtml(title, list, featured) {
    return '<section class="topic-group' + (featured ? ' featured' : '') + '"><h3>' + esc(title) + ' <small>' + list.length + '</small></h3><div class="topic-grid">' +
      list.map(compactCard).join('') + '</div></section>';
  }
  function renderTopics() {
    var pool = events.filter(matches);
    var used = {};
    var groups = topicGroups();
    if (!state.section) {
      groups = TYPES.filter(function (t) { return GOOD_TYPES.indexOf(t[0]) === -1; }).map(function (t) { return [t[1], function (e) { return e.type.primary === t[0]; }]; })
        .concat([['Other', function () { return true; }]]);
    }
    var feat = state.section === 'covert' ? featuredList(pool.filter(function(e){return !isTheory(e);})) : [];
    feat.forEach(function (e) { used[e.id] = 1; });
    var byDate = state.section === 'now';
    var html = groups.map(function (g) {
      var list = pool.filter(function (e) { return !used[e.id] && !e.parent && g[1](e); });
      list.forEach(function (e) { used[e.id] = 1; });
      if (!list.length) return '';
      if (byDate) list.sort(function (a, b) { return lastUpdate(b).localeCompare(lastUpdate(a)); });
      else list.sort(function (a, b) { return (startYear(a) || 0) - (startYear(b) || 0); });
      return groupHtml(g[0], list);
    }).join('');
    if (feat.length) html = groupHtml('Featured Files', feat, true) + html;
    $('topics-body').innerHTML = html || '<p class="notes">No topics match the current filters.</p>';
  }
  // A link straight to one story opens the tab that story belongs to.
  function fitSectionToEvent() {
    if (!state.event || state.quiet || (state.section && state.section !== 'covert')) return;
    var e = events.find(function (x) { return x.id === state.event; }); if (!e) return;
    if (isGood(e)) state.section = 'good'; else if (isTheory(e)) state.section = 'claims'; else if (isCovert(e)) state.section = 'covert';
    state.covert = state.section === 'covert';
  }
  function setSection(sec) {
    picked = true; startFrom({ section: sec });   // a collection starts clean: Theia's question and the last filters are dropped
    discover('narrow');
  }
  function showTopics(open) {
    var on = true;
    if (on) {
      var cfg = SECTIONS[state.section] || FACTS_CFG;
      $('topics-eyebrow').textContent = cfg.eyebrow; $('topics-title').textContent = cfg.title; $('topics-sub').textContent = cfg.sub;
      $('topics').setAttribute('data-section', state.section || 'facts');
    }
    $('topics').hidden = !(on && open);
    $('topics-open').hidden = !(on && !open);
    if (open) discover('');
    if (on && open) renderTopics();
  }
  function setupTopics() {
    $('topics-body').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-go]'); if (!b) return;
      if (window.innerWidth <= 700) showTopics(false);
      openStory(b.getAttribute('data-go'));
    });
    var hovered = null;
    $('topics-body').addEventListener('mouseover', function (ev) {
      var b = ev.target.closest('[data-go]'), e = b && events.find(function (x) { return x.id === b.getAttribute('data-go'); });
      var obj = e ? iconCache[iconKey(e)] : null;
      if (obj === hovered) return;
      if (hovered && window.OAIcons) window.OAIcons.setHover(hovered, false);
      hovered = obj; if (hovered && window.OAIcons) window.OAIcons.setHover(hovered, true);
    });
    $('topics-body').addEventListener('mouseleave', function () { if (hovered && window.OAIcons) window.OAIcons.setHover(hovered, false); hovered = null; });
    $('topics-close').addEventListener('click', function () { showTopics(false); });
    $('topics-open').addEventListener('click', function () { closeFilters(false); showTopics(true); $('topics-close').focus({ preventScroll: true }); });
  }

  /* ---------- Places ---------- */
  function ringContains(ring, x, y) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  // The outline's outer edges are looked at first: most places are ruled out without following a single border.
  function boxOf(f) {
    if (f._box) return f._box;
    var g = f.geometry, polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    return f._box = polys.map(function (poly) { var b = [180, 90, -180, -90]; poly[0].forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return { box: b, poly: poly }; });
  }
  function featureContains(f, lng, lat) {
    return boxOf(f).some(function (x) {
      var b = x.box, poly = x.poly; if (lng < b[0] || lng > b[2] || lat < b[1] || lat > b[3]) return false;
      if (!ringContains(poly[0], lng, lat)) return false;
      for (var k = 1; k < poly.length; k++) if (ringContains(poly[k], lng, lat)) return false;
      return true;
    });
  }
  function countryName(f) { var n = f.properties.name; return places.aliases[n] || n; }
  function assignPlaces() {
    if (!placeFeatures) return;
    events.forEach(function (e) {
      var lat = e.location.lat, lng = e.location.lng;
      var st = placeFeatures.states.find(function (f) { return featureContains(f, lng, lat); });
      e._state = st ? st.properties.name : '';
    });
    refreshFacts(['usstate']); placeRows = null; standing.clear(); answering.clear(); syncControls();
    update();
  }
  // Which records stand in a place, worked out the first time the place is opened and kept.
  var standing = new Map(), answering = new Map();
  function kept(map, f, make) { if (!map.has(f)) map.set(f, make()); return map.get(f); }
  function eventsIn(f) {
    if (f.properties.kind === 'state') return kept(standing, f, function () { return events.filter(function (e) { return e._state === f.properties.name; }); });
    var name = countryName(f);
    return kept(standing, f, function () { return events.filter(function (e) { return countries(e).indexOf(name) !== -1 || featureContains(f, e.location.lng, e.location.lat); }); });
  }
  function eventsBy(f) {
    if (f.properties.kind === 'state') return [];
    var name = countryName(f);
    return kept(answering, f, function () { return events.filter(function (e) { return parties(e).indexOf(name) !== -1; }); });
  }
  function eventButtons(list) {
    return '<ul class="place-events">' + list.slice().sort(function (a, b) { return (startYear(a) || 0) - (startYear(b) || 0); }).map(function (e) {
      return '<li><button type="button" data-go="' + esc(e.id) + '">' + esc(e.title) + ' <small>' + esc(e.date.display) + '</small></button></li>';
    }).join('') + '</ul>';
  }
  function slug(n) { return String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  // The country histories are a large file that only a place panel shows, so they load after the globe, or when a place is opened.
  var historyLoad = null;
  function loadHistory() {
    return historyLoad = historyLoad || getJson('data/history.json').then(function (d) { countryHistory = d.countries || {}; stateHistory = d.us_states || {}; }).catch(function () { historyLoad = null; });
  }
  function placeHistory(name, isState) {
    var hist = isState ? stateHistory[name] : countryHistory[name], h = '';
    if (hist && hist.turning_points && hist.turning_points.length) {
      var hs = {}; (hist.sources || []).forEach(function (s, i) { hs[s.id] = { n: i + 1, s: s }; });
      h += '<h3>General history</h3><ol class="place-history">' + hist.turning_points.map(function (t) {
        var src = hs[t.source];
        return '<li><span class="ph-year">' + esc(t.year) + '</span><b>' + esc(t.title) + '</b><p>' + esc(t.text) +
          (src ? ' <a class="theia-cite" href="' + esc(src.s.url) + '" target="_blank" rel="noopener" title="' + esc(src.s.title + ', ' + src.s.publisher) + '">[' + src.n + ']</a>' : '') + '</p>' +
          (t.event ? '<button type="button" data-go="' + esc(t.event) + '">' + esc(L('Read the entry', 'Leer el registro')) + '</button>' : '') + '</li>';
      }).join('') + '</ol>';
      h += '<p class="notes"><a href="history/' + (isState ? 'us-' : '') + esc(slug(name)) + '.html">Full history page for ' + esc(name) + '</a></p>';
    }
    return h;
  }
  /* A country or state profile. The heading and overview come from the light records already here, so they open at once.
     Each other tab asks for its own data the first time it is opened (atlas-country.js), and an answer that arrives after
     the reader has moved to another place or tab is dropped. */
  var PLACE_TABS = [['overview', 'Overview', 'Resumen'], ['records', 'Records', 'Registros'], ['history', 'History', 'Historia'], ['links', 'Connections', 'Conexiones'], ['journeys', 'Exhibits', 'Exposiciones'], ['land', 'Geography', 'Geografía']];
  var placeOpen = null, placeTurn = 0;   // {f, name, isState, tab}
  function placeRecords(f) {
    var here = eventsIn(f), by = eventsBy(f), split = function (list) { return { records: list.filter(function (e) { return !isGood(e) && !isTheory(e); }), good: list.filter(isGood), claims: list.filter(function (e) { return !isGood(e) && isTheory(e); }) }; };
    var a = split(here), b = split(by), there = new Set(a.records);
    return { here: a.records, good: a.good, claims: a.claims, by: b.records, elsewhere: b.records.filter(function (e) { return !there.has(e); }) };
  }
  function placeOverview(p) {
    var r = p.records, info = p.info, ys = r.here.map(startYear).filter(function (y) { return y != null; }), h = '';
    var tally = function (n, one, many, tab) { return n ? '<li><button type="button" data-place-tab="' + tab + '"><b>' + n + '</b> <span>' + esc(n === 1 ? one : many) + '</span></button></li>' : ''; };
    if (p.isState) h += '<p class="place-links"><button type="button" id="place-us-history">' + esc(L('U.S. general history', 'Historia general de EE. UU.')) + '</button> <a href="history/united-states.html">' + esc(L('Full U.S. history page', 'Página completa de historia de EE. UU.')) + '</a></p>';
    if (info && (info.capital || info.statehood)) h += '<dl class="place-facts">' + (info.capital ? '<dt>Capital</dt><dd>' + esc(info.capital) + '</dd>' : '') + (info.statehood ? '<dt>' + esc(L('Statehood', 'Estado de la Unión desde')) + '</dt><dd>' + esc(info.statehood) + '</dd>' : '') + '</dl>';
    if (info && info.summary && !info.statehood) h += '<p>' + esc(info.summary) + '</p>';
    h += '<ul class="place-tally">' + tally(r.here.length, L('record happened here', 'registro ocurrió aquí'), L('records happened here', 'registros ocurrieron aquí'), 'records') +
      tally(r.by.length, L('record names it as responsible', 'registro lo señala como responsable'), L('records name it as responsible', 'registros lo señalan como responsable'), 'records') +
      tally(r.good.length, L('act of humanity here', 'acto de humanidad aquí'), L('acts of humanity here', 'actos de humanidad aquí'), 'records') +
      tally(r.claims.length, L('claim checked here', 'afirmación comprobada aquí'), L('claims checked here', 'afirmaciones comprobadas aquí'), 'records') + '</ul>';
    if (!r.here.length && !r.by.length && !r.good.length && !r.claims.length) h += '<p class="notes">' + esc(L('No records in the archive are located here yet. That says how far the archive has come, not that nothing happened.', 'Aún no hay registros del archivo situados aquí. Eso dice hasta dónde ha llegado el archivo, no que no ocurriera nada.')) + '</p>';
    if (ys.length) h += '<p class="place-span">' + esc(ys.length === 1 ? L('It began in ', 'Comenzó en ') + fmtYear(ys[0]) + '.' : L('They began between ', 'Comenzaron entre ') + fmtYear(Math.min.apply(null, ys)) + L(' and ', ' y ') + fmtYear(Math.max.apply(null, ys)) + '.') + '</p>';
    var kinds = {}; r.here.forEach(function (e) { kinds[e.type.primary] = (kinds[e.type.primary] || 0) + 1; });
    var top = Object.keys(kinds).sort(function (a, b) { return kinds[b] - kinds[a]; }).slice(0, 4);
    if (top.length) h += '<h3>' + esc(L('What they are about', 'De qué tratan')) + '</h3><ul class="place-kinds">' + top.map(function (k) { return '<li><span class="glyph" aria-hidden="true" style="color:' + typeInfo[k].color + '">' + (window.OATypeIcons ? window.OATypeIcons.svg(k) : '') + '</span>' + '<span>' + esc(typeInfo[k].label) + '</span> <b>' + kinds[k] + '</b></li>'; }).join('') + '</ul>';
    h += '<p class="place-map">' + (r.here.length ? '<button type="button" id="place-filter">' + esc(L('Show only events here', 'Mostrar solo lo ocurrido aquí')) + '</button>' : '') +
      (r.by.length ? '<button type="button" id="place-party">' + esc(L('Show where it was responsible', 'Mostrar dónde fue responsable')) + '</button>' : '') + '</p>';
    return h;
  }
  function placeRecordsHtml(p) {
    var r = p.records, part = function (title, list) { return list.length ? '<h3>' + title + ' <small>' + list.length + '</small></h3>' + eventButtons(list) : ''; };
    return part(esc(L('Events here', 'Ocurrido aquí')), r.here) + part(esc(L('Elsewhere, where it was responsible', 'En otros lugares, donde fue responsable')), r.elsewhere) +
      part(esc(L('Acts of humanity here', 'Actos de humanidad aquí')), r.good) + part(esc(L('Claims checked here', 'Afirmaciones comprobadas aquí')), r.claims) ||
      '<p class="notes">' + esc(L('No records in the archive are located here yet.', 'Aún no hay registros del archivo situados aquí.')) + '</p>';
  }
  function countryPart() { return countryIn = countryIn || addPart('atlas-country').then(function () { return window.OAAtlasCountry; }).catch(function (e) { countryIn = null; throw e; }); }
  var countryIn = null;
  function showPlaceTab(tab, scroll) {
    var p = placeOpen, el = $('story'), box = $('place-panel'); if (!p || !box) return;
    p.tab = tab; var turn = ++placeTurn, still = function () { return turn === placeTurn && placeOpen === p && box.isConnected; };
    Array.prototype.forEach.call(el.querySelectorAll('[role=tab]'), function (b) { var on = b.getAttribute('data-place-tab') === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) box.setAttribute('aria-labelledby', b.id); });
    var put = function (html) { if (!still()) return; box.innerHTML = html; box.removeAttribute('aria-busy'); wire(); if (scroll) { el.scrollTop = scroll; scroll = 0; } };
    var wire = function () {
      var ush = $('place-us-history'), pf = $('place-filter'), pp = $('place-party');
      if (ush) ush.addEventListener('click', function () { window.OurAtrocities.openPlace('United States'); });
      if (pf) pf.addEventListener('click', function () { var c = {}; c[p.isState ? 'usstate' : 'country'] = [p.name]; showFromPlace(c); });
      if (pp) pp.addEventListener('click', function () { showFromPlace({ party: [p.name] }); });
    };
    if (tab === 'overview') { put(placeOverview(p)); return; }
    if (tab === 'records') { put(placeRecordsHtml(p)); return; }
    box.setAttribute('aria-busy', 'true'); box.innerHTML = '<p class="notes" role="status">' + esc(L('Loading…', 'Cargando…')) + '</p>';
    var lost = function () { put('<p class="notes">' + esc(L('This part could not be loaded. Choose the tab again to retry.', 'No se pudo cargar esta parte. Elige la pestaña de nuevo para reintentarlo.')) + '</p>'); };
    if (tab === 'history') { loadHistory().then(function () { put(historyLoad ? placeHistory(p.name, p.isState) || '<p class="notes">' + esc(L('No general history of this place has been written yet. What the archive holds is under Records.', 'Aún no se ha escrito una historia general de este lugar.')) + '</p>' : ''); if (!historyLoad) lost(); }); return; }
    countryPart().then(function (C) { return C.render(tab, p, countryHost); }).then(function (html) { put(html); }, lost);
  }
  // The map changes behind the open profile, which stays where it is.
  function showFromPlace(change) {
    var color = state.color, was = { borders: state.borders, recon: state.recon };
    state = Object.assign(defaultState(), was, { color: color, quiet: false }, change); syncControls(); renderLegend(); refreshColors(); update(); if (globe) frameEvents(shown, shown[0], true);
  }
  var countryHost = {
    get events() { return events; }, get features() { return placeFeatures; }, lang: L, esc: esc, json: getJson, region: function (n) { return regionOfCountry[n] || ''; }, name: countryName, contains: featureContains,
    lessons: function (ids) { return lessonList().filter(function (l) { return l.steps.some(function (s) { return ids[s.event.id]; }); }).map(function (l) { return { key: l.key, title: l.def.title, n: l.steps.filter(function (s) { return ids[s.event.id]; }).length }; }); },
    label: function (f) { return window.OAAtlas && window.OAAtlas.geographicLabels([f])[0]; }, year: fmtYear
  };
  function openPlace(f, opts) {
    if (!f) return;
    if (tour.active) return;
    if(window.OAAtlas)window.OAAtlas.closeCluster(false);
    var isState = f.properties.kind === 'state', name = isState ? f.properties.name : countryName(f);
    var info = isState ? places.states[name] : places.countries[name], again = opts && opts.tab;
    placeOpen = { f: f, name: name, isState: isState, info: info, records: placeRecords(f), tab: '' };
    var h = '<div class="place-top"><button type="button" class="icon close" aria-label="Close">&times;</button><h2>' + esc(name) + '</h2><p class="meta">' + esc(info && info.kind ? info.kind : (isState ? 'U.S. state' : 'Country')) + (!isState && regionOfCountry[name] ? ' · ' + esc(regionOfCountry[name]) : '') + '</p>' +
      '<div class="place-tabs" role="tablist" aria-label="' + esc(L('Parts of this profile', 'Partes de este perfil')) + '">' + PLACE_TABS.map(function (t) { return '<button type="button" role="tab" id="place-tab-' + t[0] + '" data-place-tab="' + t[0] + '" aria-controls="place-panel">' + esc(L(t[1], t[2])) + '</button>'; }).join('') + '</div></div><div id="place-panel" class="place-panel" role="tabpanel" tabindex="0"></div>';
    var el = $('story');
    if (el.hidden) rememberOpener();
    var had = state.event || state.person;
    if (had) { state.event = ''; state.person = ''; showArea(null); Object.keys(nodeCache).forEach(function (k) { nodeCache[k].classList.remove('active'); }); if (window.OAIcons) window.OAIcons.setActive(null); }
    el.classList.remove('is-static', 'gated'); el.setAttribute('data-story', 'place:' + name); el.innerHTML = h;
    if (window.innerWidth <= 900) closeFilters();
    discover(''); if (state.borders == null) openTimeline(false);
    el.hidden = false; el.scrollTop = 0; el.focus();
    el.querySelector('.close').addEventListener('click', closeStory);
    showPlaceTab(again || 'overview', opts && opts.scroll);
    // On a clean Earth the place brings its own records with it.
    if (state.quiet) state.focus = placeOpen.records.here.concat(placeOpen.records.good).map(function (e) { return e.id; });
    if (state.quiet || had) update();
    if (globe) {
      globe.controls().autoRotate = false; var at = countryHost.label(f);
      if (at && opts && opts.turn && window.OAAtlas.mode() === 'globe') bringIntoView(at);
    }
  }
  // One listener for the whole profile, however often its tabs are redrawn.
  $('story').addEventListener('click', function (ev) {
    if (!placeOpen || !$('place-panel')) return;
    var t = ev.target.closest('[data-place-tab]'), g = ev.target.closest('#place-panel [data-go]'), x = ev.target.closest('[data-place-expedition]'), l = ev.target.closest('[data-place-lesson]'), b = ev.target.closest('[data-place-borders]'), n = ev.target.closest('[data-place-name]');
    if (t) { showPlaceTab(t.getAttribute('data-place-tab')); if (!t.closest('.place-tabs')) $('place-tab-' + placeOpen.tab).focus(); }
    else if (g) { var from = { f: placeOpen.f, name: placeOpen.name, tab: placeOpen.tab, scroll: $('story').scrollTop }; openStory(g.getAttribute('data-go'), { place: from, keep: true }); }
    else if (x) { var to = x.getAttribute('data-place-expedition').split('.'); closeStory(); openExpedition(to[0], +to[1] || to[1] || 0, 0, x.hasAttribute('data-film')); }
    else if (l) { var key = l.getAttribute('data-place-lesson'); closeStory(); startTour(key); }
    else if (b) { if (window.OABorders) window.OABorders.set(+b.getAttribute('data-place-borders')); }
    else if (n) choosePlace({ name: n.getAttribute('data-place-name'), kind: 'country' });
    else if (ev.target.closest('[data-place-recon]')) { var at = countryHost.label(placeOpen.f), y = window.OABorders.wanted(); if (y == null) window.OABorders.set(1914); closeStory(); window.OABorders.reconstruction().then(function (r) { if (r) r.open('power~place:' + at.lat.toFixed(2) + ',' + at.lng.toFixed(2)); }); }
  });
  $('story').addEventListener('keydown', function (ev) {
    var tab = ev.target.closest && ev.target.closest('.place-tabs [role=tab]'); if (!tab) return;
    var all = Array.prototype.slice.call(tab.parentNode.children), i = all.indexOf(tab), to = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? all.length - 1 : null;
    if (to == null) return; ev.preventDefault(); to = all[(to + all.length) % all.length]; to.focus(); showPlaceTab(to.getAttribute('data-place-tab'));
  });
  function backToPlace(el, from) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'oa-back-to-group oa-back-to-place'; b.textContent = '‹ ' + L('Back to ', 'Volver a ') + from.name;
    b.addEventListener('click', function () { openPlace(from.f, { tab: from.tab, scroll: from.scroll }); $('story').focus({ preventScroll: true }); });
    el.prepend(b);
  }

  // In-page links like "#src-..." must not follow <base href> on pre-rendered pages.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1), el = id && document.getElementById(id);
    if (el) { ev.preventDefault(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1500); }
  });
  window.OurAtrocities = {
    // A share card as a JPEG data URL, for scripts/build_og.js.
    card: function (id, format, picture) {
      if (brief[id]) return fillRecord(id).then(function () { return window.OurAtrocities.card(id, format, picture); });
      var e = events.find(function (x) { return x.id === id; }), p = people.find(function (x) { return x.id === id; });
      var d = e ? eventCardData(e) : p ? personCardData(p, events.find(function (x) { return x.id === personEvents(p)[0]; })) : null;
      return d ? window.OACards.draw(d, format || 'link', picture).then(function (c) { return c.toDataURL('image/jpeg', 0.84); }) : Promise.resolve(null);
    },
    region: function (e) { return regionOf(e); },
    // Theia's search bar: show only these records on the globe and turn it to face them. "commit" is the Enter key.
    // The address is replaced, not pushed, so typing leaves no trail of history steps.
    search: function (found, commit) {
      if (tour.active) endTour(true);
      var keep = { section: state.section, color: state.color }, p = new URLSearchParams(found.hash);
      if (keep.section) p.set('section', keep.section);
      if (keep.color === 'party') p.set('color', 'party');
      if (state.borders != null) p.set('borders', state.borders);
      if (state.borders != null && state.recon) p.set('recon', state.recon);
      history.replaceState(null, '', location.pathname + location.search + '#' + p.toString());
      askCache = { q: found.q, ids: {}, corrected: found.corrected };
      found.ids.forEach(function (id) { askCache.ids[id] = 1; });
      if (window.OAAtlas) window.OAAtlas.closeCluster(false);
      if (window.OAIcons) window.OAIcons.setActive(null);
      state = readHash(); $('story').hidden = true; showTopics(false);
      syncControls(); renderLegend(); refreshColors(); update();
      clearTimeout(frameTimer);
      if (commit && shown.length === 1) { openStory(shown[0].id); return; }
      var first = shown.find(function (e) { return e.id === found.ids[0]; }) || shown[0];
      frameTimer = setTimeout(function () { frameEvents(shown, first); }, commit ? 0 : 450);
    },
    // Theia calls this when its search box is emptied: drop the question and every filter, keep the section.
    clearFilters: function () {
      if (!state.ask && !activeFilterCount()) return;
      var keep = state.section; state = defaultState(); state.section = keep; state.covert = keep === 'covert';
      syncControls(); renderLegend(); refreshColors(); $('story').hidden = true; update();
    },
    ids: function () { return { events: events.map(function (e) { return e.id; }), people: people.map(function (p) { return p.id; }) }; },
    openPlace: function (name) {
      if (!placeFeatures) return false;
      var f = placeFeatures.states.concat(placeFeatures.countries).find(function (x) { return x.properties.name === name || countryName(x) === name; });
      openPlace(f, { turn: true }); return !!f;
    }
  };

  /* ---------- Borders by year ---------- */
  var borderData = null, borderLayer = null, modernPolygons = [], modernLabels = [], beforeOnly = null;
  function setupBorders() {
    var B = window.OABorders; if (!B || TEXT_VIEW) return;
    // The timeline's scale, stretched back to the first year the border data covers.
    var first = Math.min(yearMin, B.first), stretch = first < yearMin ? 60 : 0;
    B.connect({
      max: TL_MAX + stretch,
      toPos: function (y) { return y < yearMin ? (y - first) / (yearMin - first) * stretch : stretch + yearToPos(y); },
      toYear: function (p) { return (p < stretch ? Math.round(first + (yearMin - first) * p / stretch) : posToYear(p - stretch)) || 1; },
      first: function () { var e = state.event && events.find(function (x) { return x.id === state.event; }); return e && startYear(e) || (state.from != null ? state.from : 1914); },
      year: function (y) {
        state.borders = y;
        if (y != null) openTimeline(true);
        if (y == null && beforeOnly) onlyYear(false); else if (y != null && beforeOnly) setRange(y, y); else writeHash();
        if (window.OALayers) window.OALayers.changed();
      },
      only: onlyYear,
      changed: drawBorders,
      recon: function (spec) { state.recon = spec; writeHash(); centerGlobe(); },
      show: function (features) { if (layer()) borderLayer.focus(features); if (window.OAAtlas) window.OAAtlas.focus(features); areaAsked = null; },
      today: function (features) { if (layer()) borderLayer.today(features); if (window.OAAtlas) window.OAAtlas.today(features); },
      fly: function (lat, lng) { if (window.OAAtlas && window.OAAtlas.mode() === 'map') return; if (globe) globe.pointOfView({ lat: lat, lng: lng }, 900); },
      still: function () { if (globe) globe.controls().autoRotate = false; },
      layers: layersReady,
      read: function (lng, lat) { openBorder(borderData && B.at(borderData, lng, lat), lng, lat, true); }
    });
    if (state.borders != null && state.recon) B.reconstruction().then(function (r) { if (r) r.open(state.recon); });
    if (state.borders != null) B.set(state.borders, true);
    $('globe').addEventListener('pointermove', function (ev) {
      if (!borderData || !globe || ev.pointerType === 'touch') return;
      var on = ev.buttons || ev.target.closest('.node-anchor,.oa-cluster-anchor') ? null : globe.toGlobeCoords(ev.clientX, ev.clientY), f = on && B.at(borderData, on.lng, on.lat);
      if (borderLayer && f !== borderLayer.over) { borderLayer.over = f; borderLayer.hover(f); }
      B.point(f, ev.clientX, ev.clientY);
    });
    $('globe').addEventListener('pointerleave', function () { B.point(null); });
  }
  // Show only records whose dates include the year on the map; unticking brings the reader's own range back.
  function onlyYear(on, y) {
    if (on) { beforeOnly = beforeOnly || [state.from, state.to, state.quiet]; setRange(y, y); }
    else if (beforeOnly) { var was = beforeOnly; beforeOnly = null; setRange(was[0], was[1]); if (was[2]) { state.quiet = true; update(); } }
    $('b-only').checked = !!beforeOnly;
  }
  function layer() {
    if (globe && !borderLayer) borderLayer = window.OABorders.globeLayer(globe, window.innerWidth <= 700 || window.OAPrefs && window.OAPrefs.lite());
    return borderLayer;
  }
  function openRecord() { return state.event && !$('story').hidden ? events.find(function (e) { return e.id === state.event; }) : null; }
  // Outline the whole area a record is about, so a law or a war is not read as one dot.
  var areaAsked = null;
  function showArea(e) {
    var B = window.OABorders, where = window.OAPlaces, codes = e && where && B && !tour.active ? where.areas(e) : [];
    if (areaAsked === codes.join()) return;
    areaAsked = codes.join();
    var draw = function (features) { if (layer()) borderLayer.focus(features); if (window.OAAtlas) window.OAAtlas.focus(features); };
    if (!codes.length) { if (borderLayer || !globe) draw([]); return; }
    var asked = areaAsked;
    B.shapes(codes).then(function (features) { if (areaAsked === asked) draw(features); }).catch(function () { areaAsked = null; });
  }
  function storyPlace(e, el) {
    var line = el.querySelector('.oa-location-precision'), where = window.OAPlaces; if (!line || !where) return;
    var p = document.createElement('p'); p.className = 'oa-place-kind kind-' + where.kind(e);
    p.innerHTML = '<i class="oa-kind-mark" aria-hidden="true"></i><span><b>' + esc(where.label(e)) + '.</b> ' + esc(where.text(e)) + (where.areas(e).length ? ' ' + esc((window.OAPrefs && window.OAPrefs.t || String)(where.areas(e).some(function (a) { return /:/.test(a); }) ? 'The outline shows land held at the time.' : 'The outline uses present-day borders.')) : '') + '</span>';
    line.before(p);
  }
  /* Today's countries and states, a few at a time. Cutting all 230 shapes at once kept a phone from answering for about two seconds. */
  var modernTimer = null, modernDrawn = 0;
  function drawModern() {
    clearTimeout(modernTimer); modernTimer = null;
    if (!globe) return;
    if (borderData || closeUp) { modernDrawn = 0; globe.polygonsData([]); return; }
    if (modernDrawn >= modernPolygons.length) return;
    modernDrawn = Math.min(modernPolygons.length, modernDrawn + 8);
    globe.polygonsData(modernPolygons.slice(0, modernDrawn));   // globe.gl cuts only the new ones, a moment after this call
    modernTimer = setTimeout(drawModern, 12);
  }
  function drawBorders(data) {
    borderData = data;
    if (globe) {
      if (data) layer();
      if (borderLayer) { borderLayer.draw(data); if (data) borderLayer.lines(bordersVisible); }
      drawModern();
    }
    if (window.OAAtlas) {
      if (!modernLabels.length) modernLabels = atlasLabels;
      atlasLabels = data ? window.OAAtlas.geographicLabels(data.features) : modernLabels;
      window.OAAtlas.history(data, atlasLabels); updateAtlasLabels();
    }
  }
  function modernAt(lng, lat) { return placeFeatures && placeFeatures.countries.find(function (f) { return featureContains(f, lng, lat); }); }
  function openBorder(f, lng, lat, story) {
    if (tour.active || !borderData) return;
    if (!story && window.OARecon && window.OARecon.isOpen()) { window.OARecon.place(lng, lat); return; }
    var B = window.OABorders, y = borderData.year, now = modernAt(lng, lat), when = B.format(y), t = window.OAPrefs && window.OAPrefs.t || String;
    if (!f && !now) return;
    if (window.OAAtlas) window.OAAtlas.closeCluster(false);
    B.point(null);
    var h = '<button type="button" class="icon close" aria-label="Close">&times;</button><div class="oa-border-card">';
    if (f) h += '<h2>' + esc(f.properties.name) + '</h2><p class="meta">' + esc(t('Borders in')) + ' ' + esc(when) + '</p>' +
      (f.properties.ruler ? '<p>' + esc(t('Ruled or held by')) + ' <b>' + esc(f.properties.ruler) + '</b>.</p>' : '') +
      (f.properties.status ? '<p class="oa-border-status is-' + f.properties.status + '">' + esc(t(B.status[f.properties.status])) + '.</p>' : '') + B.noteHtml(f.properties.note);
    else h += '<h2>' + esc(t('No state is recorded here')) + '</h2><p class="meta">' + esc(t('Borders in')) + ' ' + esc(when) + '</p><p>' + esc(t('That does not mean nobody lived here. The border data records states, so many nations and peoples are missing from it.')) + '</p>';
    if (now) h += '<h3>' + esc(t('Today')) + '</h3><p>' + esc(t('The spot you chose is in')) + ' <button type="button" class="link" data-modern="1">' + esc(countryName(now)) + '</button>.</p>';
    if (f) {
      var here = events.filter(function (e) { return !isTheory(e) && startYear(e) <= y && endYear(e) >= y && B.contains(f, e.location.lng, e.location.lat); });
      h += '<h3>' + esc(t('Records mapped inside these borders for')) + ' ' + esc(when) + '</h3>' + (here.length ? eventButtons(here) : '<p class="notes">' + esc(t('None yet.')) + '</p>');
    }
    h += '<p class="notes">' + B.cautions(y) + B.creditHtml(borderData) + '</p></div>';
    var el = $('story');
    if (state.event) { state.event = ''; writeHash(); if (globe) renderClustered(true); }
    el.innerHTML = h; el.removeAttribute('data-story');
    if (window.innerWidth <= 700) closeFilters();
    el.hidden = false; el.scrollTop = 0; el.focus();
    el.querySelector('.close').addEventListener('click', closeStory);
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) { b.addEventListener('click', function () { openStory(b.getAttribute('data-go')); }); });
    var m = el.querySelector('[data-modern]'); if (m) m.addEventListener('click', function () { openPlace(now); });
    if (globe) globe.controls().autoRotate = false;
  }
  // A record opens on the borders of its own time when they are showing, and offers them when they are not.
  function storyBorders(e, el) {
    var y = startYear(e); if (!window.OABorders || !y || tour.active || y < window.OABorders.first || isTheory(e)) return;
    if (state.borders != null) { if (state.borders !== y) window.OABorders.set(y); return; }
    var line = el.querySelector('.oa-location-precision'); if (!line) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'link oa-see-borders';
    b.textContent = (window.OAPrefs && window.OAPrefs.t || String)('See the borders of') + ' ' + window.OABorders.format(y);
    b.addEventListener('click', function () { window.OABorders.set(y); b.remove(); });
    line.after(b);
  }

  /* ---------- Guided tour ---------- */
  var tours = {};
  var tour = { active: false, name: '', steps: [], i: -1, def: null, progress: null };
  // A step either follows an event on the map ("event") or is a lesson-only stop with its own
  // title, date and place. Either kind can carry its own image, primary sources and quiz question.
  function tourSteps(def, key) {
    var byId = {};
    events.forEach(function (e) { byId[e.id] = e; });
    return (def.steps || []).map(function (s, k) {
      var e = s.event && byId[s.event];
      if (!e && s.title && s.place) {
        e = { id: 'stop-' + (key || 'lesson') + '-' + k, _stop: true, title: s.title, date: { display: s.date || '' },
          location: { name: s.place.name || '', lat: s.place.lat, lng: s.place.lng }, type: { primary: def.icon || '' },
          status: 'published', responsible: [], sources: s.sources || [], sections: { what_happened: s.text || '' } };
      }
      if (!e) return null;
      var q = s.quiz || (e._stop ? null : (learning[e.id] || {}).question) || null;
      return { event: e, text: s.text || summarize(e), chapter: s.chapter || '', image: s.image || null,
        sources: s.sources || [], q: q, qkey: s.quiz ? 'lesson:' + (key || '') + ':' + k : e.id };
    }).filter(Boolean);
  }
  function summarize(e) {
    var t = (e.sections && e.sections.what_happened) || '';
    var parts = t.split(/(?<=[.!?])\s+(?=[A-Z"“0-9])/), out = '';
    for (var i = 0; i < parts.length && i < 3; i++) { out += (out ? ' ' : '') + parts[i]; if (out.length > 220) break; }
    return out;
  }
  function lessonList() {
    return Object.keys(tours).map(function (k) { return { key: k, def: tours[k], steps: tourSteps(tours[k], k) }; })
      .filter(function (l) { return l.steps.length >= 2; })
      .sort(function (a, b) { return (a.def.order || 99) - (b.def.order || 99); });
  }
  function lessonCover(l, used) {
    if (l.def.image) return l.def.image;
    var ids = (l.def.cover ? [l.def.cover] : []).concat(l.steps.map(function (s) { return s.event.id; }));
    for (var i = 0; i < ids.length; i++) { var m = (media[ids[i]] || [])[0]; if (m && !(used && used[m.src])) return m; }
    for (var j = 0; j < l.steps.length; j++) if (l.steps[j].image) return l.steps[j].image;
    return null;
  }
  // What the Journeys shelf shows of a lesson (atlas-journeys.js draws it).
  function lessonCards() {
    var used = {};
    return lessonList().map(function (l) {
      var c = lessonCover(l, used), p = loadProgress(l.key), n = l.steps.length, chapters = []; if (c) used[c.src] = 1;
      l.steps.forEach(function (s) { if (s.chapter && chapters.indexOf(s.chapter) === -1) chapters.push(s.chapter); });
      return { key: l.key, title: l.def.title, n: n, cover: c, blurb: l.def.blurb || '', learn: l.def.learn || [], chapters: chapters, done: !!p.done, at: p.done ? n : Math.max(0, Math.min(n, p.i + 1)),
        stops: l.steps.map(function (s) { return { id: s.event._stop ? '' : s.event.id, title: s.event.title, when: s.event.date.display || '', chapter: s.chapter || '', lat: s.event._stop ? s.event.location.lat : plat(s.event), lng: s.event._stop ? s.event.location.lng : plng(s.event) }; }) };
    });
  }
  // Teacher mode: a print-ready worksheet with an answer key on its own page.
  function openWorksheet(key, w) {
    var def = tours[key]; if (!def) return;
    var steps = tourSteps(def, key), base = siteBase();
    var lines = function (n) { return '<div class="lines">' + new Array(n + 1).join('<span></span>') + '</div>'; };
    var keyRows = [];
    var body = steps.map(function (s, i) {
      var e = s.event, L = e._stop ? {} : learning[e.id] || {}, q = s.q;
      var h = '<section class="stop"><h2>' + (i + 1) + '. ' + esc(e.title) + '</h2><p class="meta">' + esc(e.date.display) + ' · ' + esc(e.location.name || '') + (s.chapter ? ' · ' + esc(s.chapter) : '') + '</p>' +
        '<p>' + esc(s.text) + '</p>' +
        (s.sources.length ? '<p class="src">Primary sources: ' + s.sources.map(function (x) { return esc(x.title) + ' (' + esc(x.url) + ')'; }).join('; ') + '</p>' : '') +
        (e._stop ? '' : '<p class="src">Full story and sources: ' + esc(base + 'events/' + e.id + '.html') + '</p>');
      if (q) {
        h += '<p class="q"><b>Question.</b> ' + esc(q.prompt) + '</p><ol type="A">' + q.options.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ol>';
        keyRows.push('<li><b>' + (i + 1) + '. ' + esc(e.title) + ':</b> ' + String.fromCharCode(65 + q.answer) + '. ' + esc(q.options[q.answer]) + ' <span class="ex">' + esc(q.explain || '') + '</span></li>');
      } else {
        h += '<p class="q"><b>Question.</b> In one sentence, who was responsible and what do the records show?</p>' + lines(2);
      }
      h += '<p class="q"><b>Think about it.</b> ' + esc(L.reflect || (e.questions_to_consider || [])[0] || 'What surprised you most, and why?') + '</p>' + lines(e._stop ? 2 : 3);
      return h + '</section>';
    }).join('');
    var html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Worksheet: ' + esc(def.title) + '</title><style>' +
      'body{font:15px/1.5 Georgia,serif;color:#111;max-width:760px;margin:30px auto;padding:0 20px}h1{font-size:26px;margin:0}h2{font-size:18px;margin:22px 0 2px}' +
      '.meta,.src{color:#555;font:12px system-ui,sans-serif}.q{margin:8px 0 4px}.lines span{display:block;border-bottom:1px solid #999;height:26px}' +
      '.head{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:10px}.name{font:13px system-ui}' +
      '.stop{break-inside:avoid}.key{break-before:page}.ex{color:#444;font-size:13px}.bar{margin:10px 0}@media print{.bar{display:none}}</style></head><body>' +
      '<div class="bar"><button onclick="window.print()">Print or save as PDF</button></div>' +
      '<div class="head"><div><h1>' + esc(def.title) + '</h1><div class="meta">Our Atrocities · lesson worksheet · ' + steps.length + ' stops</div></div><div class="name">Name ____________________<br><br>Date _____________</div></div>' +
      '<p>' + esc(def.intro || '') + '</p>' + ((def.learn || []).length ? '<p><b>You will learn:</b></p><ul>' + def.learn.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      body + '<section class="key"><h1>Answer key</h1><ol style="list-style:none;padding:0">' + (keyRows.join('') || '<li>Open questions only: answers vary.</li>') + '</ol>' +
      '<p class="meta">Every summary comes from the event\'s full story, which links to court records, government archives and scholarship. Site: ' + esc(base) + '</p></section></body></html>';
    w.document.open(); w.document.write(html); w.document.close();
  }
  function openLessons(key) {
    closeAboutPanel();
    if (tour.active) endTour();
    if (way === 'journeys') discover('');
    journeyTab = 'lessons:' + (typeof key === 'string' ? key : ''); discover('journeys');
  }
  var journeyTab = '';
  function loadProgress(name) {
    try { return JSON.parse(localStorage.getItem('oa-tour-' + name + '-pos')) || { i: -1 }; }
    catch (e) { return { i: -1 }; }
  }
  function saveProgress() {
    if (document.documentElement.classList.contains('oa-no-trace')) return;
    var old = loadProgress(tour.name);
    var done = !!old.done || tour.i >= tour.steps.length;
    try { localStorage.setItem('oa-tour-' + tour.name + '-pos', JSON.stringify({ i: Math.min(tour.i, tour.steps.length - 1), done: done, when: Date.now() })); } catch (e) {}
  }
  /* While a lesson runs, the globe, the 2D map and the list hold only that lesson's stops. The reader's own
     filters are left untouched in `state`, so ending the lesson brings their view back exactly as it was. */
  function lessonEvents() {
    var seen = {}, out = [];
    tour.steps.forEach(function (s) { if (!seen[s.event.id]) { seen[s.event.id] = 1; if (s.event.id !== tour.hidden) out.push(s.event); } });
    if (tour.showAll) events.forEach(function (e) { if (!seen[e.id] && matches(e)) out.push(e); });
    return out;
  }
  function lessonFromHash() {
    var k = new URLSearchParams(location.hash.replace(/^#/, '')).get('lesson');
    return k && tours[k] ? k : '';
  }
  // Number the markers in lesson order, and show which stop is current and which are done.
  function markLessonStops() {
    var numbered = {};
    tour.steps.forEach(function (s, k) {
      if (numbered[s.event.id]) return; numbered[s.event.id] = 1;
      var el = nodeElement(s.event), now = tour.steps[tour.i], here = !!now && tour.phase !== 'check' && now.event.id === s.event.id;
      el.dataset.stop = k + 1;
      var num = el.querySelector('.lab-num');
      if (!num) { num = document.createElement('span'); num.className = 'lab-num'; num.setAttribute('aria-hidden', 'true'); el.appendChild(num); }
      num.textContent = k + 1;
      el.classList.toggle('active', here && !tour.hidden);
      el.classList.toggle('visited', k < tour.i);
    });
  }
  function clearLessonStops() {
    tour.steps.forEach(function (s) {
      var el = nodeCache[s.event.id]; if (!el) return;
      var num = el.querySelector('.lab-num'); if (num) num.remove();
      delete el.dataset.stop; el.classList.remove('active', 'visited');
      if (s.event._stop) delete nodeCache[s.event.id];
    });
  }
  // Lesson-only stops often share a city with an event. Nudge them apart so both markers can be reached.
  function spreadLessonStops(steps) {
    var placed = [];
    steps.forEach(function (s) {
      var e = s.event, near = placed.filter(function (p) { return Math.abs(p.location.lat - e.location.lat) < 0.15 && Math.abs(p.location.lng - e.location.lng) < 0.15; }).length;
      if (e._stop && near) {
        var a = near * 2.39996 + 1, r = 0.75 * Math.sqrt(near);
        e._lat = e.location.lat + r * Math.sin(a); e._lng = e.location.lng + r * Math.cos(a) / Math.max(0.3, Math.cos(e.location.lat * Math.PI / 180));
      }
      placed.push(e);
    });
  }
  function markerClick(e) {
    if (!tour.active) { openStory(e.id); return; }
    if (finding()) { dropPin(plat(e), plng(e)); return; }
    var at = tour.steps.findIndex(function (s) { return s.event.id === e.id; });
    if (at !== -1) goTo(at); else openStory(e.id);
  }
  function labKey(part) { return 'lesson:' + tour.name + ':' + part; }
  function interactive() { return study.mode !== 'read' && !!window.OALessonLab; }
  function onGlobe() { return !!globe && (document.body.dataset.atlasView || 'globe') === 'globe'; }
  function finding() { return tour.active && tour.phase === 'find' && !tour.pin; }
  function resetLesson(name) {
    var def = tours[name]; if (!def) return;
    try { localStorage.removeItem('oa-tour-' + name + '-pos'); } catch (e) {}
    tourSteps(def, name).forEach(function (s) { delete study.answers[s.qkey]; });
    Object.keys(study.lab).forEach(function (k) { if (k.indexOf('lesson:' + name + ':') === 0) delete study.lab[k]; });
    saveStudy();   // the reader's written notes are kept
  }
  function copyText(text, btn, done) {
    var label = btn.textContent, ok = function () { btn.textContent = done; setTimeout(function () { btn.textContent = label; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () { prompt('Copy this', text); }); else prompt('Copy this', text);
  }
  function startTour(name, resume) {
    var def = tours[name];
    if (!def) return;
    var stops = (def.steps || []).map(function (s) { return s.event; });
    if (stops.some(function (id) { return brief[id]; })) { withRecords('lesson:' + name, stops, function () { startTour(name, resume); }, function () { location.href = 'teachers.html'; }); return; }
    awaited = '';
    if (tour.active) endTour(true);
    if (window.OAExpeditions) window.OAExpeditions.end(true);
    closeAboutPanel();
    $('story').hidden = true; state.event = ''; state.person = '';
    if (window.OAAtlas) window.OAAtlas.closeCluster(false);
    $('filters').classList.remove('open'); document.body.classList.remove('filters-open'); $('toggle-filters').setAttribute('aria-expanded', 'false');
    showTopics(false); $('topics-open').hidden = true;
    var progress = loadProgress(name);
    var steps = tourSteps(def, name);
    if (!steps.length) return;
    spreadLessonStops(steps);
    tour = { active: true, name: name, def: def, steps: steps, i: -1, phase: '', hidden: null, pin: null, showAll: false,
      plan: window.OALessonLab ? window.OALessonLab.plan(steps) : steps.map(function () { return { open: null, after: 'quiz', check: null }; }) };
    document.body.classList.add('touring');
    $('tour').hidden = false;
    goTo(resume && !progress.done && progress.i >= 0 && progress.i < steps.length ? progress.i : -1);
  }
  function endTour(quiet) {
    clearLessonStops();
    tour.active = false; tour.hidden = null; tour.pin = null; tour.phase = '';
    tourEventId = null;
    document.body.classList.remove('touring', 'tour-finding');
    $('tour').hidden = true;
    if (globe) { globe.arcsData([]); globe.pointsData([]); }
    showTopics(false);
    update();   // back to the reader's own filters
    if (quiet !== true) flyOut();
  }
  // Each stop opens with an activity (find it on the globe, or a first guess), then the reading, then sometimes a checkpoint.
  function goTo(i, phase) {
    var n = tour.steps.length, s = tour.steps[i], p = tour.plan[i];
    tour.i = i; tour.pin = null;
    if (!s || i >= n) tour.phase = '';
    else if (phase) tour.phase = phase;
    else if (!interactive()) tour.phase = 'read';
    else if (p.open === 'find' && onGlobe() && study.lab[labKey('find:' + i)] == null) tour.phase = 'find';
    else if (p.open === 'guess' && study.answers[s.qkey] == null) tour.phase = 'guess';
    else tour.phase = 'read';
    renderTour();
  }
  function tourNext() {
    var i = tour.i, n = tour.steps.length;
    if (i >= n) { endTour(); openLessons(); return; }
    if (i < 0) { goTo(0); return; }
    if (tour.phase === 'find' && !tour.pin) { dropPin(null); return; }
    if (tour.phase === 'find' || tour.phase === 'guess') { goTo(i, 'read'); return; }
    if (tour.phase === 'read' && interactive() && tour.plan[i].check != null) { goTo(i, 'check'); return; }
    goTo(i + 1);
  }
  function tourBack() {
    if (tour.i < 0) return;
    if (tour.phase === 'check') goTo(tour.i, 'read'); else goTo(tour.i - 1, tour.i > 0 ? 'read' : undefined);
  }
  /* "Find it on the globe": the reader drops a pin before the location is shown. */
  function dropPin(lat, lng) {
    var s = tour.steps[tour.i], e = s.event, to = { lat: e.location.lat, lng: e.location.lng };
    tour.pin = lat == null ? { shown: true } : { lat: lat, lng: lng, km: window.OALessonLab.km({ lat: lat, lng: lng }, to) };
    study.lab[labKey('find:' + tour.i)] = lat == null ? -1 : Math.round(tour.pin.km); saveStudy();
    tour.hidden = null; tourEventId = e.id;
    document.body.classList.remove('tour-finding');
    update();
    if (lat == null) { globe.pointsData([]); flyTo(e); }
    else {
      globe.pointsData([{ lat: lat, lng: lng }]);
      globe.arcsData([{ startLat: lat, startLng: lng, endLat: plat(e), endLng: plng(e) }]);
      flight++; globe.pointOfView(framing(e, tour.pin.km > 4000 ? 2 : tour.pin.km > 1200 ? 1.2 : 0.7), 1400);
    }
    renderFind();
    $('tour-next').focus({ preventScroll: true });
  }
  function renderFind() {
    var s = tour.steps[tour.i], pin = tour.pin, body = $('tour-body');
    var place = '<b>' + esc(s.event.location.name || s.event.title) + '</b>';
    if (!pin) {
      body.innerHTML = '<div class="lab-find"><h4>Find it on the globe</h4><p>Where did this happen? Turn the globe, then click or tap to drop a pin.</p></div>';
      $('tour-next').textContent = 'Show me where';
      return;
    }
    var how = pin.shown ? '' : pin.km < 300 ? 'Very close. ' : pin.km < 1500 ? 'The right part of the world. ' : '';
    body.innerHTML = '<div class="lab-find"><h4>' + (pin.shown ? 'Here is where it happened' : 'Your pin') + '</h4><p role="status">' + how +
      (pin.shown ? place + '.' : 'You were about ' + esc(window.OALessonLab.distanceText(pin.km)) + ' from ' + place + '.') + '</p></div>';
    $('tour-next').innerHTML = 'Read what happened &rarr;';
  }
  function renderDots() {
    var n = tour.steps.length;
    $('tour-dots').innerHTML = tour.steps.map(function (s, k) {
      var cls = k === tour.i ? 'current' : (k < tour.i ? 'done' : '');
      if (s.q && study.answers[s.qkey] === s.q.answer) cls += ' correct';
      return '<button type="button" role="tab" class="' + cls + '" data-i="' + k + '" aria-label="Stop ' + (k + 1) + ' of ' + n + ': ' + esc(s.event.title) + '"' +
        (k === tour.i ? ' aria-selected="true"' : '') + ' title="' + esc(s.event.title) + '"></button>';
    }).join('');
  }
  /* ---------- Lesson screens ---------- */
  function lessonStats() {
    var asked = tour.steps.filter(function (s, k) { return s.q && study.answers[s.qkey] != null && firstUse(k); });
    var pins = tour.steps.map(function (s, k) { return study.lab[labKey('find:' + k)]; }).filter(function (d) { return d != null && d >= 0; });
    return { asked: asked, missed: asked.filter(function (s) { return study.answers[s.qkey] !== s.q.answer; }), pins: pins,
      near: pins.filter(function (d) { return d < 800; }).length };
  }
  function firstUse(k) { return tour.steps.findIndex(function (s) { return s.qkey === tour.steps[k].qkey; }) === k; }
  function noteSteps() { return tour.steps.filter(function (s, k) { return firstUse(k) && (study.notes[s.event.id] || '').trim(); }); }
  function reflectOf(e) { return (learning[e.id] || {}).reflect || (e.questions_to_consider || [])[0] || ''; }
  function summaryHtml() {
    var st = lessonStats(), notes = noteSteps(), right = st.asked.length - st.missed.length;
    var h = '<div class="lab-stats">' +
      (st.asked.length ? '<div><b id="lab-right">' + right + ' of ' + st.asked.length + '</b>questions right</div>' : '') +
      (st.pins.length ? '<div><b>' + st.near + ' of ' + st.pins.length + '</b>pins within 500 miles</div>' : '') +
      (notes.length ? '<div><b>' + notes.length + '</b>' + (notes.length === 1 ? 'note' : 'notes') + ' written</div>' : '') + '</div>';
    h += '<p>' + esc(tour.def.outro) + '</p><div id="lab-web"></div>';
    if (st.missed.length) h += '<div id="lab-retry"><button type="button" id="lab-retry-go">Try the ' + (st.missed.length === 1 ? 'question' : st.missed.length + ' questions') + ' you missed</button></div>';
    var chapter = null;
    h += '<details class="lab-more"><summary>Look back over the ' + tour.steps.length + ' stops</summary><ol class="lab-recap">' + tour.steps.map(function (s, k) {
      var head = s.chapter && s.chapter !== chapter ? '<span class="lab-chapter">' + esc(s.chapter) + '</span>' : ''; chapter = s.chapter || chapter;
      return '<li>' + head + '<button type="button" class="link" data-stop="' + k + '">' + esc(s.event.title) + '</button> <small>' + esc(s.event.date.display) + '</small></li>';
    }).join('') + '</ol></details>';
    if (notes.length) h += '<details class="lab-more" open><summary>Your notes</summary><dl class="summary-notes">' + notes.map(function (s) {
      return '<dt>' + esc(s.event.title) + '</dt><dd>' + esc(study.notes[s.event.id]) + '</dd>';
    }).join('') + '</dl></details>';
    var list = lessonList(), at = list.findIndex(function (l) { return l.key === tour.name; }), next = list[at + 1];
    h += '<p class="lab-row"><button type="button" id="copy-notes">Copy my results</button>' +
      (next ? ' <button type="button" id="lab-next" data-key="' + esc(next.key) + '">Next: ' + esc(next.def.title) + '</button>' : '') + '</p>';
    return h;
  }
  function bindSummary(body) {
    var wk = labKey('web'); if (window.OALessonWeb) window.OALessonWeb.mount($('lab-web'), tour.name, study.lab[wk], function (v) { study.lab[wk] = v; saveStudy(); });
    $('copy-notes').addEventListener('click', function () {
      var st = lessonStats();
      var txt = [tour.def.title, (st.asked.length - st.missed.length) + ' of ' + st.asked.length + ' questions right'];
      if (st.pins.length) txt.push(st.near + ' of ' + st.pins.length + ' pins within 500 miles');
      noteSteps().forEach(function (s) { txt.push('\n' + s.event.title + '\n' + reflectOf(s.event) + '\n' + study.notes[s.event.id]); });
      copyText(txt.join('\n'), this, 'Copied');
    });
    var nx = $('lab-next'); if (nx) nx.addEventListener('click', function () { startTour(nx.getAttribute('data-key'), true); });
    Array.prototype.forEach.call(body.querySelectorAll('[data-stop]'), function (b) { b.addEventListener('click', function () { goTo(+b.getAttribute('data-stop'), 'read'); }); });
    var go = $('lab-retry-go');
    if (go) go.addEventListener('click', function () {
      var box = $('lab-retry'), missed = lessonStats().missed; box.innerHTML = '';
      missed.forEach(function (s) {
        delete study.answers[s.qkey];
        var d = document.createElement('div'); d.innerHTML = '<p class="lab-chapter">' + esc(s.event.title) + '</p>' + quizHtml(s.event, s.q, s.qkey); box.appendChild(d);
        bindLearning(s.event, d, s.q, s.qkey);
      });
      saveStudy(); renderDots();
      box.addEventListener('click', function () { var n = lessonStats(); $('lab-right').textContent = (n.asked.length - n.missed.length) + ' of ' + n.asked.length; });
      $('lab-right').textContent = (lessonStats().asked.length) + ' of ' + (lessonStats().asked.length);
    });
  }
  // "Dig deeper": the parts of the record a reader can open without leaving the lesson.
  function deeperHtml(s) {
    var e = s.event, h = '', lab = window.OALessonLab;
    var link = function (id) { var x = lab && lab.sourceOf(e, id); return x && x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.publisher || x.title) + '</a>' : ''; };
    var said = lab ? lab.quotesOf(s) : [];
    if (said.length) h += '<details class="lab-more"><summary>In their own words</summary>' + said.map(function (q) {
      return '<blockquote class="lab-quote">' + esc(q.quote) + '<cite>' + esc(q.speaker) + (q.date ? ', ' + esc(q.date) : '') + link(q.source_id) + '</cite></blockquote>'; }).join('') + '</details>';
    var disp = ((e.sections || {}).what_is_disputed || []).filter(function (d) { return d.question && (d.positions || []).length; });
    if (disp.length) h += '<details class="lab-more"><summary>What is disputed</summary>' + disp.map(function (d) {
      return '<p><b>' + esc(d.question) + '</b></p><details class="lab-views"><summary>What do you think? Then see what the sources say</summary><ul>' +
        d.positions.map(function (p) { return '<li>' + esc(p.view) + link(p.source_id) + '</li>'; }).join('') + '</ul></details>'; }).join('') + '</details>';
    var who = e._stop ? [] : peopleFor(e.id);
    if (who.length) h += '<details class="lab-more"><summary>' + (who.length === 1 ? 'One person\'s story' : 'People\'s stories') + '</summary>' + who.map(function (p) {
      return '<p><button type="button" class="link" data-lab-person="' + esc(p.id) + '">' + esc(p.name) + '</button> ' + esc(p.role || '') + '</p>'; }).join('') + '</details>';
    var r = reflectOf(e);
    if (r) h += '<details class="lab-more"' + (study.notes[e.id] ? ' open' : '') + '><summary>Think about it</summary><div class="reflect"><p>' + esc(r) + '</p><label class="visually-hidden" for="lab-note">Your thoughts</label>' +
      '<textarea id="lab-note" placeholder="Write a sentence or two. Your notes stay on this device.">' + esc(study.notes[e.id] || '') + '</textarea></div></details>';
    return h ? '<div class="lab-deeper">' + h + '</div>' : '';
  }
  function renderRead(s, i, body) {
    var p = tour.plan[i], lab = window.OALessonLab, on = interactive();
    body.innerHTML = figureHtml(s.event, !s.image, s.image) + '<p>' + esc(s.text) + '</p>' +
      (s.sources.length ? '<div class="tour-sources"><h4>Primary sources</h4><ul>' + s.sources.map(function (x) {
        return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a>' + (x.note ? ' <span class="notes">' + esc(x.note) + '</span>' : '') + '</li>';
      }).join('') + '</ul></div>' : '') +
      '<div id="lab-after"></div>' + deeperHtml(s);
    var after = $('lab-after');
    // A skipped first guess comes back here as a normal question.
    if (on && s.q && (p.after === 'quiz' || study.answers[s.qkey] == null)) { after.innerHTML = quizHtml(s.event, s.q, s.qkey); bindLearning(s.event, after, s.q, s.qkey); }
    else if (on && p.after === 'source') {
      var r = lab.sourceRound(s), key = labKey('source:' + i);
      lab.mountChoice(after, { heading: 'Check the record', prompt: 'You want to see the evidence for yourself. Which of these is a primary record?',
        options: r.options.map(function (x) { return esc(x.title) + '<small>' + esc(x.publisher || '') + '</small>'; }), answer: r.answer,
        explain: 'A primary record comes from the time, or from the people and institutions involved. <a href="' + esc(r.right.url) + '" target="_blank" rel="noopener">Open it</a>.' },
        study.lab[key], function (k) { study.lab[key] = k; saveStudy(); });
    }
    var note = $('lab-note'), timer;
    if (note) note.addEventListener('input', function () { study.notes[s.event.id] = note.value; clearTimeout(timer); timer = setTimeout(saveStudy, 400); });
    Array.prototype.forEach.call(body.querySelectorAll('[data-lab-person]'), function (b) {
      b.addEventListener('click', function () { openPerson(b.getAttribute('data-lab-person'), { noFly: true }); if (window.innerWidth <= 700) $('tour').hidden = true; });
    });
  }
  // A checkpoint recalls the stops since the last one: put them in order, then "Who said it?"
  function renderCheck(i, body) {
    var lab = window.OALessonLab, from = tour.plan[i].check, last = i === tour.steps.length - 1;
    var asked = [], quotes = [];
    for (var k = 0; k <= i; k++) if (tour.plan[k].check != null) {
      quotes = lab.quoteRounds(tour.steps, tour.plan[k].check, k, 2, tour.name, asked);
      asked = asked.concat(quotes.map(function (q) { return q.event.id; }));
    }
    var order = lab.orderRound(tour.steps, from, i, last ? 5 : 4, tour.name + i);
    body.innerHTML = '<p>' + (last ? 'One last look back over the whole lesson.' : 'A pause to look back at what you have read.') + '</p>';
    var slot = function () { var d = document.createElement('div'); body.appendChild(d); return d; };
    var save = function (key) { return function (v) { study.lab[key] = v; saveStudy(); }; };
    if (order) { var ok = labKey('order:' + i); lab.mountOrder(slot(), order, study.lab[ok], save(ok)); }
    quotes.forEach(function (q) {
      var qk = labKey('quote:' + q.event.id);
      lab.mountChoice(slot(), { heading: 'Who said it?', prompt: 'These words are in the record. Whose are they?', quote: q.quote, options: q.options.map(esc), answer: q.answer,
        explain: esc(q.speaker) + (q.date ? ', ' + esc(q.date) : '') + '. From: ' + esc(q.event.title) + '.' + (q.source && q.source.url ? ' <a href="' + esc(q.source.url) + '" target="_blank" rel="noopener">See the source</a>.' : '') },
        study.lab[qk], save(qk));
    });
  }
  function renderMapNote() {
    var n = lessonEvents().length, all = tour.showAll;
    $('tour-map-note').textContent = all ? 'The map shows your usual events as well.' : 'The map shows only this lesson.';
    $('tour-all').textContent = all ? 'Show only this lesson' : 'Show other events';
    $('tour-all').setAttribute('aria-pressed', String(!!all));
    return n;
  }
  function renderTour() {
    var n = tour.steps.length, i = tour.i, phase = tour.phase;
    var intro = i < 0, outro = i >= n, s = tour.steps[i], body = $('tour-body');
    saveProgress();
    $('tour').hidden = false; $('story').hidden = true; state.event = ''; state.person = '';
    if (window.OAIcons) window.OAIcons.setActive(s ? s.event.id : null);
    if (window.OAAtlas) window.OAAtlas.closeCluster(false);
    tour.hidden = phase === 'find' ? s.event.id : null;
    tourEventId = s && phase !== 'find' ? s.event.id : null;
    document.body.classList.toggle('tour-finding', phase === 'find');
    $('tour').setAttribute('data-phase', intro ? 'intro' : outro ? 'end' : phase);
    renderDots(); renderMapNote();
    $('tour-back').disabled = intro;
    $('tour-read').hidden = phase !== 'read' || !!s.event._stop;
    $('tour-map').hidden = phase === 'find' || phase === 'check';
    $('tour-next').innerHTML = intro ? 'Begin &rarr;' : outro ? 'Back to lessons' : phase === 'guess' ? (study.answers[s.qkey] != null ? 'Read what happened &rarr;' : 'Skip the guess') :
      phase === 'read' && interactive() && tour.plan[i].check != null ? 'Checkpoint &rarr;' : i === n - 1 ? 'See my results &rarr;' : 'Next &rarr;';
    update();
    if (globe) globe.pointsData([]);
    if (intro) {
      $('tour-step').textContent = 'Lesson · ' + n + ' stops';
      $('tour-title').textContent = tour.def.title;
      var on = study.mode !== 'read';
      body.innerHTML = '<p>' + esc(tour.def.intro) + '</p><fieldset class="lab-mode"><legend>How do you want to go through it?</legend>' +
        '<label><input type="radio" name="lab-mode" value="do"' + (on ? ' checked' : '') + '><span><b>Interactive</b> Find places on the globe, make first guesses and check what you remember.</span></label>' +
        '<label><input type="radio" name="lab-mode" value="read"' + (on ? '' : ' checked') + '><span><b>Read only</b> Move from stop to stop without questions.</span></label></fieldset>';
      Array.prototype.forEach.call(body.querySelectorAll('[name="lab-mode"]'), function (r) { r.addEventListener('change', function () { study.mode = r.value; saveStudy(); }); });
      if (globe) { globe.arcsData([]); if (tour.def.start) { globe.controls().autoRotate = false; flyOut(tour.def.start); } }
    } else if (outro) {
      $('tour-step').textContent = 'Lesson complete';
      $('tour-title').textContent = 'Looking back';
      body.innerHTML = summaryHtml(); bindSummary(body);
      if (globe) globe.arcsData(tour.steps.slice(1).map(function (x, k) { return arcBetween(tour.steps[k].event, x.event); }));
      flyOut(tour.def.start ? { lat: tour.def.start.lat, lng: tour.def.start.lng, altitude: Math.max(2.2, tour.def.start.altitude || 2.2) } : { lat: 30, lng: -100, altitude: 2.6 });
    } else {
      $('tour-step').textContent = 'Stop ' + (i + 1) + ' of ' + n + (s.chapter ? ' · ' + s.chapter : '') + (phase === 'check' ? '' : ' · ' + s.event.date.display);
      $('tour-title').textContent = phase === 'check' ? 'Checkpoint' : s.event.title;
      if (phase === 'find') { renderFind(); if (globe) { globe.arcsData([]); flyOut(); } }
      else if (phase === 'guess') {
        body.innerHTML = '<p class="notes">Before you read, take a guess. It is fine to be wrong.</p><div id="lab-guess"></div>';
        var g = $('lab-guess'); g.innerHTML = quizHtml(s.event, s.q, s.qkey, 'First guess'); bindLearning(s.event, g, s.q, s.qkey, 'First guess');
        g.addEventListener('click', function () { if (study.answers[s.qkey] != null) $('tour-next').innerHTML = 'Read what happened &rarr;'; });
      } else if (phase === 'check') renderCheck(i, body);
      else renderRead(s, i, body);
      if (globe && (phase === 'guess' || phase === 'read')) {
        globe.arcsData(i > 0 ? [arcBetween(tour.steps[i - 1].event, s.event)] : []);
        flyTo(s.event);
      } else if (globe && phase === 'check') {
        globe.arcsData(tour.steps.slice(1, i + 1).map(function (x, k) { return arcBetween(tour.steps[k].event, x.event); })); flyOut();
      }
    }
    $('tour').scrollTop = 0;
  }
  function arcBetween(a, b) {
    return { startLat: plat(a), startLng: plng(a), endLat: plat(b), endLng: plng(b) };
  }
  function setupTour() {
    $('tour-next').addEventListener('click', tourNext);
    $('tour-back').addEventListener('click', tourBack);
    $('tour-exit').addEventListener('click', function () { endTour(); });
    $('tour-dots').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-i]'); if (b) goTo(parseInt(b.getAttribute('data-i'), 10));
    });
    $('tour-read').addEventListener('click', function () {
      var s = tour.steps[tour.i]; if (s) openStory(s.event.id, { noFly: true });
    });
    $('tour-all').addEventListener('click', function () { tour.showAll = !tour.showAll; update(); renderMapNote(); });
    $('about-tour').addEventListener('click', openLessons);
    document.addEventListener('keydown', function (ev) {
      if (!tour.active || !$('story').hidden || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (ev.key === 'ArrowRight') $('tour-next').click();
      if (ev.key === 'ArrowLeft') $('tour-back').click();
    });
  }
  var tourEventId = null;
  var closeAboutPanel = function () {};
  document.addEventListener('click',function(ev){var ref=ev.target.closest('[data-source-ref]');if(!ref)return;var target=document.getElementById(ref.dataset.sourceRef);if(target){ev.preventDefault();target.scrollIntoView({block:'center'});target.focus({preventScroll:true});}});

  /* ---------- Update loop ---------- */
  // "<question> · N on the globe · Evidence Vault · Clear" while a Theia search is filtering the map.
  function renderAskChip() {
    var chip = $('ask-chip'), input = $('theia-q');
    if (!chip) {
      chip = document.createElement('div'); chip.id = 'ask-chip'; chip.className = 'ask-chip'; chip.setAttribute('role', 'status');
      document.body.appendChild(chip);
      chip.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-ask-clear]')) { if (input) input.value = ''; window.OurAtrocities.clearFilters(); }
        else if (ev.target.closest('[data-ask-edit]') && window.Theia) window.Theia.edit();
      });
    }
    var query = state.ask || state.q;
    // The search bar always shows what the globe is filtered by, except while the reader is typing in it.
    if (input && document.activeElement !== input) input.value = query;
    chip.hidden = !query;
    if (!query) return;
    var ready = state.ask ? !!askIds() : !!filterSearchIds();
    var label = state.ask && askCache.corrected || query;
    chip.innerHTML = '<span class="theia-eye" aria-hidden="true"></span><button type="button" class="ask-q" data-ask-edit title="Change this search">' + esc(label) + '</button>' +
      '<span class="ask-n">' + (!ready ? 'Looking\u2026' : shown.length ? shown.length + ' on the globe' : 'Nothing on the globe') + '</span>' +
      '<a class="ask-lib" href="index.html?q=' + encodeURIComponent(label) + '">Evidence Vault</a>' +
      '<button type="button" class="ask-clear" data-ask-clear aria-label="Clear the search from the globe">Clear</button>';
  }
  // What stands on the map: the records that match, or on a clean Earth only those of the place or record being read.
  var mapped = [], totals = null;
  // More than this many records come as one number for each region, then for each country, until the reader asks for all of them.
  var CROWD = 40, REGION_AT = { 'North America': [44, -101], 'Central America & Caribbean': [15, -84], 'South America': [-14, -58], 'Europe': [51, 13], 'Middle East & North Africa': [27, 31], 'Sub-Saharan Africa': [-4, 23], 'Central & South Asia': [27, 75], 'East & Southeast Asia': [28, 113], 'Oceania & Pacific': [-14, 150] };
  function makeTotals() {
    if (tour.active || state.quiet || state.totals !== 'on' || shown.length <= CROWD || state.usstate.length) return null;
    var region = state.region.length === 1 ? state.region[0] : '', k = region || state.country.length ? 'country' : 'region', out = [];
    result().counts(k).forEach(function (n, v) {
      if (state[k].length ? state[k].indexOf(v) === -1 : region && regionOfCountry[v] !== region) return;
      var at = REGION_AT[v]; if (k === 'country') { var own = shown.filter(function (e) { return countries(e)[0] === v; }); if (!own.length) return; at = [own.reduce(function (t, e) { return t + plat(e); }, 0) / own.length, own.reduce(function (t, e) { return t + plng(e); }, 0) / own.length]; }
      if (at) out.push({ total: k, id: 'total-' + k + '-' + v + '-' + n, name: v, n: n, location: { lat: at[0], lng: at[1] } });
    });
    return out.length ? out : null;
  }
  // What an answer would leave, shown on the Earth while the pointer or the keyboard rests on it.
  var glimpsed = false, turnedFrom = null;
  function turnTo(at) { if (!globe || window.OAAtlas && window.OAAtlas.mode() !== 'globe') return; flight++; globe.pointOfView(at, window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion() ? 0 : 700); }
  function glimpse(k, v) {
    if (!k) { if (!glimpsed) return; glimpsed = false; if (turnedFrom) { turnTo(turnedFrom); turnedFrom = null; } setMapped(); setNodes(mapped); if (window.OAAtlas) window.OAAtlas.update(mapped, state.event, totals); return; }
    var was = state, all = shown, keptAnswer = answer, keptKey = answerKey; glimpsed = true;
    state = Object.assign({}, was, { quiet: false, totals: 'on', join: {} }); if (k === 'period') { state.from = v[0]; state.to = v[1]; } else if (k === 'section') { FACETS.forEach(function (f) { if (f.k !== 'section') state[f.k] = []; }); state.from = state.to = null; state.ask = state.q = ''; state.section = v === 'history' ? '' : v; } else state[k] = [v];
    try { shown = result().records; setMapped(); if (!totals) mapped = shown; setNodes(mapped); if (window.OAAtlas) window.OAAtlas.update(mapped, was.event, totals);
      // The Earth turns to the place the answer names.
      var to = k === 'region' ? REGION_AT[v] : k === 'country' && totals && [totals[0].location.lat, totals[0].location.lng] || k === 'country' && shown[0] && [plat(shown[0]), plng(shown[0])];
      if (to && globe) { var p = globe.pointOfView(); turnedFrom = turnedFrom || { lat: p.lat, lng: p.lng }; turnTo({ lat: to[0], lng: to[1] }); }
    } finally { state = was; shown = all; answer = keptAnswer; answerKey = keptKey; }
  }
  // A journey that is only looked at shows its stops on the Earth. Null brings back what was there.
  function previewStops(stops) {
    if (!stops) { glimpse(''); return; }
    var ids = {}; stops.forEach(function (s) { if (s.id) ids[s.id] = 1; }); glimpsed = true; totals = null; mapped = events.filter(function (e) { return ids[e.id]; }); setNodes(mapped); if (window.OAAtlas) window.OAAtlas.update(mapped, state.event, null);
    var x = 0, y = 0, z = 0, rad = Math.PI / 180; stops.forEach(function (s) { if (s.lat == null) return; var c = Math.cos(s.lat * rad); x += c * Math.cos(s.lng * rad); y += c * Math.sin(s.lng * rad); z += Math.sin(s.lat * rad); });
    if (globe && (x || y || z)) { var p = globe.pointOfView(); turnedFrom = turnedFrom || { lat: p.lat, lng: p.lng }; turnTo({ lat: Math.max(-50, Math.min(55, Math.atan2(z, Math.hypot(x, y)) / rad)), lng: Math.atan2(y, x) / rad }); }
  }
  function chooseTotal(t) { glimpsed = false; picked = true; if (totals && totals.length === 1) { showAll(); frameEvents(shown, shown[0]); return; } choose(t.total, [t.name]); frameEvents(shown, shown[0]); }
  function totalElement(t) {
    var el = document.createElement('div'), word = window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(t.name) : t.name; el.className = 'oa-total-anchor'; el.total = t;
    el.innerHTML = '<button type="button" class="oa-total" aria-label="' + esc(word + ': ' + t.n + ' ' + L('records', 'registros')) + '"><b>' + t.n + '</b><span>' + esc(word) + '</span></button>';
    if (window.OAAtlas) window.OAAtlas.bindMarker(el.firstChild);
    el.firstChild.addEventListener('click', function (ev) { ev.stopPropagation(); chooseTotal(t); });
    return el;
  }
  function setMapped() {
    totals = makeTotals();
    if (totals) { mapped = shown.filter(function (e) { return e.id === state.event; }); return; }
    if (tour.active || !state.quiet) { mapped = shown; return; }
    mapped = events.filter(function (e) { return e.id === state.event || state.focus.indexOf(e.id) !== -1; });
  }
  function showState() {
    var quiet = state.quiet && !tour.active, n = activeFilterCount(), body = document.body.classList;
    body.toggle('atlas-quiet', quiet); body.toggle('atlas-empty', quiet && !mapped.length);
    $('filter-count').textContent = n || ''; $('toggle-filters').setAttribute('aria-label', L('Research', 'Investigar') + (n ? ', ' + n + ' ' + L(n === 1 ? 'filter on' : 'filters on', n === 1 ? 'filtro activo' : 'filtros activos') : ''));
    if ($('topics').hidden) $('topics-open').hidden = tour.active;
    var period = state.from == null && state.to == null ? '' : fmtYear(state.from == null ? yearMin : state.from) + ' – ' + fmtYear(state.to == null ? yearMax : state.to);
    var small = function (id, t) { $(id).querySelector('small').textContent = t; }, say = function (v) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(v) : v; }, where = [state.usstate, state.country, state.region].find(function (v) { return v.length; }) || [];
    small('discover-period', period); small('discover-place', quiet || !where.length ? '' : where.length === 1 ? say(where[0]) : String(where.length));
    small('discover-subject', quiet || !SECTIONS[state.section] ? '' : say(SECTIONS[state.section].eyebrow));
    if (body.contains('timeline-open')) eraCounts();
    var s = $('oa-atlas-status-text'), of = result(), total = tour.active ? 0 : events.filter(inSection).length, browse = L('Browse all', 'Ver los') + ' ' + total + ' ' + L('records', 'registros'), tip = document.querySelector('[data-hint=records]');
    if (tip) tip.textContent = browse;   // on a clean Earth this button stands in the opening tip, and the mark at the top left steps aside
    s.textContent = quiet ? (mapped.length ? mapped.length + ' ' + L(mapped.length === 1 ? 'record on the map' : 'records on the map', mapped.length === 1 ? 'registro en el mapa' : 'registros en el mapa') : browse)
      : tour.active ? mapped.length + ' ' + L('records in this lesson', 'registros en esta lección') : of.n + ' ' + L(of.n === 1 ? 'record' : 'records', of.n === 1 ? 'registro' : 'registros') + (n ? ' ' + L('of', 'de') + ' ' + total : '') + (n ? ' · ' + n + ' ' + L(n === 1 ? 'filter' : 'filters', n === 1 ? 'filtro' : 'filtros') : '');
    $('oa-show-all').hidden = !totals; if (totals) { s.textContent = of.n + ' ' + L('records, by ', 'registros, por ') + (totals[0].total === 'region' ? L('region', 'región') : L('country', 'país')); $('oa-show-all').textContent = L('Show each one', 'Mostrar cada uno'); }
    if (window.OAAtlasResearch) window.OAAtlasResearch.changed();
  }
  function update() {
    glimpsed = false; turnedFrom = null;
    // Moving the timeline by hand ends "Only records from this year".
    if (beforeOnly && ((state.from == null ? yearMin : state.from) !== Math.max(yearMin, state.borders) || (state.to == null ? yearMax : state.to) !== Math.max(yearMin, state.borders))) { beforeOnly = null; $('b-only').checked = false; }
    shown = tour.active ? lessonEvents() : result().records;
    setMapped(); rememberFilters();
    if (globe) setNodes(mapped);
    if (window.OAAtlas) window.OAAtlas.update(mapped,state.event,totals);
    if (window.OALayers) window.OALayers.changed();
    if (tour.active) markLessonStops();
    renderHistogram();
    if (state.color !== "party") renderLegend();
    if (!$('topics').hidden) renderTopics();
    showState();
    renderAskChip();
    writeHash();
  }

  function init(data) {
    events = data.filter(function (e) { return e.location && typeof e.location.lat === 'number'; }); filterIndex = null; answerKey = '';
    events.forEach(function (e) { if (e.parent) hasChildren[e.parent] = true; if (provinces[e.id]) e._admin = provinces[e.id]; });
    var expedition = expeditionLink(); var lessonLink = lessonFromHash();   // read before writeHash() rewrites the address
    state = readHash();
    setupFilters();
    setupTimeline();
    var closeAbout = setupAbout();
    closeAboutPanel = closeAbout;
    setupTour();
    setupTopics();
    renderLegend();
    if (window.OAAtlas) window.OAAtlas.connect({
      color:function(e){ return markerColor(e); },
      open:function(id){ var e = tour.active && tour.steps.map(function (s) { return s.event; }).find(function (x) { return x.id === id; }); if (e) markerClick(e); else openStory(id); },
      cluster:function(){ if(globe)globe.controls().autoRotate=false; $('story').hidden=true;document.body.classList.remove('story-open');state.event='';showArea(null);state.person='';writeHash();if(window.OAIcons)window.OAIcons.setActive(null);closeFilters();showTopics(false);discover(''); },
      list:function(){ return {all:shown,total:events.filter(inSection).length}; },
      records:function(){ openResearch('records'); },
      total:function(t){ chooseTotal(t); },

      photo:function(e){ return photoHidden[e.id]?null:(media[e.id]||[])[0]||e.image||null; },
      photosReady:function(){ return Promise.all([rowPhotos(), photosIn]); },
      center:function(){ return globe?globeDisc():null; },
      view:function(){ return globe?globe.pointOfView():null; },
      look:function(v){ if(globe){flight++;globe.pointOfView(v,0);} },
      clusterOpen:function(at){ if(window.OAAtlas.mode()==='globe')bringIntoView(at); },
      zoomGroup:function(at){ if(globe){flight++;globe.pointOfView(framing({location:at},Math.max(.16,globe.pointOfView().altitude*.48)),650);} },
      area:function(id){ showArea(id ? events.find(function(x){return x.id===id;}) : openRecord()); },
      border:function(f,lng,lat){ openBorder(f,lng,lat); },
      place:function(name,kind){ var f=placeFeatures && (kind==='state'?placeFeatures.states:placeFeatures.countries).find(function(x){return x.properties.name===name;}); if(f)openPlace(f); },
      mode:function(mode,tools){if(globe){if(mode==='globe'){if(tools){labelsVisible=tools.querySelector('[data-map-action=labels]').getAttribute('aria-pressed')==='true';bordersVisible=tools.querySelector('[data-map-action=borders]').getAttribute('aria-pressed')==='true';updateAtlasLabels();globe.polygonStrokeColor(globe.polygonStrokeColor());}globe.resumeAnimation && globe.resumeAnimation(); globe.width(innerWidth).height(innerHeight);}else {globe.pauseAnimation && globe.pauseAnimation();}resting=false;rest();}},
      layers:function(options,historical){
        if(!globe)return;var P=window.OAPrefs||{};
        if(globe.__oaBase!==options.base){globe.__oaBase=options.base;globe.globeImageUrl(options.base==='terrain'?'assets/img/earth-topology.webp':(P.lite&&P.lite()?'assets/img/earth-blue-marble-lite.webp':'assets/img/earth-blue-marble.webp'));}
        if(typeof globe.pathsData==='function')globe.pathsData(historical?historical.paths:[]).pathPoints(function(r){return r;}).pathPointLat(function(p){return p[1];}).pathPointLng(function(p){return p[0];}).pathPointAlt(.009).pathColor(function(){return '#ddb479';}).pathStroke(null);
        renderClustered(true);updateAtlasLabels();
      },
      zoom:function(factor,x,y){if(!globe)return;if(window.OAMotion)window.OAMotion.stop();var p=globe.pointOfView();globe.controls().autoRotate=false;
        // From nearby, the spot under the pointer stays under the pointer.
        if(factor>1&&p.altitude<.6&&Number.isFinite(x)&&Number.isFinite(y)){
          var disc=globeDisc(),deg=p.altitude*Math.tan(globe.camera().fov*Math.PI/360)*2/window.innerHeight*180/Math.PI,k=1-1/factor;
          p.lat=Math.max(-85,Math.min(85,p.lat-(y-disc.y)*deg*k));p.lng+=(x-disc.x)*deg*k/Math.max(.1,Math.cos(p.lat*Math.PI/180));
        }
        globe.pointOfView({lat:p.lat,lng:p.lng,altitude:Math.max(lowest(p),Math.min(4,p.altitude/factor))},0);
      },
      action:function(k,b){if(!globe)return;var p=globe.pointOfView(), controls=globe.controls();
        if(window.OAMotion&&k!=='labels'&&k!=='borders'&&k!=='markers')window.OAMotion.stop();
        if(k==='plus'||k==='minus')globe.pointOfView({lat:p.lat,lng:p.lng,altitude:Math.max(lowest(p),Math.min(4,p.altitude*(p.altitude<.13?(k==='plus'?.5:2):k==='plus'?.65:1.5)))},350);
        if(k==='home')globe.pointOfView({lat:39,lng:-98,altitude:2.3},650);
        if(k==='labels'){labelsVisible=!labelsVisible;b.setAttribute('aria-pressed',String(labelsVisible));updateAtlasLabels();}
        if(k==='borders'){bordersVisible=!bordersVisible;b.setAttribute('aria-pressed',String(bordersVisible));globe.polygonStrokeColor(globe.polygonStrokeColor());if(borderLayer&&borderData)borderLayer.lines(bordersVisible);}
        if(k==='markers'&&!window.OAIcons){b.disabled=true;return;}
        if(k==='markers'&&window.OAIcons){use3DIcons=!use3DIcons;b.setAttribute('aria-pressed',String(use3DIcons));renderClustered(true);}
        if(k==='rotate'){controls.autoRotate=!controls.autoRotate;b.setAttribute('aria-pressed',String(controls.autoRotate));}
      }
    });
    if ($('oa-layer-panel')) $('oa-layer-panel').addEventListener('toggle', function () { if (this.open) layersReady().catch(function () {}); });
    if (!TEXT_VIEW) {
      try {
        setupGlobe();
        if(window.OAAtlas) {
          // Wait until the renderer has loaded the plane texture, with a fallback for a failed image.
          var checks=0;
          var timer=setInterval(function(){checks++;
            try { if(globe && globe.globeMaterial().map && globe.globeMaterial().map.image){clearInterval(timer);window.OAAtlas.ready();requestAnimationFrame(function(){finishEarth();});} }
            catch(e){}
            if(checks>100){clearInterval(timer);window.OAAtlas.fail('The Earth texture did not finish loading. Try the 2D map or the list of records.');}
          },100);
        }
      } catch (err) {
        globe = null; console.warn('Globe unavailable:', err);
        if(window.OAAtlas) window.OAAtlas.fail('WebGL could not initialize. You can still use the 2D map or the list of records.');
        else $('globe').innerHTML = '<p class="noscript">The globe is unavailable. <a href="index.html">Open the Evidence Vault</a>.</p>';
        if(window.topojson && window.OAAtlas)Promise.all([getJson('assets/vendor/countries-110m.json'),getJson('assets/vendor/us-states-10m.json').catch(function(){return null;})]).then(function(res){
          var f=topojson.feature(res[0],res[0].objects.countries).features,st=res[1]?topojson.feature(res[1],res[1].objects.states).features:[];
          f.forEach(function(x){x.properties.kind='country';});st.forEach(function(x){x.properties.kind='state';});
          placeFeatures={countries:f,states:st};assignPlaces();window.OAAtlas.features(f,window.OAAtlas.geographicLabels(f.concat(st)),st);
        }).catch(function(){});
      }
    }
    setupBorders();
    startMotion();
    fitSectionToEvent();
    if (state.from != null || state.to != null || state.borders != null) { landed = true; openTimeline(true); }
    syncControls();
    update();
    // Nothing opens on its own: a reload of the home page drops a story left in the address bar, and the
    // topics panel stays closed until the reader asks for it. Personal story pages (people/<id>.html) still open their story.
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (nav.type === 'reload' && !TEXT_VIEW && !window.OA_START && (state.event || state.person)) { state.event = ''; state.person = ''; writeHash(); }
    if (state.event) openStory(state.event, { noFly: !!(sharedView && sharedView.at) }); else if (state.person) openPerson(state.person); else $('story').hidden = true;
    document.documentElement.classList.remove('oa-fresh');
    showTopics(false);
    applyView(sharedView);
    setupOnThisDay();
    setupLegend();
    var views = document.querySelector('.views');
    $('more-btn').addEventListener('click', function (ev) {
      ev.stopPropagation(); var open = !views.classList.contains('more-open');
      views.classList.toggle('more-open', open); this.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (ev) {
      if (views.classList.contains('more-open') && !ev.target.closest('#more-menu')) { views.classList.remove('more-open'); $('more-btn').setAttribute('aria-expanded', 'false'); }
      else if (ev.target.closest('#more-menu button')) { views.classList.remove('more-open'); $('more-btn').setAttribute('aria-expanded', 'false'); }
    });
    // Hide the legend and timeline while a story is open.
    var syncOpen = function () { document.body.classList.toggle('story-open', !$('story').hidden); if(window.OAAtlas) window.OAAtlas.enrichStory($('story')); };
    new MutationObserver(syncOpen).observe($('story'), { attributes: true, attributeFilter: ['hidden'], childList:true }); syncOpen();
    if (/[#&]lessons\b/.test(location.hash)) openLessons();
    if (lessonLink) startTour(lessonLink, true);
    if (expedition) { writeHash(); openExpedition(expedition.id, expedition.stop, expedition.line, expedition.film); }
    window.addEventListener('hashchange', function () {
      knownHash = location.hash;
      var trip = /[#&]travel=([\w-]+)/.exec(location.hash);
      if (trip && window.OAMotion) { writeHash(); window.OAMotion.travel({ place: trip[1], pace: 'standard' }); return; }
      var journey = expeditionLink(); if (journey) { writeHash(); openExpedition(journey.id, journey.stop, journey.line, journey.film); return; }
      var link = lessonFromHash();
      if (link) { startTour(link, true); return; }
      if (tour.active) endTour();
      state = readHash(); fitSectionToEvent(); syncControls(); renderLegend(); refreshColors(); update();
      if (window.OABorders && window.OABorders.wanted() !== state.borders) window.OABorders.set(state.borders, true);
      if (window.OARecon && window.OARecon.spec() !== state.recon || !window.OARecon && state.recon && window.OABorders) { var spec = state.recon; window.OABorders.reconstruction().then(function (r) { if (r) r.open(spec); }); }
      var view = sharedView;
      if (state.event) openStory(state.event, { noFly: !!(view && view.at) }); else if (state.person) openPerson(state.person); else if (!$('story').hidden) closeStory();
      showTopics(false);
      applyView(view);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var sm = $('share-modal'), od = $('otd');
      if (sm && !sm.hidden) { window.OACards.close(); return; }
      if (od && !od.hidden) { od.hidden = true; return; }
      if (!$('about').hidden) closeAbout(); else if ($('filters').classList.contains('open') && ($('story').hidden || $('filters').contains(document.activeElement))) { closeFilters(); $('toggle-filters').focus(); } else if (way) { var b = document.querySelector('[data-discover="' + way + '"]'); discover(''); b.focus(); } else if (!$('story').hidden) closeStory(); else if (tour.active) endTour();
    });
  }

  function getMain(u, opts) { return fetch(u, opts).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  // Start every data request at once; nothing waits on anything else.
  var getOpt = function (u, dflt, opts) { return fetch(u, opts).then(function (r) { return r.ok ? r.json() : dflt; }).catch(function () { return dflt; }); };
  var pending = {
    tours: getOpt('data/tours.json', {}), places: getOpt('data/places.json', null),
    learning: getOpt('data/learning.json', {}), where: getOpt('data/map-places.json', null), admin: getOpt('data/map-admin.json', null), media: getOpt('data/media.json', {}, { priority: 'low' }),
    expansion: getOpt('data/expansion.json', []), good: getOpt('data/good.json', null), patches: getOpt('data/current-patches.json', null), people: getOpt('data/people.json', null), portraits:getOpt('data/portraits.json', {}),
    events: getMain(window.OA_WHOLE ? 'data/events.json' : 'data/events-list.json')
  };
  // Photographs are only for lists and records, so the map does not wait for them.
  var photosIn = pending.media.then(function (m) { media = m.events || {}; });
  Promise.all([pending.tours, pending.places, pending.learning, pending.where, pending.admin])
    .then(function (res) {
      if (window.OAPlaces) window.OAPlaces.load(res[3]);
      provinces = (res[4] && res[4].records) || {};
      tours = res[0] || {};
      var pl = res[1]; if (pl) places = { aliases: pl.aliases || {}, states: pl.states || {}, countries: pl.countries || {} };
      learning = (res[2] && res[2].events) || {};
      return pending.events;
    })
    .then(function (main) {
      return Promise.all([pending.good, pending.patches, pending.people, pending.expansion, pending.portraits]).then(function (extra) {
        people = (extra[2] && (extra[2].people || (Array.isArray(extra[2]) ? extra[2] : []))) || [];
        people.forEach(function(p){if(extra[4]&&extra[4][p.id])p.portrait=extra[4][p.id];});
        patches = extra[1];
        if (!window.OA_WHOLE) main.forEach(function (e) { brief[e.id] = 1; });
        allRecords = Story.merge(main, extra[3], extra[0], patches);
        // A link to one record: its file is already on its way (atlas.html), so the record is there when the Atlas opens.
        var one = /[#&]event=([\w-]+)/.exec(location.hash);
        return one && brief[one[1]] ? fillRecord(one[1]).then(function () { return allRecords; }, function () { return allRecords; }) : allRecords;
      });
    })
    .then(init)
    .then(function () { var early = window.OAEarly; if (!early) return; document.removeEventListener('click', early.keep, true); if (early.of) early.of.click(); })   // a button pressed while this was loading
    .catch(function (err) {
      if(window.OAAtlas) window.OAAtlas.fail('The historical data could not be loaded. Open the Evidence Vault or try refreshing.');
      document.body.insertAdjacentHTML('beforeend', '<p class="noscript">Could not load the event data (' + esc(err.message) +
        '). If you opened this file directly, run a local web server instead, for example: python3 -m http.server</p>');
    });
})();
