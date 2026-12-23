/* Our Atrocities: globe, filters, story panel, sections and lessons. No build step. */
(function () {
  'use strict';

  var TYPES = [
    ['genocide', 'Genocide', '#d7263d'],
    ['massacre', 'Massacre', '#f46036'],
    ['war-crime', 'War crime', '#e0a458'],
    ['torture-detention', 'Torture and detention abuse', '#c45bd6'],
    ['forced-removal', 'Forced removal and internment', '#4f9dde'],
    ['enslavement-forced-labor', 'Enslavement and forced labor', '#b9c0cc'],
    ['repression', 'Repression', '#7bc47f'],
    ['famine', 'Famine', '#c9a227'],
    ['covert-intervention', 'Covert intervention', '#8a8fa3'],
    ['protest-resistance', 'Protest and resistance', '#f2e94e'],
    ['covert-program', 'Covert program', '#5fd3c6'],
    ['human-experimentation', 'Human experimentation', '#e86fa5'],
    ['conquest-occupation', 'Conquest and occupation', '#b07cf0'],
    ['rights-law', 'Rights and laws', '#6fd08c'],
    ['welfare-opportunity', 'Welfare and opportunity', '#a5dc6a'],
    ['humanitarian-aid', 'Humanitarian aid', '#43d3b0'],
    ['environment-health', 'Environment and health', '#8fe0a0'],
    ['redress-apology', 'Redress and apology', '#f0c85a'],
    ['justice-accountability', 'Justice and accountability', '#7fb7ff'],
    ['science-security', 'Science and security', '#9ad7ff']
  ];
  var GOOD_TYPES = ['rights-law', 'welfare-opportunity', 'humanitarian-aid', 'environment-health', 'redress-apology', 'justice-accountability', 'science-security'];
  var SECTIONS = {
    covert: { eyebrow: 'Secrets Exposed', title: 'Documented investigations', sub: 'Secret programs, interventions and cover-ups supported by records.' },
    claims: { eyebrow: 'Claims Observatory', title: 'Claims checked against the record', sub: 'Unproven and disproven claims are not established historical events.' },
    good: { eyebrow: 'Acts of Humanity', title: 'Accountability & human progress', sub: 'Justice, reforms, rights and advances, with their limits shown too.' },
    now: { eyebrow: 'Now', title: 'Current Events and Cases in Court', sub: 'Ongoing events, with dated updates and where the courts stand.' }
  };
  var FACTS_CFG = { eyebrow: 'Facts & Atrocities', title: 'Documented Atrocities', sub: 'Built from primary records, investigations and scholarship. Each card is a marker on the globe.' };
  var COURT_STAGES = { investigation: 'Under investigation', warrant: 'Arrest warrant', trial: 'On trial', verdict: 'Verdict', appeal: 'On appeal', closed: 'Closed' };
  var NOW_STATUS = { ongoing: 'Ongoing', 'in-court': 'In court', recent: 'Recent' };
  var COVERT_TYPES = ['covert-program', 'human-experimentation', 'covert-intervention'];
  var THEORY_LEVELS = ['unproven', 'disproven'];
  // The five evidence labels, used per allegation on claim cards (Joshua, Dec 18).
  var CLAIM_LABELS = { established: 'Established', 'well-documented': 'Well documented', contested: 'Contested', unproven: 'Unproven', disproven: 'Disproven' };
  var EVIDENCE = [
    ['established', 'Established'],
    ['well-documented', 'Well documented'],
    ['contested', 'Contested'],
    ['unproven', 'Unproven theory'],
    ['disproven', 'Disproven theory']
  ];
  var SECTION_TITLES = {
    what_happened: 'What happened',
    who_was_affected: 'Who was affected',
    what_the_records_show: 'What the records show',
    what_those_responsible_said: 'What those responsible said',
    what_is_disputed: 'What is disputed'
  };
  var TIER_NAMES = { 1: 'Primary record', 2: 'Investigation or scholarship', 3: 'Reference' };

  TYPES = TYPES.filter(function (t, i) { return TYPES.findIndex(function (x) { return x[0] === t[0]; }) === i; });
  var typeInfo = {};
  TYPES.forEach(function (t) { typeInfo[t[0]] = { label: t[1], color: t[2] }; });
  var evidenceLabel = {};
  EVIDENCE.forEach(function (e) { evidenceLabel[e[0]] = e[1]; });

  var $ = function (id) { return document.getElementById(id); };
  var events = [];
  var shown = [];
  var globe = null;
  var acknowledged = {};
  var state = defaultState();
  var partyColor = {};
  var PARTY_PALETTE = ['#e0a458', '#4f9dde', '#d7263d', '#7bc47f', '#c45bd6', '#f2e94e', '#f46036', '#5fd3c6', '#9b6b43', '#8a8fa3'];
  var zoomScale = 1, zoomTimer = null, atlasLabels = [], labelsVisible = true, bordersVisible=true, lastClusterSignature = '', markerList = [], atlasLabelRecords = [], use3DIcons = false;
  var learning = {}, media = {}, people = [];
  var placeFeatures = null, places = { aliases: {}, states: {}, countries: {} }, countryHistory = {}, stateHistory = {};
  var yearMin = 1500, yearMax = new Date().getFullYear();
  // "?view=text" shows the story as a plain reading page without the globe (the old
  // "Permanent page" link opened the same globe view, so it looked like a refresh).
  var TEXT_VIEW = /[?&]view=text\b/.test(location.search);
  if (TEXT_VIEW) document.documentElement.classList.add('text-view');
  // A browser refresh always starts fresh: no story open, camera over the U.S. On an event page
  // (events/<id>.html) the address returns to the Atlas, so the reload doesn't reopen that story.
  var NAV = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  if (NAV.type === 'reload' && !TEXT_VIEW) {
    if (window.OA_START) { window.OA_START = null; try { history.replaceState(null, '', new URL('atlas.html', document.baseURI)); } catch (e) {} }
    else if (/(^|[#&])(event|person)=/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  }
  // The timeline opens on 1992 to today (Joshua, Dec 18; was 1900). Older events (such as the Mongol conquests) appear when the
  // reader drags the timeline back, searches for them, or opens one directly.
  var DEFAULT_FROM = 1992;

  function defaultState() {
    return { ask: '', q: '', types: [], from: DEFAULT_FROM, to: null, party: '', country: '', usstate: '', usrole: '', region: '', has: [], killed: 0, evidence: [], out: [], event: '', color: 'type', covert: false, section: '' };
  }

  // How the United States relates to each event (Joshua, Dec 17: make the US-first lens explicit).
  var US_ROLES = [
    ['perpetrated', 'Perpetrated by the U.S.', 'The United States (or colonial powers on what is now U.S. soil) carried it out.'],
    ['backed', 'U.S.-backed or complicit', 'The United States supported those responsible: coups, funding, arms, training or diplomatic cover.'],
    ['response', 'U.S. witness, relief or response', 'The United States witnessed, reported, sent relief, responded or formally recognized it.'],
    ['none', 'Little or no U.S. role', 'Our sources show little or no direct U.S. role.']
  ];
  var US_ROLE = {}; US_ROLES.forEach(function (r) { US_ROLE[r[0]] = r; });
  // Region from the event's country (first listed); a few cross-border entries fall back to coordinates.
  var REGIONS = {
    'North America': ['United States', 'Canada', 'Mexico'],
    'Central America & Caribbean': ['Cuba', 'Dominican Republic', 'El Salvador', 'Guatemala', 'Haiti', 'Nicaragua', 'Panama', 'Honduras', 'Puerto Rico', 'Grenada', 'Jamaica'],
    'South America': ['Argentina', 'Chile', 'Venezuela', 'Brazil', 'Colombia', 'Peru', 'Bolivia', 'Paraguay', 'Uruguay', 'Ecuador'],
    'Europe': ['Austria', 'Belgium', 'Bosnia and Herzegovina', 'Czechia', 'East Germany', 'France', 'Germany', 'Kosovo', 'Netherlands', 'Poland', 'Russia', 'Soviet Union', 'Ukraine', 'United Kingdom', 'Serbia', 'Spain', 'Italy', 'Ireland'],
    'Middle East & North Africa': ['Iran', 'Iraq', 'Israel', 'Kuwait', 'Lebanon', 'Libya', 'Palestine', 'Saudi Arabia', 'Syria', 'Turkey', 'Yemen', 'Egypt', 'Algeria', 'Jordan'],
    'Sub-Saharan Africa': ['Benin', 'Democratic Republic of the Congo', 'Ethiopia', 'Mali', 'Namibia', 'Nigeria', 'Rwanda', 'Somalia', 'Sudan', 'Tanzania', 'Uganda', 'South Africa', 'Burundi', 'Kenya', 'Angola', 'Eritrea'],
    'Central & South Asia': ['Afghanistan', 'Bangladesh', 'India', 'Kazakhstan', 'Pakistan', 'Sri Lanka', 'Turkmenistan', 'Uzbekistan'],
    'East & Southeast Asia': ['Cambodia', 'China', 'Indonesia', 'Japan', 'Laos', 'Myanmar', 'North Korea', 'Philippines', 'South Korea', 'Thailand', 'Timor-Leste', 'Vietnam', 'Taiwan'],
    'Oceania & Pacific': ['Marshall Islands', 'Australia', 'New Zealand', 'Guam', 'Samoa']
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
  var hasChildren = {};
  function outWays() { return window.OAResearch ? window.OAResearch.cameOut : []; } // how a secret came out
  function hasFeature(e, k) {
    if (k === 't1') return (e.sources || []).some(function (s) { return s.tier === 1; });
    if (k === 'dc') return !!(e.declassified && e.declassified.length);
    if (k === 'ps') return typeof peopleFor === 'function' && peopleFor(e.id).length > 0;
    if (k === 'sub') return !!hasChildren[e.id];
    return true;
  }
  function usRole(e) { return e.us_role && US_ROLE[e.us_role.bucket] ? e.us_role.bucket : ''; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function yearOf(s) { var m = String(s || '').match(/-?\d{3,4}/); return m ? parseInt(m[0], 10) : null; }
  function startYear(e) { return yearOf(e.date && e.date.start); }
  function endYear(e) { return yearOf(e.date && e.date.end) || startYear(e); }
  function killedHigh(e) { var k = e.scale && e.scale.killed; return k ? (k.high || k.low || 0) : 0; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function killedText(e) {
    var k = e.scale && e.scale.killed;
    if (!k || (k.low == null && k.high == null)) return 'Not estimated';
    if (k.high == null) return 'At least ' + fmt(k.low);
    if (k.low == null) return 'Up to ' + fmt(k.high);
    return k.low === k.high ? fmt(k.low) : fmt(k.low) + ' to ' + fmt(k.high);
  }
  function markerColor(e) {
    if (isGood(e) && state.color !== 'party') return (typeInfo[e.type.primary] || {}).color || '#6fd08c';
    if (isTheory(e)) return e.evidence_strength === 'disproven' ? '#7a7f8c' : '#b8bcc8';
    if (state.color === 'party') return partyColor[parties(e)[0]] || '#ffffff';
    return (typeInfo[e.type.primary] || {}).color || '#ffffff';
  }
  function countries(e) {
    return String((e.location && e.location.country) || '').split(/\s*;\s*/).filter(Boolean);
  }
  var NO_PARTY = /^no state party$/i;
  function parties(e) { return (e.responsible || []).map(function (r) { return r.party; }).filter(function (p) { return p && !NO_PARTY.test(p); }); }

  /* ---------- URL state ---------- */
  function readHash() {
    var s = defaultState();
    var raw = location.hash.replace(/^#/, '');
    // Pre-rendered pages (events/<id>.html, people/<id>.html) start the app at their story.
    if (!raw && window.OA_START) raw = new URLSearchParams(window.OA_START).toString();
    var p = new URLSearchParams(raw);
    s.ask = p.get('ask') || '';
    s.q = s.ask ? '' : (p.get('q') || '');
    s.types = (p.get('type') || '').split(',').filter(Boolean);
    s.from = p.get('from') === 'all' ? null : p.get('from') ? parseInt(p.get('from'), 10) : DEFAULT_FROM;
    s.to = p.get('to') ? parseInt(p.get('to'), 10) : null;
    s.party = p.get('party') || '';
    s.country = p.get('country') || '';
    s.killed = parseInt(p.get('killed') || '0', 10) || 0;
    s.evidence = (p.get('evidence') || '').split(',').filter(Boolean);
    s.event = p.get('event') || '';
    s.person = p.get('person') || '';
    s.color = p.get('color') === 'party' ? 'party' : 'type';
    s.usstate = p.get('state') || '';
    s.usrole = US_ROLE[p.get('us')] ? p.get('us') : '';
    s.region = REGIONS[p.get('region')] ? p.get('region') : '';
    s.has = (p.get('has') || '').split(',').filter(function (k) { return ['t1', 'dc', 'ps', 'sub'].indexOf(k) !== -1; });
    s.out = (p.get('out') || '').split(',').filter(function (k) { return outWays().some(function (w) { return w[0] === k; }); });
    s.section = SECTIONS[p.get('section')] ? p.get('section') : '';
    s.covert = s.section === 'covert';
    return s;
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.ask) p.set('ask', state.ask);
    if (state.q) p.set('q', state.q);
    if (state.types.length) p.set('type', state.types.join(','));
    if (state.from == null) p.set('from', 'all');
    else if (state.from !== DEFAULT_FROM) p.set('from', state.from);
    if (state.to != null) p.set('to', state.to);
    if (state.party) p.set('party', state.party);
    if (state.country) p.set('country', state.country);
    if (state.killed) p.set('killed', state.killed);
    if (state.evidence.length) p.set('evidence', state.evidence.join(','));
    if (state.event) p.set('event', state.event);
    if (state.person) p.set('person', state.person);
    if (state.color === 'party') p.set('color', 'party');
    if (state.usstate) p.set('state', state.usstate);
    if (state.usrole) p.set('us', state.usrole);
    if (state.region) p.set('region', state.region);
    if (state.has.length) p.set('has', state.has.join(','));
    if (state.out.length) p.set('out', state.out.join(','));
    if (state.section) p.set('section', state.section);
    var h = p.toString();
    history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
  }

  /* ---------- Filtering ---------- */
  function isTheory(e) { return THEORY_LEVELS.indexOf(e.evidence_strength) !== -1; }
  function isCovert(e) {
    var ts = [e.type.primary].concat(e.type.secondary || []);
    return isTheory(e) || !!e.theory || !!e.corporate || ts.some(function (t) { return COVERT_TYPES.indexOf(t) !== -1; });
  }
  function isGood(e) { return e.kind === 'positive' || e.kind === 'good'; }
  function isNow(e) { return !!(e.current && e.current.status); }
  function inSection(e) {
    if (state.section === 'good') return isGood(e);
    if (state.section === 'claims') return !isGood(e) && isTheory(e);
    if (state.section === 'now') return isNow(e);
    if (isGood(e)) return false;
    if (state.covert) return isCovert(e) && !isTheory(e);
    return !isTheory(e);
  }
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
  function matches(e) {
    if (state.ask) { var ids = askIds(); return !ids || (!!ids[e.id] && filterRest(e)); }
    if (!inSection(e)) return false;
    if (state.section === 'now' || state.section === 'good' || state.section === 'claims') return filterRest(e);
    if (!state.covert && isTheory(e) && state.evidence.indexOf(e.evidence_strength) === -1) return false;
    if (!state.covert && e.theory && !parties(e).length) return false;
    return filterRest(e);
  }
  function filterRest(e) {
    if (state.usstate && e._state !== state.usstate) return false;
    if (state.usrole && usRole(e) !== state.usrole) return false;
    if (state.region && regionOf(e) !== state.region) return false;
    if (state.out.length && !(e.came_out || []).some(function (t) { return state.out.indexOf(t.how) !== -1; })) return false;
    for (var hi = 0; hi < state.has.length; hi++) if (!hasFeature(e, state.has[hi])) return false;
    if (state.q) {
      var hay = [e.title, e.location && e.location.name, e.location && e.location.country,
        (e.responsible || []).map(function (r) { return r.party + ' ' + (r.unit || ''); }).join(' ')].join(' ').toLowerCase();
      var ids=filterSearchIds();if(ids?!ids.has(e.id):hay.indexOf(state.q.toLowerCase())===-1)return false;
    }
    if (state.types.length) {
      var ts = [e.type.primary].concat(e.type.secondary || []);
      if (!ts.some(function (t) { return state.types.indexOf(t) !== -1; })) return false;
    }
    if (state.from != null && endYear(e) != null && endYear(e) < state.from) return false;
    if (state.to != null && startYear(e) != null && startYear(e) > state.to) return false;
    if (state.party && parties(e).indexOf(state.party) === -1) return false;
    if (state.country && countries(e).indexOf(state.country) === -1) return false;
    if (state.killed && killedHigh(e) < state.killed) return false;
    if (state.evidence.length && state.evidence.indexOf(e.evidence_strength) === -1) return false;
    return true;
  }
  function activeFilterCount() {
    var n = 0;
    if (state.ask) n++;
    if (state.q) n++;
    if (state.types.length) n++;
    if (state.from !== DEFAULT_FROM || state.to != null) n++;
    if (state.party) n++;
    if (state.country) n++;
    if (state.usstate) n++;
    if (state.usrole) n++;
    if (state.region) n++;
    n += state.has.length + state.out.length;
    if (state.killed) n++;
    if (state.evidence.length) n++;
    return n;
  }

  /* ---------- Filter controls ---------- */
  function fillChecks(container, items, withSwatch) {
    container.innerHTML = items.map(function (it) {
      var sw = withSwatch ? '<span class="swatch" style="background:' + it[2] + '"></span>' : '';
      var gl = withSwatch && window.OAIcons && window.OAIcons.glyphs[it[0]];
      if (gl) sw = '<span class="glyph" style="color:' + it[2] + '">' + gl + '</span>';
      return '<label><input type="checkbox" value="' + it[0] + '">' + sw + esc(it[1]) + '</label>';
    }).join('');
  }
  function buildChecks(container, items, key, withSwatch) {
    fillChecks(container, items, withSwatch);
    container.addEventListener('change', function () {
      state[key] = Array.prototype.slice.call(container.querySelectorAll('input:checked')).map(function (i) { return i.value; });
      update();
    });
  }
  // Keep the filter options relevant to the selected tab.
  function refreshFilterOptions() {
    var pool = events.filter(function (e) { return inSection(e) && (state.section === 'claims' || !isTheory(e)); });
    var usedT = {}, ps = {}, cs = {}, ss = {};
    pool.forEach(function (e) {
      [e.type.primary].concat(e.type.secondary || []).forEach(function (t) { usedT[t] = 1; });
      parties(e).forEach(function (p) { ps[p] = 1; }); countries(e).forEach(function (c) { cs[c] = 1; });
      if (e._state) ss[e._state] = 1;
    });
    fillChecks($('f-type'), TYPES.filter(function (t) { return usedT[t[0]]; }), true);
    var ev = {};
    events.filter(inSection).forEach(function (e) { ev[e.evidence_strength] = 1; });
    fillChecks($('f-evidence'), EVIDENCE.filter(function (x) { return ev[x[0]] && (state.section === 'claims' || THEORY_LEVELS.indexOf(x[0]) === -1); }), false);
    $('f-out').parentNode.hidden = state.section !== 'covert'; if (state.section !== 'covert') state.out = [];
    state.types = state.types.filter(function (t) { return usedT[t]; });
    if (state.section !== 'claims') state.evidence = state.evidence.filter(function (x) { return THEORY_LEVELS.indexOf(x) === -1; });
    var reset = function (id, label, values, key) {
      var sel = $(id); sel.innerHTML = '<option value="">' + label + '</option>'; fillSelect(sel, Object.keys(values));
      if (state[key] && !values[state[key]]) state[key] = '';
    };
    reset('f-party', 'Any', ps, 'party'); reset('f-country', 'Anywhere', cs, 'country'); reset('f-state', 'Any', ss, 'usstate');
    var good = state.section === 'good';
    $('f-party-label').firstChild.textContent = good ? 'Done by ' : 'Responsible party ';
    $('f-killed-field').hidden = true;
    if (good) state.killed = 0;
    $('f-state-field').hidden = !Object.keys(ss).length;
    $('f-usrole-field').hidden = good || !pool.some(usRole);
    if ($('f-usrole-field').hidden) state.usrole = '';
    var cfg = SECTIONS[state.section] || FACTS_CFG;
    $('filters-title').textContent = 'Filter: ' + cfg.eyebrow;
  }
  function fillSelect(sel, values) {
    values.sort().forEach(function (v) {
      var o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o);
    });
  }
  function syncControls() {
    $('f-from').value = state.from != null ? state.from : '';
    $('f-to').value = state.to != null ? state.to : '';
    $('f-party').value = state.party;
    $('f-country').value = state.country;
    $('f-killed').value = String(state.killed);
    $('f-color').value = state.color;
    $('f-state').value = state.usstate;
    $('f-usrole').value = state.usrole;
    $('f-region').value = state.region;
    Array.prototype.forEach.call($('f-has').querySelectorAll('input'), function (i) { i.checked = state.has.indexOf(i.value) !== -1; });
    document.body.classList.toggle('covert-mode', state.covert);
    document.body.classList.toggle('good-mode', state.section === 'good');
    document.body.classList.toggle('now-mode', state.section === 'now');
    Array.prototype.forEach.call(document.querySelectorAll('.section-btn'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-section') === state.section ? 'true' : 'false');
    });
    syncTimeline();
    Array.prototype.forEach.call($('f-type').querySelectorAll('input'), function (i) { i.checked = state.types.indexOf(i.value) !== -1; });
    Array.prototype.forEach.call($('f-evidence').querySelectorAll('input'), function (i) { i.checked = state.evidence.indexOf(i.value) !== -1; });
    Array.prototype.forEach.call($('f-out').querySelectorAll('input'), function (i) { i.checked = state.out.indexOf(i.value) !== -1; });
  }
  function setupFilters() {
    buildChecks($('f-type'), [], 'types', true);
    buildChecks($('f-evidence'), [], 'evidence', false);
    buildChecks($('f-out'), outWays(), 'out', false);
    refreshFilterOptions();
    var partyCount = {};
    events.forEach(function (e) { parties(e).forEach(function (p) { partyCount[p] = (partyCount[p] || 0) + 1; }); });
    Object.keys(partyCount).sort(function (a, b) { return partyCount[b] - partyCount[a] || a.localeCompare(b); })
      .forEach(function (p, i) { partyColor[p] = PARTY_PALETTE[i % PARTY_PALETTE.length]; });
    $('f-color').addEventListener('change', function () { state.color = this.value; renderLegend(); refreshColors(); writeHash(); });

    var years = events.map(startYear).filter(function (y) { return y != null; });
    yearMin = Math.floor(Math.min.apply(null, years) / 10) * 10;
    $('f-from').placeholder = yearMin;
    $('f-to').placeholder = new Date().getFullYear();

    $('f-from').addEventListener('change', function () { state.from = this.value === '' ? null : parseInt(this.value, 10); syncTimeline(); update(); });
    $('f-to').addEventListener('change', function () { state.to = this.value === '' ? null : parseInt(this.value, 10); syncTimeline(); update(); });
    $('f-party').addEventListener('change', function () { state.party = this.value; update(); });
    $('f-country').addEventListener('change', function () { state.country = this.value; update(); });
    $('f-state').addEventListener('change', function () { state.usstate = this.value; update(); });
    $('f-usrole').addEventListener('change', function () { state.usrole = this.value; update(); });
    $('f-region').innerHTML = '<option value="">Anywhere</option>' + Object.keys(REGIONS).map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('');
    $('f-region').addEventListener('change', function () { state.region = this.value; update(); });
    $('f-has').addEventListener('change', function () {
      state.has = Array.prototype.filter.call(this.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return i.value; }); update();
    });
    $('toggle-good').hidden = !events.some(isGood);
    $('toggle-now').hidden = !events.some(isNow);
    Array.prototype.forEach.call(document.querySelectorAll('.section-btn'), function (b) {
      b.addEventListener('click', function () { setSection(state.section === b.getAttribute('data-section') ? '' : b.getAttribute('data-section')); });
    });
    $('f-killed').addEventListener('change', function () { state.killed = parseInt(this.value, 10) || 0; update(); });
    $('reset-filters').addEventListener('click', function () {
      var keep = { event: state.event, section: state.section };
      state = defaultState(); state.event = keep.event; state.section = keep.section; state.covert = keep.section === 'covert';
      syncControls(); update();
    });
    $('copy-link').addEventListener('click', function () {
      var btn = this;
      var done = function () { btn.textContent = 'Link copied'; setTimeout(function () { btn.textContent = 'Copy link to this view'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, function () { prompt('Copy this link', location.href); });
      else prompt('Copy this link', location.href);
    });
    var toggle = function (open) {
      $('filters').classList.toggle('open', open);
      document.body.classList.toggle('filters-open', open);
      if (open && window.innerWidth <= 700) { $('story').hidden = true; showTopics(false); }
      $('toggle-filters').setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    $('toggle-filters').addEventListener('click', function () { toggle(!$('filters').classList.contains('open')); });
    $('close-filters').addEventListener('click', function () { toggle(false); });
  }

  /* ---------- Globe ---------- */
  function setupGlobe() {
    if (typeof Globe !== 'function') throw new Error('Globe library missing');
    var P = window.OAPrefs || {}, lite = P.lite ? P.lite() : false;
    globe = Globe({ rendererConfig: { antialias: !lite, powerPreference: lite ? 'low-power' : 'high-performance' } })($('globe'))
      .globeImageUrl(lite ? 'assets/img/earth-blue-marble-lite.jpg' : 'assets/img/earth-blue-marble.jpg')
      .backgroundColor('#080B11')
      .atmosphereColor('#8099B6')
      .atmosphereAltitude(0.12)
      .htmlLat(function (e) { return plat(e); })
      .htmlLng(function (e) { return plng(e); })
      .htmlAltitude(0.01)
      .htmlElement(function(e) { return e.cluster ? clusterElement(e) : e.geoLabel ? geoLabelElement(e) : nodeElement(e); })
      .htmlTransitionDuration(0)
      .htmlElementVisibilityModifier(function (el, visible) { el.classList.toggle('behind', !visible); })
      .objectLat(function (e) { return plat(e); })
      .objectLng(function (e) { return plng(e); })
      .objectAltitude(0.03)
      .objectFacesSurface(true)
      .objectThreeObject(iconObject)
      .objectLabel(function (e) {
        var ti = typeInfo[e.type.primary] || {};
        return '<div style="box-sizing:border-box;max-width:280px;white-space:normal;overflow-wrap:break-word;background:rgba(10,14,24,.94);padding:7px 11px;border-radius:8px;font:13px system-ui;border:1px solid ' + markerColor(e) + '">' +
          '<span style="color:' + markerColor(e) + '">' + esc(glyph(e)) + ' ' + esc(isTheory(e) ? evidenceLabel[e.evidence_strength] : (ti.label || '')) + '</span><br>' +
          '<b>' + esc(e.title) + '</b><br><span style="opacity:.75">' + esc(e.date.display) + ' · click to open</span></div>';
      })
      .onObjectClick(function (e, ev) { if(window.OAAtlas&&window.OAAtlas.suppressGeography(ev))return;markerClick(e); })
      .onObjectHover(function (e) {
        if (hoverObj && window.OAIcons) window.OAIcons.setHover(hoverObj, false);
        hoverObj = e ? iconCache[iconKey(e)] : null;
        if (hoverObj && window.OAIcons) window.OAIcons.setHover(hoverObj, true);
        $('globe').style.cursor = e ? 'pointer' : '';
      })
      .onGlobeClick(function (at, ev) { if(window.OAAtlas&&window.OAAtlas.suppressGeography(ev))return; if (finding() && at) dropPin(at.lat, at.lng); })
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

    // Shiny oceans: a water mask drives the specular highlight, so land stays matte.
    try {
      var gm = globe.globeMaterial(), T3 = window.THREE;
      if (!lite) globe.bumpImageUrl('assets/img/earth-topology.jpg');
      // Sharp enough on phones without drawing 9x the pixels.
      var dpr = window.devicePixelRatio || 1, small = window.innerWidth <= 700;
      globe.renderer().setPixelRatio(Math.min(dpr, lite ? 1 : small ? 1.5 : 2));
      if (gm && T3 && T3.TextureLoader && !lite) {
        new T3.TextureLoader().load('assets/img/earth-water.png', function (tex) {
          gm.specularMap = tex; gm.specular = new T3.Color('#5f7a9c'); gm.shininess = 18; gm.needsUpdate = true;
        });
        gm.bumpScale = 6;
      }
      if (lite) gm.shininess = 6;
    } catch (err) { /* cosmetic only */ }
    if (typeof globe.showGraticules === 'function') globe.showGraticules(false);
    if (window.topojson) {
      var getJson = function (u) { return fetch(u).then(function (r) { return r.json(); }); };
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
            atlasLabels = window.OAAtlas.geographicLabels(countries.concat(states));
            window.OAAtlas.features(countries, atlasLabels, states);
            updateAtlasLabels();
          }
          globe.polygonsData(countries.concat(states))
            .polygonAltitude(function (d) { return d.properties.kind === 'state' ? 0.005 : 0.004; })
            .polygonCapColor(function (d) {
              if (d !== hovered) return 'rgba(0,0,0,0)';
              return d.properties.kind === 'state' ? 'rgba(224,164,88,0.22)' : 'rgba(255,255,255,0.08)';
            })
            .polygonSideColor(function () { return 'rgba(0,0,0,0)'; })
            .polygonStrokeColor(function (d) { return !bordersVisible?'rgba(0,0,0,0)':d.properties.kind === 'state' ? 'rgba(201,164,106,0.33)' : 'rgba(210,221,231,0.33)'; })
            .polygonLabel(function (d) {
              return '<span style="font:12px system-ui;background:rgba(10,14,24,.85);padding:3px 7px;border-radius:5px">' +
                esc(d.properties.name) + (d.properties.kind === 'state' ? ' <span style="opacity:.7">(U.S. state)</span>' : '') + '</span>';
            })
            .onPolygonHover(function (d) {
              if (d && d.properties.kind === 'country' && d.properties.name === 'United States of America' && hovered && hovered.properties.kind === 'state') return;
              hovered = d || null;
              globe.polygonCapColor(globe.polygonCapColor());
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
        }).catch(function () { /* borders are optional */ });
    }

    if (typeof globe.onZoom === 'function') {
      globe.onZoom(function (pov) {
        if (window.OAIcons) window.OAIcons.setScale(Math.max(0.6, Math.min(2.4, 0.35 + pov.altitude * 0.8)));
        scheduleCrowding();scheduleMarkerSeparation();
        updateAtlasLabels();
        var z = Math.max(0.75, Math.min(1.35, 1.6 - pov.altitude * 0.35));
        $('globe').style.setProperty('--zoom', z.toFixed(2));
        if(!window.OAAtlas||window.OAAtlas.layerOptions().base==='photo')sharpTiles(pov.altitude);
      });
    }
    // Close up, swap the 4K Earth image for a sharper NASA Blue Marble one (public domain), loaded once on the first zoom-in:
    // 16K on desktops whose graphics card supports it, 8K elsewhere. Lite mode keeps the small image.
    var sharpState = 0;
    function sharpTiles(alt) {
      if (lite || sharpState || alt > 1.3) return;
      var T3 = window.THREE, r = globe.renderer(), gm = globe.globeMaterial();
      if (!T3 || !T3.TextureLoader || !r || !gm) return;
      sharpState = 1;
      var max = r.capabilities ? r.capabilities.maxTextureSize : 4096;
      var url = max >= 16384 && window.innerWidth > 700 && (navigator.deviceMemory || 8) >= 4 ? 'assets/img/earth-blue-marble-16k.jpg'
        : max >= 8192 ? 'assets/img/earth-blue-marble-8k.jpg' : null;
      if (!url) return;
      new T3.TextureLoader().load(url, function (tex) {
        if(window.OAAtlas&&window.OAAtlas.layerOptions().base!=='photo'){tex.dispose();sharpState=0;return;}
        if (T3.SRGBColorSpace) tex.colorSpace = T3.SRGBColorSpace;
        tex.anisotropy = r.capabilities.getMaxAnisotropy ? r.capabilities.getMaxAnisotropy() : 1;
        var old = gm.map; gm.map = tex; gm.needsUpdate = true;
        if (old && old !== tex) old.dispose();
        sharpState = 2;
      });
    }
    var controls = globe.controls();
    controls.autoRotate = false;
    document.addEventListener('oa-prefs', function () { if (P.reducedMotion && P.reducedMotion()) { controls.autoRotate = false; globe.ringsData([]); } else scheduleCrowding(); });
    controls.autoRotateSpeed = 0.35;
    globe.pointOfView({ lat: 39, lng: -98, altitude: 2.3 }); // open over the United States
    var stop = function () { controls.autoRotate = false; };
    $('globe').addEventListener('pointerdown', stop);
    $('globe').addEventListener('wheel', stop, { passive: true });
    window.addEventListener('resize', function () { globe.width(window.innerWidth).height(window.innerHeight);scheduleMarkerSeparation(); });
  }
  function plat(e) { return e._lat != null ? e._lat : e.location.lat; }
  function plng(e) { return e._lng != null ? e._lng : e.location.lng; }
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
  function nodeSize(e) { return e.parent ? 23 : 28; }
  function nodeElement(e) {
    var el = nodeCache[e.id];
    if (!el) {
      el = document.createElement('div');
      el.className = 'node-anchor';el.dataset.markerId=e.id;
      el.innerHTML = '<button type="button" class="node" aria-label="' + esc(e.title) + '"><span class="oa-node-symbol" aria-hidden="true">' + esc(glyph(e)) + '</span></button>' +
        '<span class="node-shadow"></span><span class="node-label"><b>' + esc(e.title) + '</b><br>' + esc(e.date.display) + '</span>';
      if(window.OAAtlas)window.OAAtlas.bindMarker(el.querySelector('.node'));
      el.querySelector('.node').addEventListener('click', function (ev) { ev.stopPropagation(); markerClick(e); });
      el.addEventListener('mouseenter', function () { labelHover = el; fitLabel(el); kickLabelLoop(); });
      el.addEventListener('focusin', function () { labelHover = el; fitLabel(el); kickLabelLoop(); });
      el.addEventListener('mouseleave', function () { if (labelHover === el) labelHover = null; });
      el.style.setProperty('--d', (-(Object.keys(nodeCache).length * 0.37) % 3).toFixed(2) + 's');
      nodeCache[e.id] = el;
    }
    el.style.setProperty('--c', markerColor(e));
    el.style.setProperty('--s', nodeSize(e) + 'px');
    el.classList.toggle('theory', isTheory(e));
    var precision=window.OAResearch?window.OAResearch.precision(e):{label:'Location precision not recorded',exact:false};el.classList.toggle('oa-node-uncertain',!precision.exact);el.querySelector('.node').setAttribute('aria-label',e.title+' · '+precision.label);el.querySelector('.node').title=precision.label;
    el.classList.toggle('active', state.event === e.id);
    return el;
  }
  // Keep a marker's popup label fully on screen and inside the map area (never under the header,
  // the story panel or off the edge), shifting it sideways or flipping it below the marker (Joshua, Dec 18).
  var labelHover = null, labelLoop = 0;
  function fitLabel(a) {
    var l = a && a.querySelector('.node-label'); if (!l) return;
    var bar = document.querySelector('.oa-mapbar') || document.querySelector('.topbar');
    var top = bar ? bar.getBoundingClientRect().bottom + 6 : 6, left = 8, right = window.innerWidth - 8, bottom = window.innerHeight - 8;
    var st = $('story');
    if (st && !st.hidden && window.innerWidth > 700) { var sr = st.getBoundingClientRect(); if (sr.width && sr.left > window.innerWidth / 2) right = Math.min(right, sr.left - 8); }
    var nb = a.querySelector('.node').getBoundingClientRect();
    var h = l.offsetHeight, w = l.offsetWidth;
    var below = nb.top - 10 - h < top && nb.bottom + 10 + h <= bottom;
    a.classList.toggle('label-below', below);
    var cx = nb.left + nb.width / 2, x0 = cx - w / 2, dx = 0;
    if (x0 + w > right) dx = right - (x0 + w);
    if (x0 + dx < left) dx = left - x0;
    var v = Math.round(dx) + 'px';
    if (l.style.getPropertyValue('--oa-lx') !== v) l.style.setProperty('--oa-lx', v);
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
  function glyph(e) { if(window.OAAtlas)return window.OAAtlas.markerGlyph(e);var g = window.OAIcons ? window.OAIcons.glyphs : {}; return isTheory(e) ? (g.theory || '?') : (g[e.type.primary] || '◆'); }
  function iconKey(e) { return e.id + '|' + markerColor(e); }
  function iconObject(e) {
    var k = iconKey(e);
    if (!iconCache[k]) {
      iconCache[k] = window.OAIcons.make(e, e.type.primary, markerColor(e), { theory: isTheory(e), now: isNow(e), size: e.parent ? 0.65 : 0.9 });
    }
    if(window.OAIcons.track)window.OAIcons.track(iconCache[k]);
    return iconCache[k];
  }
  // Cluster counts represent records, never casualty severity. At close zoom co-located
  // records remain accessible through a chooser instead of being hidden behind each other.
  function clusterElement(e) {
    var el = document.createElement('div'); el.className = 'oa-cluster-anchor';el.dataset.markerId=e.id;
    var button = document.createElement('button'); button.type = 'button'; button.className = 'oa-cluster-button';
    button.innerHTML = '<span class="oa-cluster-number">'+e.members.length+'</span>';
    button.style.setProperty('--cluster-size',Math.min(40,34+Math.round(Math.log2(e.members.length)*1.5))+'px'); button.setAttribute('aria-label', e.members.length + ' records in this area');
    button.title = e.members.length + (e.colocated?' records at the same mapped location':' local records') + ' · click to explore';
    button.dataset.clusterSize=e.members.length;button.dataset.colocated=String(e.colocated);
    el.appendChild(button);
    if(window.OAAtlas)window.OAAtlas.bindMarker(button);
    button.addEventListener('click', function(ev) {
      ev.stopPropagation();
      if (finding()) { dropPin(e.location.lat, e.location.lng); return; }
      if (window.OAAtlas) window.OAAtlas.openCluster(e.members, button, function(){
        if (globe) globe.pointOfView(framing(e,Math.max(.16,globe.pointOfView().altitude*.48)), 650);
      });
    });
    return el;
  }
  function geoLabelElement(e){
    var el=document.createElement('div');el.className='oa-geographic-label '+(e.kind==='state'?'is-state':'is-country');el.textContent=e.name;el.setAttribute('aria-hidden','true');return el;
  }
  function updateAtlasLabels() {
    if(!globe||!atlasLabels.length)return;
    var p=globe.pointOfView(),alt=p.altitude,lim=alt>1.4?24:alt>.65?48:85,rad=Math.PI/180,chosen=[];
    var canProject=typeof globe.getScreenCoords==='function',markerScreens=canProject?visibleAtlasMarkers.map(function(e){return globe.getScreenCoords(plat(e),plng(e),.01);}):[];

    if(labelsVisible)atlasLabels.forEach(function(l){
      if(chosen.length>=lim||l.kind!=='country'&&alt>=.58)return;
      var dot=Math.sin(p.lat*rad)*Math.sin(l.lat*rad)+Math.cos(p.lat*rad)*Math.cos(l.lat*rad)*Math.cos((l.lng-p.lng)*rad);
      if(dot<1/(1+alt)-.07)return;
      var point=canProject?globe.getScreenCoords(l.lat,l.lng,.01):null;
      if(point&&(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<24||point.x>innerWidth-24||point.y<135||point.y>innerHeight-130))return;
      if(point&&markerScreens.some(function(m){return m&&Math.abs(m.x-point.x)<l.name.length*3.4+14&&Math.abs(m.y-point.y)<19;}))return;
      if(point&&chosen.some(function(a){return a.point&&Math.abs(a.point.x-point.x)<(l.name.length+a.name.length)*3.1+18&&Math.abs(a.point.y-point.y)<23;}))return;
      chosen.push({id:'geo:'+l.kind+':'+l.name,geoLabel:true,name:l.name,kind:l.kind,location:{lat:l.lat,lng:l.lng},point:point});
    });
    var next=new Map();atlasLabelRecords=chosen.map(function(l){var old=stableGeoLabels.get(l.id)||l;next.set(l.id,old);return old;});stableGeoLabels=next;
    scheduleCrowding();
  }
  function setNodes(list) {
    markerList = list.slice(); renderClustered(true);updateAtlasLabels();
  }
  function renderClustered(force) {
    if(!globe)return;
    var alt=globe.pointOfView().altitude, data=window.OAAtlas ? window.OAAtlas.cluster(markerList,alt,state.event||tourEventId,tour.active?'detailed':window.OAAtlas.layerOptions().density) : {singles:markerList,clusters:[]};
    var nextClusters=new Map();data.clusters=data.clusters.map(function(g){var old=stableClusters.get(g.id)||g;nextClusters.set(g.id,old);return old;});stableClusters=nextClusters;visibleAtlasMarkers=data.clusters.concat(data.singles);
    var key=data.singles.map(function(e){return iconKey(e);}).join(',')+';'+data.clusters.map(function(e){return e.id;}).join(',')+';'+atlasLabelRecords.map(function(e){return e.id;}).join(',')+';'+use3DIcons;
    if(!force && key===lastClusterSignature)return;lastClusterSignature=key;
    if(window.OAIcons && use3DIcons) {
      var keys={}; data.singles.forEach(function(e){keys[iconKey(e)]=1;});
      window.OAIcons.prune(function(o){return o.userData.event && keys[iconKey(o.userData.event)] && iconCache[iconKey(o.userData.event)]===o;});
      globe.objectsData(data.singles);
      globe.htmlElementsData(atlasLabelRecords.concat(data.clusters));
    } else {globe.objectsData([]);globe.htmlElementsData(atlasLabelRecords.concat(data.clusters,data.singles));}
    globe.ringsData([]);
    scheduleMarkerSeparation();
  }
  var markerSeparationTimer=null;
  // Avoid measuring and rewriting DOM during camera gestures; the screen
  // offsets remain anchored and a single layout pass runs when motion settles.
  function scheduleMarkerSeparation(){
    clearTimeout(markerSeparationTimer);
    markerSeparationTimer=setTimeout(function(){if(window.OAAtlas)requestAnimationFrame(function(){window.OAAtlas.separateGlobeMarkers();});},350);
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
        var gl = window.OAAtlas ? window.OAAtlas.markerGlyph({type:{primary:t[0]}}) : (window.OAIcons ? window.OAIcons.glyphs[t[0]] : '');
        var on = state.types.indexOf(t[0]) !== -1;
        return '<button type="button" class="lg-row" data-type="' + esc(t[0]) + '" aria-pressed="' + on + '" title="Show only this type (click again to clear)">' +
          (gl ? '<span class="glyph" style="color:' + t[2] + '">' + gl + '</span>' : '<span class="swatch" style="background:' + t[2] + '"></span>') + esc(t[1]) + '</button>';
      }).join('');
    }
    lg.classList.toggle('collapsed', !legendOpen);
    lg.innerHTML = '<button type="button" class="legend-head" aria-expanded="' + legendOpen + '">Map key <span aria-hidden="true">' + (legendOpen ? '&#9662;' : '&#9652;') + '</span></button><div class="legend-rows">' + rows + '</div>';
  }
  function setupLegend() {
    $('legend').addEventListener('click', function (ev) {
      if (ev.target.closest('.legend-head')) { legendOpen = !legendOpen; renderLegend(); return; }
      var r = ev.target.closest('button[data-type]'); if (!r) return;
      var t = r.getAttribute('data-type');
      state.types = state.types.length === 1 && state.types[0] === t ? [] : [t];
      syncControls(); renderLegend(); update();
    });
  }

  /* ---------- Story panel ---------- */
  function sourceRef(e, sid) {
    var i = (e.sources || []).findIndex(function (s) { return s.id === sid; });
    if(i===-1)return '';
    var source=e.sources[i],label='Source '+(i+1)+': '+(source.title||'Untitled source')+(source.publisher?' · '+source.publisher:'');
    return ' <a href="#src-' + esc(e.id) + '-' + esc(sid) + '" class="ref" data-source-ref="src-' + esc(e.id) + '-' + esc(sid) + '" aria-label="'+esc(label)+'" title="'+esc(label)+'">[' + (i + 1) + ']</a>';
  }
  // Turn inline markers like [s3] in a sentence into numbered links to the source list.
  function cited(e, text) {
    return esc(text).replace(/\s*\[(s\d+)\]/g, function (m, sid) { return sourceRef(e, sid); });
  }
  function usRoleHtml(e) {
    var b = usRole(e); if (!b) return '';
    var r = e.us_role, ids = r.source_ids || [];
    return '<div class="us-role"><span class="tag us-' + b + '">' + esc(US_ROLE[b][1]) + '</span>' +
      (r.text ? '<p><b>The U.S. role.</b> ' + cited(e, r.text) + ids.map(function (id) { return sourceRef(e, id); }).join('') + '</p>' : '') + '</div>';
  }
  function amountText(a) {
    if (a == null) return '';
    if (typeof a === 'number') return fmt(a);
    if (typeof a === 'string') return a;
    if (a.low != null || a.high != null) return a.low === a.high || a.high == null ? fmt(a.low) : a.low == null ? 'up to ' + fmt(a.high) : fmt(a.low) + ' to ' + fmt(a.high);
    return a.note || a.text || '';
  }
  function linkList(ids) {
    return '<ul class="place-events">' + ids.map(function (id) {
      var x = events.find(function (y) { return y.id === id; }); if (!x) return '';
      return '<li><button type="button" data-go="' + esc(x.id) + '"><span style="color:' + markerColor(x) + '">' + esc(glyph(x)) + '</span> ' + esc(x.title) + ' <small>' + esc(x.date.display) + '</small></button></li>';
    }).join('') + '</ul>';
  }
  function nowHtml(e) {
    var h = '';
    if (e.current && e.current.status) {
      var ups = (e.current.updates || []).filter(function (u) { return u.text; }).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      h += '<div class="now-box"><span class="live-dot"></span><b>' + esc(NOW_STATUS[e.current.status] || e.current.status) + '</b>' +
        (e.current.as_of ? ' <span class="notes">as of ' + esc(e.current.as_of) + '</span>' : '');
      if (ups.length) h += '<ol class="updates">' + ups.map(function (u) { return '<li><b>' + esc(u.date) + '</b> ' + esc(u.text) + sourceRef(e, u.source_id) + '</li>'; }).join('') + '</ol>';
      h += '</div>';
    }
    var court = (e.court || []).filter(function (c) { return c.body || c.case; });
    if (court.length) {
      h += '<h3>In court</h3><div class="court">' + court.map(function (c) {
        return '<div class="court-case"><span class="badge court-' + esc(c.stage || '') + '">' + esc(c.body || '') + ' · ' + esc(COURT_STAGES[c.stage] || c.stage || '') + '</span>' +
          '<b>' + esc(c.case || '') + '</b>' + (c.date ? ' <span class="notes">' + esc(c.date) + '</span>' : '') +
          (c.summary ? '<p>' + esc(c.summary) + sourceRef(e, c.source_id) + '</p>' : '') + '</div>';
      }).join('') + '</div>';
    }
    return h;
  }
  // Title, date, place, responsible party and tags: shown on the story and above a content note.
  function storyHead(e) {
    var good = isGood(e);
    var h = '<button type="button" class="icon close" aria-label="Close">&times;</button>';
    h += '<h2><span class="eyebrow">' + esc((typeInfo[e.type.primary] || {}).label || '') + ' · ' + esc(e.date.display) + '</span>' + esc(e.title) + '</h2>';
    var par = e.parent && events.find(function (x) { return x.id === e.parent; });
    if (par) h += '<p class="part-of">Part of <button type="button" class="link" data-go="' + esc(par.id) + '">' + esc(par.title) + '</button></p>';
    h += '<p class="meta">' + esc(e.date.display) + ' · ' + esc(e.location.name) + '</p>';
    if(window.OAResearch){var prec=window.OAResearch.precision(e);h+='<p class="oa-location-precision"><span class="'+(prec.exact?'exact':'uncertain')+'">'+esc(prec.label)+'</span> · <a href="glossary.html">What location precision means</a></p>';}
    h += '<p class="meta">' + (good ? 'Done by: ' : 'Responsible: ') + esc((e.responsible || []).map(function (r) { return r.party + (r.unit ? ' (' + r.unit + ')' : ''); }).join('; ')) + '</p>';
    // The death toll sits beside the type tags, near the top, for every event (Joshua, Dec 18). Acts of Humanity shows people helped.
    var toll;
    if (good) { var helped = amountText(e.scale && e.scale.affected); toll = helped ? '<span class="tag oa-toll good"><small>Helped</small> ' + esc(helped) + '</span>' : ''; }
    else { var kt = killedText(e); toll = '<span class="tag oa-toll' + (kt === 'Not estimated' ? ' none' : '') + '"><small>Killed</small> ' + esc(kt) + '</span>'; }
    h += '<div class="oa-story-tags">' + toll + [e.type.primary].concat(e.type.secondary || []).map(function (t) {
      var ti = typeInfo[t] || { label: t, color: '#888' };
      return '<span class="tag" style="border-color:' + ti.color + '">' + esc(ti.label) + '</span>';
    }).join('') + '</div>';
    h += '<div class="oa-evidence-grid"><div><small>Evidence</small><b>' + esc(evidenceLabel[e.evidence_strength] || 'Not assessed') + '</b></div>' +
      '<div><small>Editorial review</small><b>' + (e.status === 'published' ? 'Published' : 'Under review') + '</b></div>' +
      '<div><small>Legal record</small><b>' + ((e.court || []).length ? 'See court record below' : 'Not separately classified') + '</b></div></div>' +
      '<details class="oa-evidence-explainer"><summary>Understand these classifications</summary><p>Evidence strength describes the support for the claim. Editorial status describes the archive’s own review process. Legal record indicates whether separate court material is present; it does not determine guilt or innocence.</p><a href="methodology.html">Read the full evidence standard ↗</a></details>';
    var sources=e.sources||[],primary=sources.filter(function(x){return x.tier===1;}).length,archived=sources.filter(function(x){return !!x.archived_url;}).length;
    h += '<div class="oa-provenance"><div><strong>'+sources.length+'</strong><span>Source citations</span></div><div><strong>'+primary+'</strong><span>Primary records</span></div><div><strong>'+archived+'</strong><span>Archived links</span></div></div><p class="oa-provenance-note">'+(e.last_checked?'Recorded review date: '+esc(e.last_checked)+'. ':'No recorded review date. ')+'Source counts are not a measure of certainty.</p>';

    h += '<div class="oa-story-actions"><a href="events/' + esc(e.id) + '.html' + (TEXT_VIEW?'">View on globe':'?view=text">Read full article ↗') + '</a><a href="index.html">Evidence Vault</a>'+(window.OAResearch?window.OAResearch.saveButton('record',e.id):'')+'</div>';
    return h;
  }
  function storyHtml(e) {
    var s = e.sections || {};
    var good = isGood(e);
    var T = good ? { who_was_affected: 'Who benefited', what_those_responsible_said: 'What officials said', what_is_disputed: 'Limits and debates' } : {};
    var title = function (k) { return T[k] || SECTION_TITLES[k]; };
    var h = storyHead(e);
    h += figureHtml(e, false);
    if (e.evidence_strength === 'disproven') h += '<div class="banner theory disproven"><b>Disproven theory.</b> Official investigations and independent experts directly refute the core claim. It is listed so readers can see what the evidence shows.</div>';
    else if (e.evidence_strength === 'unproven') h += '<div class="banner theory"><b>Theory, not established fact.</b> The record does not settle the core claim either way. Below is what is and is not supported.</div>';
    var rec = e.record || null;
    if (rec && rec.description) h += '<p class="oa-record-lede">' + cited(e, rec.description) + '</p>';
    if (e.status !== 'published') h += '<div class="banner">Draft under review. Facts and quotes are still being checked against the sources below.</div>';

    h += usRoleHtml(e);
    h += nowHtml(e);
    ['what_happened', 'who_was_affected', 'what_the_records_show'].forEach(function (k) {
      if (s[k]) h += '<h3>' + title(k) + '</h3><p data-claim-section="' + k + '">' + cited(e, s[k]) + '</p>';
    });
    // Optional extra sections: [{title, text}] with inline [sN] citations (e.g. the Holocaust's "Why it can feel unknown").
    (e.context || []).filter(function (c) { return c.title && c.text; }).forEach(function (c) {
      h += '<h3>' + esc(c.title) + '</h3><p>' + cited(e, c.text) + '</p>';
    });
    var account = window.OAAccountability ? OAAccountability.html(e, cited, esc) : { story: '', said: '', end: '' };
    h += account.story;
    var said = (s.what_those_responsible_said || []).filter(function (q) { return q.quote || q.summary; });
    if (said.length) {
      h += '<h3>' + title('what_those_responsible_said') + '</h3>';
      said.forEach(function (q) {
        var cite = '<cite>' + esc(q.speaker) + (q.date ? ', ' + esc(q.date) : '') + sourceRef(e, q.source_id) + '</cite>';
        // data-claim-said holds the statement's place in the full list, for claim-level evidence.
        h += q.quote ? '<blockquote data-claim-said="' + s.what_those_responsible_said.indexOf(q) + '">“' + esc(q.quote) + '”' + cite + '</blockquote>' : '<blockquote class="summary">' + cited(e, q.summary) + cite + '</blockquote>';
      });
    }
    h += account.said + account.end;
    var disp = (s.what_is_disputed || []).filter(function (d) { return d.question; });
    if (disp.length) {
      h += '<h3>' + title('what_is_disputed') + '</h3>';
      disp.forEach(function (d) {
        h += '<p><b>' + esc(d.question) + '</b></p><ul>' + (d.positions || []).map(function (p) {
          return '<li>' + cited(e, p.view) + sourceRef(e, p.source_id) + '</li>';
        }).join('') + '</ul>';
      });
    }
    // Claims archive records (docs/evidence-standard.md section 9): fixed research headings, in order.
    var recList = function (arr, k) {
      return '<ul>' + arr.map(function (x) {
        if (typeof x === 'string') return '<li>' + cited(e, x) + '</li>';
        var ids = x.sources_for || (x.source_id ? [x.source_id] : []);
        var body = cited(e, x[k] || x.text || '');
        if (x.reliability) body += '<span class="oa-reliability"><b>Reliability:</b> ' + cited(e, x.reliability) + '</span>';
        var inline = /\[s\d+\]/.test((x[k] || x.text || '') + (x.reliability || ''));
        return '<li>' + body + (inline ? '' : ids.map(function (id) { return sourceRef(e, id); }).join('')) + '</li>';
      }).join('') + '</ul>';
    };
    if (rec) {
      if (rec.background) h += '<h3>Historical background</h3><p>' + cited(e, rec.background) + '</p>';
      if (rec.origins) h += '<h3>Origins of the theory</h3><p>' + cited(e, rec.origins) + '</p>';
    } else if (e.theory && e.theory.claim) {
      var item = function (x) {
        if (typeof x === 'string') return '<li>' + esc(x) + '</li>';
        var ids = x.sources_for || (x.source_id ? [x.source_id] : []);
        return '<li>' + esc(x.text || x.claim || '') + ids.map(function (id) { return sourceRef(e, id); }).join('') + '</li>';
      };
      h += '<h3>The claim</h3><p>' + esc(e.theory.claim) + '</p>';
      if ((e.theory.what_is_supported || []).length) h += '<div class="verdict yes"><b>What the record supports</b><ul>' + e.theory.what_is_supported.map(item).join('') + '</ul></div>';
      if ((e.theory.what_is_not_supported || []).length) h += '<div class="verdict no"><b>What the record does not support</b><ul>' + e.theory.what_is_not_supported.map(item).join('') + '</ul></div>';
    }
    var cl = (e.claims || []).filter(function (c) { return c.claim; });
    if (cl.length) {
      var vClass = function (v) { v = String(v || '').toLowerCase(); return /confirmed|true$/.test(v) && !/partly/.test(v) ? 'confirmed' : /partly/.test(v) ? 'partly' : /unresolved|unknown|disputed/.test(v) ? 'unresolved' : /explained|misquoted/.test(v) ? 'explained' : 'false'; };
      h += '<h3>' + (rec ? 'Central allegations, assessed one by one' : 'Claim by claim') + '</h3><div class="claims">' + cl.map(function (c) {
        var ids = c.sources_for || (c.source_id ? [c.source_id] : []);
        var chip = c.label ? '<span class="verdict-chip label-' + esc(c.label) + '">' + esc(CLAIM_LABELS[c.label] || c.label) + '</span>'
          : c.verdict ? '<span class="verdict-chip ' + vClass(c.verdict) + '">' + esc(c.verdict) + '</span>' : '';
        return '<div class="claim-card"><div class="claim-head"><b>' + esc(c.claim) + '</b>' + chip + '</div>' +
          (c.believers_say ? '<p><span class="claim-label">What believers say</span>' + esc(c.believers_say) + '</p>' : '') +
          (c.evidence ? '<p><span class="claim-label">What the evidence shows</span>' + (/\[s\d+\]/.test(c.evidence) ? cited(e, c.evidence) : esc(c.evidence) + ids.map(function (id) { return sourceRef(e, id); }).join('')) + '</p>' : '') +
          '</div>';
      }).join('') + '</div>';
    }
    if (rec) {
      if ((rec.documented_facts || []).length) h += '<h3>Documented facts</h3>' + recList(rec.documented_facts, 'text');
      if ((rec.proponent_evidence || []).length) h += '<h3>Evidence cited by proponents, and how reliable it is</h3>' + recList(rec.proponent_evidence, 'evidence');
      if ((rec.contradictory_evidence || []).length) h += '<h3>Contradictory evidence</h3>' + recList(rec.contradictory_evidence, 'text');
      if ((rec.alternative_explanations || []).length) h += '<h3>Alternative explanations</h3>' + recList(rec.alternative_explanations, 'text');
      if ((rec.unanswered_questions || []).length) h += '<h3>Unanswered questions</h3>' + recList(rec.unanswered_questions, 'text');
    }
    var xb = (e.exposed_by || []).filter(function (x) { return x.name; });
    if (xb.length) {
      h += '<h3>Who exposed it</h3>' + xb.map(function (x) {
        return '<div class="claim-card"><div class="claim-head"><b>' + esc(x.name) + '</b></div>' + (x.role ? '<p class="note">' + esc(x.role) + '</p>' : '') +
          (x.what_they_did ? '<p>' + cited(e, x.what_they_did) + '</p>' : '') +
          (x.what_happened_after ? '<p><span class="claim-label">What happened to them</span>' + cited(e, x.what_happened_after) + '</p>' : '') +
          '</div>';
      }).join('');
    }
    var dc = (e.declassified || []).filter(function (d) { return d.what; });
    if (e.came_out && window.OAResearch) h += '<h3>How it came to light</h3><div class="oa-outs">' + OAResearch.outTags(e) + '</div>' + (dc.length ? '' : e.came_out.map(function (t) { return '<blockquote class="oa-out-line">' + esc(t.quote) + '</blockquote>'; }).join(''));
    if (dc.length) {
      h += (e.came_out ? '' : '<h3>How it came to light</h3>') + '<ol class="key-dates">' + dc.map(function (d) {
        return '<li><b>' + esc(d.date) + '</b> ' + esc(d.what) + sourceRef(e, d.source_id) + '</li>';
      }).join('') + '</ol>';
    }
    var tl = (e.timeline || []).filter(function (t) { return t.event; });
    if (tl.length) {
      h += '<h3>' + (rec ? 'Chronological development' : 'Key dates') + '</h3><ol class="key-dates">' + tl.map(function (t) {
        return '<li><b>' + esc(t.date) + '</b> ' + cited(e, t.event) + sourceRef(e, t.source_id) + '</li>';
      }).join('') + '</ol>';
    }
    if (rec && rec.assessment) h += '<div class="oa-assessment"><h3>Current evidence assessment</h3><p>' + cited(e, rec.assessment) + '</p></div>';
    var qs = (e.questions_to_consider || []).filter(Boolean);
    if (qs.length) {
      h += '<h3>Questions to consider</h3><ul class="questions">' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>';
    }
    var ppl = peopleFor(e.id);
    if (ppl.length) h += '<h3>Personal stories</h3><div class="people-grid">' + ppl.map(personCard).join('') + '</div>';
    var kids = events.filter(function (x) { return x.parent === e.id; }).sort(function (a, b) { return String(a.date.start).localeCompare(String(b.date.start)); });
    if (kids.length) h += '<h3>Go deeper</h3><p class="notes">' + kids.length + ' documented incidents inside this event. Each has its own marker and full story.</p>' + linkList(kids.map(function (x) { return x.id; }));
    var answers = (e.responds_to || []).filter(function (id) { return events.some(function (x) { return x.id === id; }); });
    if (answers.length) h += '<h3>What this answered</h3>' + linkList(answers);
    var responses = events.filter(function (x) { return (x.responds_to || []).indexOf(e.id) !== -1; }).map(function (x) { return x.id; });
    if (responses.length) h += '<h3>What was done about it</h3>' + linkList(responses);
    var rel = (e.related || []).filter(function (id) { return id !== e.id && events.some(function (x) { return x.id === id; }); });
    if (rel.length) h += '<h3>Related events</h3>' + linkList(rel);
    if (!isTheory(e)) h += '<div class="oa-mini-web" data-mini-web="' + esc(e.id) + '"></div>';   // filled by event-web.js
    h += learningHtml(e);
    h += '<h3>Check for yourself</h3><p class="notes">Source citations are listed in their original reference order. Source type is distinct from evidence strength. Open the original or its archived copy to inspect the record.</p><ol class="oa-source-cards">' + (e.sources || []).map(function (src) {
      var arch = src.archived_url ? ' · <a href="' + esc(src.archived_url) + '" rel="noopener" target="_blank">archived copy</a>' : '';
      return '<li tabindex="-1" id="src-' + esc(e.id) + '-' + esc(src.id) + '"><span class="oa-source-tier">Tier ' + esc(src.tier || '—') + ' · ' + esc(TIER_NAMES[src.tier] || 'Unclassified') + '</span><b>' + esc(src.title) + '</b><span class="notes">' + esc(src.publisher || '') + (src.checked ? ' · Recorded check: ' + esc(src.checked) : '') + '</span>' +
        (src.page || src.pages ? '<span class="notes">Pages: ' + esc(src.page || src.pages) + '</span>' : '') + (src.reliability ? '<span class="notes oa-source-reliability">' + esc(src.reliability) + '</span>' : '') + '<div class="oa-source-links"><a href="' + esc(src.url) + '" rel="noopener" target="_blank">Original document ↗</a>' + arch + (window.OAResearch?' <a class="oa-source-view" href="'+window.OAResearch.sourceURL(e.id,src.id)+'">Inspect source &amp; cite</a>':'') + '</div></li>';
    }).join('') + '</ol>';
    var log = (e.changelog || []).filter(function (c) { return c.change; });
    if (log.length) h += '<details class="changelog"><summary>Change log (' + log.length + ')</summary><ol>' + log.map(function (c) { return '<li><b>' + esc(c.date) + '</b> ' + esc(c.change) + '</li>'; }).join('') + '</ol></details>';
    h += '<p class="notes">' + (rec && rec.last_reviewed ? 'Last editorial review ' + esc(rec.last_reviewed) + '. ' : '') + 'Last checked ' + esc(e.last_checked) + '. ' +
      (TEXT_VIEW ? '<a href="events/' + esc(e.id) + '.html">View on the globe</a>' : '<a href="events/' + esc(e.id) + '.html?view=text" target="_blank" rel="noopener">Text-only page</a>') + ' · ' +
      '<a href="' + reportUrl(e.title, 'events/' + e.id + '.html') + '" rel="noopener" target="_blank">Report an error</a></p>';
    return h;
  }
  function shareButtons() {
    return '<div class="story-nav"><button type="button" data-share="1">Share link</button><button type="button" data-card="1">Share card</button></div>';
  }
  function share(e, btn) {
    var url = siteBase() + 'events/' + e.id + '.html';
    if (navigator.share) { navigator.share({ title: e.title, url: url }).catch(function () {}); return; }
    var done = function () { btn.textContent = 'Link copied'; };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link', url); });
    else prompt('Copy this link', url);
  }
  /* ---------- Camera flights ---------- */
  var flight = 0;
  function framing(e, altitude) {
    var narrow = window.innerWidth <= 700;
    var storyOpen = !$('story').hidden || document.body.classList.contains('cluster-open');
    var lngShift = !narrow && storyOpen ? altitude * 14 : 0;
    var latShift = narrow ? altitude * 10 : 0;
    return { lat: plat(e) - latShift, lng: plng(e) + lngShift, altitude: altitude };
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
  function frameEvents(list, first) {
    if (!globe || !list.length || !$('story').hidden) return;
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
    flight++;
    globe.controls().autoRotate = false;
    var still = window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion();
    // Aim a little south so markers clear the timeline panel.
    globe.pointOfView({ lat: Math.max(-80, Math.asin(mid[2]) / rad - altitude * 8), lng: Math.atan2(mid[1], mid[0]) / rad, altitude: altitude }, still ? 0 : 900);
  }

  function openStory(id, opts) {
    if(window.OAAtlas)window.OAAtlas.closeCluster(false);
    var e = events.find(function (x) { return x.id === id; });
    if (!e) return;
    if (!tour.active && !inSection(e)) {
      var sec = isGood(e) ? 'good' : isTheory(e) ? 'claims' : isCovert(e) ? 'covert' : isNow(e) && state.section === 'now' ? 'now' : '';
      if (state.section !== sec) { state.section = sec; state.covert = sec === 'covert'; syncControls(); renderLegend(); refreshColors(); update(); showTopics(false); }
    }
    if (!tour.active && state.from != null && endYear(e) != null && endYear(e) < state.from) {
      // Opening an older event moves the timeline back far enough to show it.
      state.from = null; $('f-from').value = ''; syncTimeline(); update();
    }
    state.event = id; writeHash(); if(globe) renderClustered(true); if(window.OAAtlas)window.OAAtlas.update(shown,id);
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
    if (window.innerWidth <= 700) { $('filters').classList.remove('open'); $('toggle-filters').setAttribute('aria-expanded', 'false'); }
    if (tour.active && window.innerWidth <= 700) $('tour').hidden = true;
    el.hidden = false;
    el.scrollTop = 0;
    el.focus();
    var ack = $('ack');
    if (ack) ack.addEventListener('click', function () { acknowledged[id] = true; openStory(id, { noFly: true }); });
    el.querySelector('.close').addEventListener('click', closeStory);
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-go'), at = tour.active ? tour.steps.findIndex(function (s) { return s.event.id === id; }) : -1;
        if (at !== -1) { goTo(at); return; }   // "Earlier" and "Later" stay inside the lesson
        if (tour.active) endTour(); openStory(id);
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
    if (!opts || !opts.noFly) flyTo(e);
  }

  /* ---------- Personal stories ---------- */
  function personEvents(p) { return [p.event].concat(p.events || []).filter(Boolean); }
  function peopleFor(id) { return people.filter(function (p) { return personEvents(p).indexOf(id) !== -1; }); }
  function initials(name) { return String(name || '?').split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  function personCard(p) {
    var img = p.portrait && p.portrait.src ? '<img src="' + esc(p.portrait.src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'initials\',textContent:\'' + esc(initials(p.name)) + '\'}))">' : '<span class="initials">' + esc(initials(p.name)) + '</span>';
    return '<button type="button" class="person-card" data-person="' + esc(p.id) + '"><span class="portrait">' + img + '</span>' +
      '<span class="person-text"><b>' + esc(p.name) + '</b><span class="role">' + esc(p.role || '') + '</span>' +
      (p.summary ? '<span class="teaser">' + esc(p.summary) + '</span>' : '') + '<span class="read">Read their story &rarr;</span></span></button>';
  }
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
    h += '<div class="oa-story-actions"><a href="people/'+esc(p.id)+'.html'+(TEXT_VIEW?'">View on globe':'?view=text">Read full profile ↗')+'</a><a href="people/index.html">Human Cost</a></div>';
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
    h += '<div class="story-nav"><button type="button" data-card="1">Share card</button></div>';
    h += '<p class="notes">' + (p.last_checked ? 'Last checked ' + esc(p.last_checked) + '. ' : '') +
      '<a href="' + reportUrl(p.name, 'people/' + p.id + '.html') + '" rel="noopener" target="_blank">Report an error</a></p>';
    return h;
  }
  function openPerson(id, opts) {
    var p = people.find(function (x) { return x.id === id; });
    if (!p) return;
    var ev = events.find(function (x) { return x.id === personEvents(p)[0]; });
    state.person = id; state.event = ''; writeHash();
    if (window.OAIcons) window.OAIcons.setActive(ev ? ev.id : null);
    var el = $('story');
    if (window.OA_READ === id) acknowledged['p:' + id] = true;   // they pressed Continue before the scripts arrived
    el.classList.remove('is-static', 'gated');
    if (p.content_warning && !acknowledged['p:' + id]) {
      el.innerHTML = '<button type="button" class="icon close" aria-label="Close">&times;</button><div class="warning"><h2>' + esc(p.name) + '</h2><p>This story describes violence and loss.</p><button type="button" id="ack">Continue reading</button></div>';
    } else el.innerHTML = personHtml(p);
    el.setAttribute('data-story', 'person:' + id);
    if (window.innerWidth <= 700) { $('filters').classList.remove('open'); }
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
  var REPO = 'https://github.com/joshuadeworden-warthrone/Our-Atrocities';
  function reportUrl(title, path) {
    return REPO + '/issues/new?template=report-error.yml&title=' + encodeURIComponent('Correction: ' + title) + '&page=' + encodeURIComponent(title + ' (' + siteBase() + path + ')');
  }
  function siteBase() { var m = document.querySelector('meta[name="oa-site"]'); if (m && m.content) return m.content; return (document.baseURI || location.href).split('#')[0].split('?')[0].replace(/[^/]*$/, ''); }
  function sourceNames(x) {
    var seen = {}, out = [];
    (x.sources || []).slice().sort(function (a, b) { return (a.tier || 9) - (b.tier || 9); }).forEach(function (s) { if (s.publisher && !seen[s.publisher]) { seen[s.publisher] = 1; out.push(s.publisher); } });
    return out.slice(0, 3);
  }
  // "5,600,000 to 6,000,000" reads better on a card as "5.6 to 6 million".
  function killedShort(e) {
    var k = e.scale.killed, round = function (n) { return n == null || (n >= 1e6 && n % 1e5 === 0); }, m = function (n) { return String(n / 1e6); };
    if (!round(k.low) || !round(k.high)) return killedText(e);
    return (k.high == null ? 'At least ' + m(k.low) : k.low == null ? 'Up to ' + m(k.high) : k.low === k.high ? m(k.low) : m(k.low) + ' to ' + m(k.high)) + ' million';
  }
  // The facts on a share card. share-cards.js draws them. The words come from the entry itself, never from a generic blurb.
  function eventCardData(e) {
    var theory = isTheory(e), k = e.scale && e.scale.killed, sec = e.sections || {}, m = (media[e.id] || [])[0], facts = [];
    var verdict = theory ? evidenceLabel[e.evidence_strength].replace(/ theory$/i, '') + ' claim' : '';
    if (k && k.low !== 0 && (k.low || k.high)) facts.push(['Killed', killedShort(e), '#ff8d85']);
    if (!theory) facts.push(['Evidence', evidenceLabel[e.evidence_strength] || 'Not assessed']);
    var primary = (e.sources || []).filter(function (s) { return s.tier === 1; }).length;
    var total = (e.sources || []).length;
    facts.push(['Sources', !primary ? String(total) : primary < total ? total + ' (' + primary + ' primary)' : total === 1 ? '1 primary record' : total + ', all primary']);
    if (e.status !== 'published' && facts.length < 3) facts.push(['Status', 'Under review']);
    return { id: e.id, url: siteBase() + 'events/' + e.id + '.html', title: e.title, when: e.date.display,
      kicker: (theory ? 'Checked against the record' : (typeInfo[e.type.primary] || {}).label || '') + (e.status === 'published' ? '' : ' · Draft'),
      verdict: verdict, verdictColor: e.evidence_strength === 'disproven' ? '#ff8d85' : '#e6c384',
      meta: [e.date.display, e.location.name].filter(Boolean).join(' · '), color: theory ? '#b8bcc8' : (typeInfo[e.type.primary] || {}).color || '#e0a458',
      text: theory && e.theory && e.theory.claim ? 'The claim: ' + e.theory.claim.replace(/([^.!?])$/, '$1.') + (e.evidence_strength === 'disproven' ? ' The available record contradicts it.' : ' The available record does not establish it.') : sec.what_happened || teaser(e),
      facts: facts, sources: sourceNames(e), credit: m && m.credit, place: { lat: e.location.lat, lng: e.location.lng } };
  }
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
    document.body.appendChild(b);
    var panel = document.createElement('div'); panel.id = 'otd'; panel.className = 'otd'; panel.hidden = true;
    panel.innerHTML = '<div class="otd-head"><b>' + esc(title) + '</b><button type="button" class="icon" data-close aria-label="Close">&times;</button></div>' +
      (items.length ? '<ol>' + items.map(function (x) {
        return '<li><button type="button" data-go="' + esc(x.e.id) + '"><span class="yr">' + x.year + (items.exact ? '' : '<small>' + esc(fmtMd(x.md)) + '</small>') + '</span><span><b>' + esc(x.e.title) + '</b><br>' + esc(x.text) + '</span></button></li>';
      }).join('') + '</ol><div class="otd-footer"><button type="button" class="primary otd-share" data-share-day>'+(items.exact?'Share today\'s story':'Share this week\'s story')+'</button></div>' : '<p class="notes">No dated events on the map fall on this day yet. Check back tomorrow.</p>');
    document.body.appendChild(panel);
    b.addEventListener('click', function () { panel.hidden = !panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden)); });
    panel.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-close]')) { panel.hidden = true;b.setAttribute('aria-expanded','false');b.focus({preventScroll:true});return; }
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
    var wasOpen = !$('story').hidden;
    $('story').hidden = true;
    if (state.person) { state.person = ''; }
    if (wasOpen && !tour.active) flyOut();
    if (tour.active) $('tour').hidden = false;
    state.event = ''; writeHash(); if(globe)renderClustered(true); if(window.OAAtlas)window.OAAtlas.update(shown,'');
    Object.keys(nodeCache).forEach(function (k) { nodeCache[k].classList.remove('active'); });
    if (window.OAIcons) window.OAIcons.setActive(null);
  }

  /* ---------- Timeline ---------- */
  // Readers drag the two handles themselves. Beneath the track, era bands lay out the whole span of history
  // (antiquity to today); each band is sized by the slider scale, so recent decades get more room. Click a band
  // to show that era. Positions run 0..1000.
  var BINS = 48, TL_MAX = 1000;
  var ERAS = [
    { name: 'Ancient', short: 'Ancient', to: 499, w: 0.7 },
    { name: 'Medieval', short: 'Medieval', from: 500, to: 1499, w: 1 },
    { name: 'Early modern (1500–1799)', short: '1500–1799', from: 1500, to: 1799, w: 1.4 },
    { name: 'The 1800s', short: '1800s', from: 1800, to: 1899, w: 1.6 },
    { name: 'World wars (1900–1945)', short: 'World wars', from: 1900, to: 1945, w: 1.8 },
    { name: 'Cold War (1946–1991)', short: 'Cold War', from: 1946, to: 1991, w: 2 },
    { name: 'Since 1992', short: 'Since 1992', from: 1992, w: 2.2 }
  ];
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
  function fmtYear(y) { return y < 0 ? (-y) + ' BCE' : String(y); }
  function binOf(y) { return Math.min(BINS - 1, Math.max(0, Math.floor(yearToPos(y) / TL_MAX * BINS))); }
  function setRange(from, to) {
    state.from = from == null || from <= yearMin ? null : from;
    state.to = to == null || to >= yearMax ? null : to;
    $('f-from').value = state.from != null ? state.from : '';
    $('f-to').value = state.to != null ? state.to : '';
    syncTimeline(); update();
  }
  function setupTimeline() {
    buildStops();
    [$('t-from'), $('t-to')].forEach(function (r) { r.min = 0; r.max = TL_MAX; r.step = 1; });
    var onInput = function () {
      var pa = parseInt($('t-from').value, 10), pb = parseInt($('t-to').value, 10);
      if (pa > pb) { if (this === $('t-from')) { pa = pb; $('t-from').value = pa; } else { pb = pa; $('t-to').value = pb; } }
      var a = posToYear(pa), b = posToYear(pb);
      state.from = a <= yearMin ? null : a;
      state.to = b >= yearMax ? null : b;
      $('f-from').value = state.from != null ? state.from : '';
      $('f-to').value = state.to != null ? state.to : '';
      syncSel(); update();
    };
    $('t-from').addEventListener('input', onInput);
    $('t-to').addEventListener('input', onInput);
    $('t-eras').innerHTML = liveEras.map(function (er, i) {
      return '<button type="button" data-i="' + i + '" style="left:' + (er.p0 / 10) + '%;width:' + ((er.p1 - er.p0) / 10) + '%" title="' + esc(er.name) + '"><span>' + esc(er.short) + '</span></button>';
    }).join('');
    $('t-eras').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-i]'); if (!b) return;
      var er = liveEras[+b.getAttribute('data-i')];
      setRange(er.from == null ? null : er.from, er.to == null ? null : er.to);
    });
    $('t-all').addEventListener('click', function () { setRange(null, null); });
  }
  function syncSel() {
    var f = state.from != null ? yearToPos(state.from) : 0, t = state.to != null ? yearToPos(state.to) : TL_MAX;
    $('t-sel').style.left = (f / 10) + '%'; $('t-sel').style.width = ((t - f) / 10) + '%';
    var fy = state.from != null ? state.from : yearMin, ty = state.to != null ? state.to : yearMax;
    Array.prototype.forEach.call(document.querySelectorAll('#t-eras button'), function (b) {
      var er = liveEras[+b.getAttribute('data-i')], ef = er.from == null ? yearMin : er.from, et = er.to == null ? yearMax : er.to;
      b.classList.toggle('on', ef >= fy && et <= ty);
      b.classList.toggle('part', !(ef >= fy && et <= ty) && et >= fy && ef <= ty);
    });
    $('t-all').hidden = state.from == null && state.to == null;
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
    var seen = false;
    try { seen = localStorage.getItem('oa-seen-about') === '1'; } catch (e) {}
    if (!seen && !state.event && !state.person) {
      var hint = document.createElement('div');
      hint.className = 'first-hint'; hint.setAttribute('role', 'status');
      hint.innerHTML = 'Click any marker to read what the records show. <button type="button" class="link">About this map</button> <button type="button" class="icon" aria-label="Dismiss">&times;</button>';
      document.body.appendChild(hint);
      var gone = function () { hint.remove(); try { localStorage.setItem('oa-seen-about', '1'); } catch (e) {} };
      hint.querySelector('.link').addEventListener('click', function () { gone(); open(); });
      hint.querySelector('.icon').addEventListener('click', gone);
      new MutationObserver(function () { if (!$('story').hidden) gone(); }).observe($('story'), { attributes: true, attributeFilter: ['hidden'] });
    }
    return close;
  }
  function refreshColors() {
    if (globe) setNodes(shown);
  }

  /* ---------- Topic cards (Covert & theories) ---------- */
  var TOPIC_GROUPS = [
    ['Corporate Cover-ups', function (e) { return !isTheory(e) && (e.corporate || /tobacco/i.test(e.id)); }],
    ['Political Cover-ups', function (e) { return !isTheory(e) && /watergate|nayirah|iran-contra|iraq-wmd/i.test(e.id); }],
    ['Documented Secret Programs', function (e) { return !isTheory(e) && e.type.primary === 'covert-program'; }],
    ['Human Experimentation', function (e) { return !isTheory(e) && e.type.primary === 'human-experimentation'; }],
    ['Covert Interventions Abroad', function (e) { return !isTheory(e) && e.type.primary === 'covert-intervention'; }],
    ['Other Documented Cases', function (e) { return !isTheory(e); }],
    ['Unproven Theories', function (e) { return e.evidence_strength === 'unproven'; }],
    ['Disproven Theories', function (e) { return e.evidence_strength === 'disproven'; }]
  ];
  // Featured files (Joshua, Dec 17). Matched on id or title so new entries slot in by name.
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
      '<div class="lesson-art"><span class="lesson-glyph">' + esc(glyph(e)) + '</span>' +
      (m ? '<img src="' + esc(m.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
      '<span class="file-badge badge ' + esc(e.evidence_strength) + '">' + esc(evidenceLabel[e.evidence_strength] || e.evidence_strength) + '</span></div>' +
      '<div class="lesson-info"><span class="eyebrow">' + esc((typeInfo[e.type.primary] || {}).label || '') + ' · ' + esc(e.date.display) + '</span>' +
      '<h3>' + esc(e.title) + '</h3><p class="record-teaser" title="'+esc(teaser(e))+'">' + esc(teaser(e)) + '</p>' +
      (rv ? '<p class="chapters">Came to light: ' + rv + '</p>' : '') +
      '<button type="button" class="primary" data-go="' + esc(e.id) + '">' + (isTheory(e) ? 'Check the claim' : 'Open the file') + '</button></div></article>';
  }
  function teaser(e) {
    return window.OAResearch&&window.OAResearch.describeRecord ? window.OAResearch.describeRecord(e) : 'Explore the historical context and supporting evidence.';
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
      '<span class="card-top"><span class="card-glyph">' + esc(glyph(e)) + '</span>' + cardBadge(e) + '</span>' +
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
    if (!state.event || (state.section && state.section !== 'covert')) return;
    var e = events.find(function (x) { return x.id === state.event; }); if (!e) return;
    if (isGood(e)) state.section = 'good'; else if (isTheory(e)) state.section = 'claims'; else if (isCovert(e)) state.section = 'covert';
    state.covert = state.section === 'covert';
    refreshFilterOptions();
  }
  function setSection(sec) {
    if (!$('story').hidden) { $('story').hidden = true; state.event = ''; if (window.OAIcons) window.OAIcons.setActive(null); }
    // A new section starts clean: Theia's question and any filters from the last section are dropped.
    var color = state.color; state = defaultState(); state.color = color; state.section = sec; state.covert = sec === 'covert';
    var tq = $('theia-q'); if (tq) tq.value = '';
    if (tour.active) endTour();
    refreshFilterOptions();
    syncControls(); renderLegend(); refreshColors(); update();
    showTopics(true);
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
    $('topics-open').addEventListener('click', function () { showTopics(true); });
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
  function featureContains(f, lng, lat) {
    var g = f.geometry; if (!g) return false;
    var polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    return polys.some(function (poly) {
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
    refreshFilterOptions(); syncControls();
    update();
  }
  function eventsIn(f) {
    if (f.properties.kind === 'state') return events.filter(function (e) { return e._state === f.properties.name; });
    var name = countryName(f);
    return events.filter(function (e) { return countries(e).indexOf(name) !== -1 || featureContains(f, e.location.lng, e.location.lat); });
  }
  function eventsBy(f) {
    if (f.properties.kind === 'state') return [];
    var name = countryName(f);
    return events.filter(function (e) { return parties(e).indexOf(name) !== -1; });
  }
  function eventButtons(list) {
    return '<ul class="place-events">' + list.slice().sort(function (a, b) { return (startYear(a) || 0) - (startYear(b) || 0); }).map(function (e) {
      return '<li><button type="button" data-go="' + esc(e.id) + '">' + esc(e.title) + ' <small>' + esc(e.date.display) + '</small></button></li>';
    }).join('') + '</ul>';
  }
  function slug(n) { return String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function openPlace(f) {
    if (!f) return;
    if (tour.active) return;
    if(window.OAAtlas)window.OAAtlas.closeCluster(false);
    var isState = f.properties.kind === 'state';
    var name = isState ? f.properties.name : countryName(f);
    var info = isState ? places.states[name] : places.countries[name];
    var visible = function (e) { return inSection(e) && (state.covert || !isTheory(e)); };
    var here = eventsIn(f).filter(visible), by = eventsBy(f).filter(visible);
    var h = '<button type="button" class="icon close" aria-label="Close">&times;</button>';
    h += '<h2>' + esc(name) + '</h2><p class="meta">' + esc(info && info.kind ? info.kind : (isState ? 'U.S. state' : 'Country')) + '</p>';
    if (isState) {
      h += '<p class="place-links"><button type="button" id="place-us-history">U.S. general history</button> <a href="history/united-states.html">Full U.S. history page</a></p>';
    }
    if (info) {
      h += '<dl class="place-facts">';
      if (info.capital) h += '<dt>Capital</dt><dd>' + esc(info.capital) + '</dd>';
      if (info.statehood) h += '<dt>Statehood</dt><dd>' + esc(info.statehood) + '</dd>';
      h += '</dl>';
      if (info.summary) h += '<p>' + esc(info.summary) + '</p>';
    }
    var hist = isState ? stateHistory[name] : countryHistory[name];
    if (hist && hist.turning_points && hist.turning_points.length) {
      var hs = {}; (hist.sources || []).forEach(function (s, i) { hs[s.id] = { n: i + 1, s: s }; });
      h += '<h3>General history</h3><ol class="place-history">' + hist.turning_points.map(function (t) {
        var src = hs[t.source];
        return '<li><span class="ph-year">' + esc(t.year) + '</span><b>' + esc(t.title) + '</b><p>' + esc(t.text) +
          (src ? ' <a class="theia-cite" href="' + esc(src.s.url) + '" target="_blank" rel="noopener" title="' + esc(src.s.title + ', ' + src.s.publisher) + '">[' + src.n + ']</a>' : '') + '</p>' +
          (t.event ? '<button type="button" data-go="' + esc(t.event) + '">Read the entry</button>' : '') + '</li>';
      }).join('') + '</ol>';
      h += '<p class="notes"><a href="history/' + (isState ? 'us-' : '') + esc(slug(name)) + '.html">Full history page for ' + esc(name) + '</a></p>';
    }
    h += '<h3>Events on the map here</h3>';
    h += here.length ? eventButtons(here) : '<p class="notes">No events on the map are located here yet.</p>';
    if (here.length) {
      var canFilter = isState || $('f-country').querySelector('option[value="' + name.replace(/"/g, '') + '"]');
      if (canFilter) h += '<p><button type="button" id="place-filter">Show only events here</button></p>';
    }
    if (by.length) {
      h += '<h3>Events where ' + esc(name) + ' was responsible</h3>' + eventButtons(by);
      h += '<p><button type="button" id="place-party">Show only these on the map</button></p>';
    }
    var el = $('story');
    el.innerHTML = h;
    if (window.innerWidth <= 700) { $('filters').classList.remove('open'); }
    el.hidden = false; el.scrollTop = 0; el.focus();
    el.querySelector('.close').addEventListener('click', closeStory);
    Array.prototype.forEach.call(el.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () { openStory(b.getAttribute('data-go')); });
    });
    var pf = $('place-filter');
    if (pf) pf.addEventListener('click', function () {
      if (isState) state.usstate = name; else state.country = name;
      syncControls(); update();
    });
    var ush = $('place-us-history');
    if (ush) ush.addEventListener('click', function () { window.OurAtrocities.openPlace('United States'); });
    var pp = $('place-party');
    if (pp) pp.addEventListener('click', function () { state.party = name; syncControls(); update(); });
    if (globe) { globe.controls().autoRotate = false; }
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
      history.replaceState(null, '', location.pathname + location.search + '#' + p.toString());
      askCache = { q: found.q, ids: {}, corrected: found.corrected };
      found.ids.forEach(function (id) { askCache.ids[id] = 1; });
      if (window.OAAtlas) window.OAAtlas.closeCluster(false);
      if (window.OAIcons) window.OAIcons.setActive(null);
      state = readHash(); $('story').hidden = true; showTopics(false);
      refreshFilterOptions(); syncControls(); renderLegend(); refreshColors(); update();
      clearTimeout(frameTimer);
      if (commit && shown.length === 1) { openStory(shown[0].id); return; }
      var first = shown.find(function (e) { return e.id === found.ids[0]; }) || shown[0];
      frameTimer = setTimeout(function () { frameEvents(shown, first); }, commit ? 0 : 450);
    },
    // Theia calls this when its search box is emptied: drop the question and every filter, keep the section.
    clearFilters: function () {
      if (!state.ask && !activeFilterCount()) return;
      var keep = state.section; state = defaultState(); state.section = keep; state.covert = keep === 'covert';
      refreshFilterOptions(); syncControls(); renderLegend(); refreshColors(); $('story').hidden = true; update();
    },
    ids: function () { return { events: events.map(function (e) { return e.id; }), people: people.map(function (p) { return p.id; }) }; },
    openPlace: function (name) {
      if (!placeFeatures) return false;
      var f = placeFeatures.states.concat(placeFeatures.countries).find(function (x) { return x.properties.name === name || countryName(x) === name; });
      openPlace(f); return !!f;
    }
  };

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
  function lessonCover(l) {
    if (l.def.image) return l.def.image;
    var ids = (l.def.cover ? [l.def.cover] : []).concat(l.steps.map(function (s) { return s.event.id; }));
    for (var i = 0; i < ids.length; i++) { var m = (media[ids[i]] || [])[0]; if (m) return m; }
    for (var j = 0; j < l.steps.length; j++) if (l.steps[j].image) return l.steps[j].image;
    return null;
  }
  function renderLessons() {
    var color = function (t) { return (typeInfo[t] || {}).color || '#e0a458'; };
    $('lessons-body').innerHTML = lessonList().map(function (l) {
      var n = l.steps.length, p = loadProgress(l.key);
      var at = Math.max(0, Math.min(n, p.done ? n : p.i + 1));
      var pct = Math.round(at / n * 100);
      var cta = p.done ? 'Review' : at > 0 ? 'Continue: stop ' + Math.min(n, at + (p.i >= 0 ? 0 : 1)) + ' of ' + n : 'Start';
      var g = window.OAIcons ? window.OAIcons.glyphs[l.def.icon] || '◆' : '◆';
      var cover = lessonCover(l);
      var art = '<div class="lesson-art" style="--c:' + color(l.def.icon) + '"><span class="lesson-glyph">' + esc(g) + '</span>' +
        (cover ? '<img src="' + esc(cover.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp')) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        (p.done ? '<span class="lesson-done">Completed</span>' : '') + '</div>';
      var chapters = [];
      l.steps.forEach(function (s) { if (s.chapter && chapters.indexOf(s.chapter) === -1) chapters.push(s.chapter); });
      return '<article class="lesson-card" style="--c:' + color(l.def.icon) + '">' + art +
        '<div class="lesson-info"><span class="eyebrow">' + n + ' stops · about ' + Math.max(5, n * 2) + ' min</span>' +
        '<h3>' + esc(l.def.title) + '</h3><p>' + esc(l.def.blurb || '') + '</p>' +
        ((l.def.learn || []).length ? '<ul class="learn">' + l.def.learn.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        (chapters.length > 1 ? '<p class="chapters">' + chapters.map(esc).join(' · ') + '</p>' : '') +
        '<div class="lesson-progress" aria-label="' + pct + '% complete"><span style="width:' + pct + '%"></span></div>' +
        '<button type="button" class="primary" data-lesson="' + esc(l.key) + '">' + esc(cta) + '</button>' +
        ' <button type="button" class="link" data-worksheet="' + esc(l.key) + '">Printable worksheet</button>' +
        ' <button type="button" class="link" data-lesson-link="' + esc(l.key) + '">Copy link to this lesson</button>' +
        (at > 0 ? ' <button type="button" class="link" data-restart="' + esc(l.key) + '">Start over</button>' : '') +
        '</div></article>';
    }).join('') || '<p class="notes">Lessons will appear here once their events are on the map.</p>';
  }
  // Teacher mode: a print-ready worksheet with an answer key on its own page.
  function openWorksheet(key) {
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
    var w = window.open('', '_blank');
    if (!w) { alert('Allow pop-ups to open the worksheet.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  }
  function openLessons() {
    closeAboutPanel();
    if (tour.active) endTour();
    renderLessons();
    $('lessons').hidden = false;
    var b = $('lessons-body').querySelector('button'); if (b) b.focus();
  }
  function setupLessons() {
    $('lessons-close').addEventListener('click', function () { $('lessons').hidden = true; });
    $('lessons').addEventListener('click', function (ev) {
      if (ev.target === $('lessons')) { $('lessons').hidden = true; return; }
      var ws = ev.target.closest('[data-worksheet]');
      if (ws) { openWorksheet(ws.getAttribute('data-worksheet')); return; }
      var b = ev.target.closest('[data-lesson]'), r = ev.target.closest('[data-restart]');
      var ln = ev.target.closest('[data-lesson-link]');
      if (ln) { copyText(siteBase() + 'atlas.html#lesson=' + ln.getAttribute('data-lesson-link'), ln, 'Link copied'); return; }
      if (r) { resetLesson(r.getAttribute('data-restart')); startTour(r.getAttribute('data-restart'), false); }
      else if (b) startTour(b.getAttribute('data-lesson'), true);
    });
  }
  function loadProgress(name) {
    try { return JSON.parse(localStorage.getItem('oa-tour-' + name + '-pos')) || { i: -1 }; }
    catch (e) { return { i: -1 }; }
  }
  function saveProgress() {
    var old = loadProgress(tour.name);
    var done = !!old.done || tour.i >= tour.steps.length;
    try { localStorage.setItem('oa-tour-' + tour.name + '-pos', JSON.stringify({ i: Math.min(tour.i, tour.steps.length - 1), done: done })); } catch (e) {}
  }
  var study = (function () { try { return JSON.parse(localStorage.getItem('oa-learning')) || {}; } catch (e) { return {}; } })();
  study.answers = study.answers || {}; study.notes = study.notes || {}; study.lab = study.lab || {};
  function saveStudy() { try { localStorage.setItem('oa-learning', JSON.stringify(study)); } catch (e) {} }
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
    if (tour.active) endTour(true);
    closeAboutPanel();
    $('lessons').hidden = true;
    $('story').hidden = true; state.event = ''; state.person = '';
    if (window.OAAtlas) window.OAAtlas.closeCluster(false);
    $('filters').classList.remove('open'); document.body.classList.remove('filters-open'); $('toggle-filters').setAttribute('aria-expanded', 'false');
    var hint = document.querySelector('.first-hint'); if (hint) hint.remove();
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
  function quizHtml(e, q, key, heading) {
    q = q || (learning[e.id] || {}).question; if (!q) return '';
    var a = study.answers[key || e.id];
    var answered = a != null;
    var h = '<div class="quiz"><h4>' + esc(heading || 'Check your understanding') + '</h4><p>' + esc(q.prompt) + '</p><div class="opts">';
    q.options.forEach(function (o, k) {
      var cls = answered ? (k === q.answer ? 'right' : (k === a ? 'wrong' : '')) : '';
      h += '<button type="button" data-opt="' + k + '" class="' + cls + '"' + (answered ? ' disabled' : '') + '>' + esc(o) + '</button>';
    });
    h += '</div>';
    if (answered) h += '<p class="feedback"><b>' + (a === q.answer ? 'Correct.' : 'Not quite.') + '</b> ' + esc(q.explain) + '</p>';
    return h + '</div>';
  }
  function reflectHtml(e) {
    var r = (learning[e.id] || {}).reflect; if (!r) return '';
    var note = study.notes[e.id] || '';
    return '<div class="reflect"><h4>Think about it</h4><p>' + esc(r) + '</p>' +
      '<label class="visually-hidden" for="story-note">Your thoughts</label>' +
      '<textarea id="story-note" placeholder="Write a sentence or two. Your notes stay on this device.">' + esc(note) + '</textarea>' +
      '<span class="saved" id="story-saved"></span></div>';
  }
  function learningHtml(e) {
    var q = quizHtml(e), r = reflectHtml(e);
    return q || r ? '<h3>Learn more</h3>' + q + r : '';
  }
  function bindLearning(e, root, q, key, heading) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-opt]'), function (b) {
      b.addEventListener('click', function () {
        study.answers[key || e.id] = parseInt(b.getAttribute('data-opt'), 10); saveStudy();
        var box = root.querySelector('.quiz'); var tmp = document.createElement('div'); tmp.innerHTML = quizHtml(e, q, key, heading);
        box.replaceWith(tmp.firstChild); bindLearning(e, root, q, key, heading);
        var fb = root.querySelector('.quiz .feedback'); if (fb) fb.scrollIntoView({ block: 'nearest' });
        if (tour.active) renderDots();
      });
    });
    var ta = root.querySelector('#story-note'), timer;
    if (ta && !ta._bound) {
      ta._bound = true;
      ta.addEventListener('input', function () {
        study.notes[e.id] = ta.value; clearTimeout(timer);
        timer = setTimeout(function () { saveStudy(); var sv = $('story-saved'); if (sv) sv.textContent = 'Saved on this device'; }, 400);
      });
    }
  }
  function figureHtml(e, small, img) {
    var m = img || (media[e.id] || [])[0]; if (!m) return '';
    return '<figure class="' + (small ? 'thumb' : 'photo') + '"><img src="' + esc(small ? m.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp') : m.src) + '" alt="' + esc(m.alt || '') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest(\'figure\').remove()">' +
      (small ? '' : '<figcaption>' + esc(m.caption || '') + ' <a href="' + esc(m.link) + '" target="_blank" rel="noopener">' + esc(m.credit || 'Source') + '</a></figcaption>') + '</figure>';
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
    $('start-tour-top').addEventListener('click', openLessons);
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
  function update() {
    shown = tour.active ? lessonEvents() : events.filter(matches);
    if (globe) setNodes(shown);
    if (window.OAAtlas) window.OAAtlas.update(shown,state.event);
    if (tour.active) markLessonStops();
    renderHistogram();
    if (state.color !== "party") renderLegend();
    if (!$('topics').hidden) renderTopics();
    var n = activeFilterCount();
    $('filter-count').textContent = n ? '(' + n + ')' : '';
    $('result-count').textContent = 'Showing ' + shown.length + ' of ' + events.filter(inSection).length + ' events';
    renderAskChip();
    writeHash();
  }

  function init(data) {
    events = data.filter(function (e) { return e.location && typeof e.location.lat === 'number'; });
    events.forEach(function (e) { if (e.parent) hasChildren[e.parent] = true; });
    var lessonLink = lessonFromHash();   // read before writeHash() rewrites the address
    state = readHash();
    setupFilters();
    setupTimeline();
    var closeAbout = setupAbout();
    closeAboutPanel = closeAbout;
    setupTour();
    setupLessons();
    setupTopics();
    renderLegend();
    if (window.OAAtlas) window.OAAtlas.connect({
      open:function(id){ var e = tour.active && tour.steps.map(function (s) { return s.event; }).find(function (x) { return x.id === id; }); if (e) markerClick(e); else openStory(id); },
      cluster:function(){ if(globe)globe.controls().autoRotate=false; $('story').hidden=true;document.body.classList.remove('story-open');state.event='';state.person='';writeHash();if(window.OAIcons)window.OAIcons.setActive(null);$('filters').classList.remove('open');document.body.classList.remove('filters-open');$('toggle-filters').setAttribute('aria-expanded','false');showTopics(false); },

      place:function(name,kind){ var f=placeFeatures && (kind==='state'?placeFeatures.states:placeFeatures.countries).find(function(x){return x.properties.name===name;}); if(f)openPlace(f); },
      mode:function(mode,tools){if(globe){if(mode==='globe'){if(tools){labelsVisible=tools.querySelector('[data-map-action=labels]').getAttribute('aria-pressed')==='true';bordersVisible=tools.querySelector('[data-map-action=borders]').getAttribute('aria-pressed')==='true';updateAtlasLabels();globe.polygonStrokeColor(globe.polygonStrokeColor());}globe.resumeAnimation && globe.resumeAnimation(); globe.width(innerWidth).height(innerHeight);}else {globe.pauseAnimation && globe.pauseAnimation();}}},
      layers:function(options,historical){
        if(!globe)return;var P=window.OAPrefs||{};
        if(globe.__oaBase!==options.base){globe.__oaBase=options.base;globe.globeImageUrl(options.base==='terrain'?'assets/img/earth-topology.jpg':(P.lite&&P.lite()?'assets/img/earth-blue-marble-lite.jpg':'assets/img/earth-blue-marble.jpg'));}
        if(typeof globe.pathsData==='function')globe.pathsData(historical?historical.paths:[]).pathPoints(function(r){return r;}).pathPointLat(function(p){return p[1];}).pathPointLng(function(p){return p[0];}).pathPointAlt(.009).pathColor(function(){return '#ddb479';}).pathStroke(null);
        renderClustered(true);
      },
      zoom:function(factor){if(!globe)return;var p=globe.pointOfView();globe.controls().autoRotate=false;
        globe.pointOfView({lat:p.lat,lng:p.lng,altitude:Math.max(.13,Math.min(4,p.altitude/factor))},0);
      },
      action:function(k,b){if(!globe)return;var p=globe.pointOfView(), controls=globe.controls();
        if(k==='plus'||k==='minus')globe.pointOfView({lat:p.lat,lng:p.lng,altitude:Math.max(.13,Math.min(4,p.altitude*(k==='plus'?.65:1.5)))},350);
        if(k==='home')globe.pointOfView({lat:39,lng:-98,altitude:2.3},650);
        if(k==='labels'){labelsVisible=!labelsVisible;b.setAttribute('aria-pressed',String(labelsVisible));updateAtlasLabels();}
        if(k==='borders'){bordersVisible=!bordersVisible;b.setAttribute('aria-pressed',String(bordersVisible));globe.polygonStrokeColor(globe.polygonStrokeColor());}
        if(k==='markers'&&!window.OAIcons){b.disabled=true;return;}
        if(k==='markers'&&window.OAIcons){use3DIcons=!use3DIcons;b.setAttribute('aria-pressed',String(use3DIcons));renderClustered(true);}
        if(k==='rotate'){controls.autoRotate=!controls.autoRotate;b.setAttribute('aria-pressed',String(controls.autoRotate));}
      }
    });
    if (!TEXT_VIEW) {
      try {
        setupGlobe();
        if(window.OAAtlas) {
          // Wait until the renderer has loaded the plane texture, with a fallback for a failed image.
          var checks=0;
          var timer=setInterval(function(){checks++;
            try { if(globe && globe.globeMaterial().map && globe.globeMaterial().map.image){clearInterval(timer);window.OAAtlas.ready();} }
            catch(e){}
            if(checks>100){clearInterval(timer);window.OAAtlas.fail('The Earth texture did not finish loading. Try the 2D map or records list.');}
          },100);
        }
      } catch (err) {
        globe = null; console.warn('Globe unavailable:', err);
        if(window.OAAtlas) window.OAAtlas.fail('WebGL could not initialize. You can still use the 2D map or records list.');
        else $('globe').innerHTML = '<p class="noscript">The globe is unavailable. <a href="index.html">Open the Evidence Vault</a>.</p>';
        if(window.topojson && window.OAAtlas)Promise.all([getJson('assets/vendor/countries-110m.json'),getJson('assets/vendor/us-states-10m.json').catch(function(){return null;})]).then(function(res){
          var f=topojson.feature(res[0],res[0].objects.countries).features,st=res[1]?topojson.feature(res[1],res[1].objects.states).features:[];
          f.forEach(function(x){x.properties.kind='country';});st.forEach(function(x){x.properties.kind='state';});
          placeFeatures={countries:f,states:st};assignPlaces();window.OAAtlas.features(f,window.OAAtlas.geographicLabels(f.concat(st)),st);
        }).catch(function(){});
      }
    }
    fitSectionToEvent();
    syncControls();
    update();
    // Nothing opens on its own: a reload of the home page drops a story left in the address bar, and the
    // topics panel stays closed until the reader asks for it. Event pages (events/<id>.html) still open their story.
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (nav.type === 'reload' && !TEXT_VIEW && !window.OA_START && (state.event || state.person)) { state.event = ''; state.person = ''; writeHash(); }
    if (state.event) openStory(state.event); else if (state.person) openPerson(state.person); else $('story').hidden = true;
    document.documentElement.classList.remove('oa-fresh');
    showTopics(false);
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
    window.addEventListener('hashchange', function () {
      var link = lessonFromHash();
      if (link) { startTour(link, true); return; }
      if (tour.active) endTour();
      state = readHash(); refreshFilterOptions(); fitSectionToEvent(); syncControls(); renderLegend(); refreshColors(); update();
      if (state.event) openStory(state.event); else if (state.person) openPerson(state.person); else $('story').hidden = true;
      showTopics(!state.event && !state.person);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var sm = $('share-modal'), od = $('otd');
      if (sm && !sm.hidden) { window.OACards.close(); return; }
      if (od && !od.hidden) { od.hidden = true; return; }
      if (!$('about').hidden) closeAbout(); else if (!$('lessons').hidden) $('lessons').hidden = true; else if (!$('story').hidden) closeStory(); else if (tour.active) endTour();
    });
  }

  // Start every data request at once; nothing waits on anything else.
  var getOpt = function (u, dflt) { return fetch(u).then(function (r) { return r.ok ? r.json() : dflt; }).catch(function () { return dflt; }); };
  var pending = {
    tours: getOpt('data/tours.json', {}), places: getOpt('data/places.json', null), history: getOpt('data/history.json', null),
    learning: getOpt('data/learning.json', {}), media: getOpt('data/media.json', {}),
    expansion: getOpt('data/expansion.json', []), good: getOpt('data/good.json', null), patches: getOpt('data/current-patches.json', null), people: getOpt('data/people.json', null), portraits:getOpt('data/portraits.json', {}),
    events: fetch('data/events.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
  };
  Promise.all([pending.tours, pending.places, pending.learning, pending.media, pending.history])
    .then(function (res) {
      tours = res[0] || {};
      var pl = res[1]; if (pl) places = { aliases: pl.aliases || {}, states: pl.states || {}, countries: pl.countries || {} };
      learning = (res[2] && res[2].events) || {}; media = (res[3] && res[3].events) || {};
      countryHistory = (res[4] && res[4].countries) || {};
      stateHistory = (res[4] && res[4].us_states) || {};
      return pending.events;
    })
    .then(function (main) {
      return Promise.all([pending.good, pending.patches, pending.people, pending.expansion, pending.portraits]).then(function (extra) {
        people = (extra[2] && (extra[2].people || (Array.isArray(extra[2]) ? extra[2] : []))) || [];
        people.forEach(function(p){if(extra[4]&&extra[4][p.id])p.portrait=extra[4][p.id];});
        var all = main.concat(extra[3] || []), seen = {};
        all.forEach(function (e) { seen[e.id] = 1; });
        var good = extra[0] && (Array.isArray(extra[0]) ? extra[0] : extra[0].events || []);
        (good || []).forEach(function (e) { if (!seen[e.id]) { if (!e.kind) e.kind = 'positive'; all.push(e); seen[e.id] = 1; } });
        var patches = extra[1] || {};
        if (patches.patches) patches = patches.patches;
        all.forEach(function (e) {
          var pt = patches[e.id]; if (!pt || typeof pt !== 'object') return;
          if (pt.current) e.current = pt.current;
          if (pt.court) e.court = pt.court;
          if (pt.sources_add) {
            e.sources = e.sources || [];
            pt.sources_add.forEach(function (src) { if (!e.sources.some(function (x) { return x.id === src.id; })) e.sources.push(src); });
          }
        });
        return all;
      });
    })
    .then(init)
    .catch(function (err) {
      if(window.OAAtlas) window.OAAtlas.fail('The historical data could not be loaded. Open the Evidence Vault or try refreshing.');
      document.body.insertAdjacentHTML('beforeend', '<p class="noscript">Could not load the event data (' + esc(err.message) +
        '). If you opened this file directly, run a local web server instead, for example: python3 -m http.server</p>');
    });
})();
