/* Theia: the site's search assistant.
 * Answers questions only from the entries on this site, cites their sources, and keeps their evidence labels.
 * No AI model, no server, no tracking: everything runs in the reader's browser.
 * Talks to the map only through the URL hash (see app.js readHash), so it does not depend on app.js internals. */
(function () {
  'use strict';

  var TYPE_LABELS = {
    'genocide': 'Genocide', 'massacre': 'Massacre', 'war-crime': 'War crime', 'torture-detention': 'Torture and detention abuse',
    'forced-removal': 'Forced removal and internment', 'enslavement-forced-labor': 'Enslavement and forced labor',
    'repression': 'Repression', 'covert-intervention': 'Covert intervention', 'protest-resistance': 'Protest and resistance',
    'covert-program': 'Covert program', 'human-experimentation': 'Human experimentation', 'conquest-occupation': 'Conquest and occupation',
    'rights-law': 'Rights and laws', 'welfare-opportunity': 'Welfare and opportunity', 'humanitarian-aid': 'Humanitarian aid',
    'environment-health': 'Environment and health', 'redress-apology': 'Redress and apology', 'justice-accountability': 'Justice and accountability'
  };
  var EVIDENCE_LABELS = { established: 'Established', 'well-documented': 'Well documented', contested: 'Contested', unproven: 'Unproven theory', disproven: 'Disproven theory' };
  var PLURAL = { 'genocide': 'genocides', 'massacre': 'massacres', 'war-crime': 'wars and war crimes', 'covert-intervention': 'covert interventions and coups',
    'covert-program': 'covert programs', 'human-experimentation': 'human experiments', 'conquest-occupation': 'conquests and occupations',
    'protest-resistance': 'protests and resistance', 'forced-removal': 'forced removals and internments' };
  var TIER = { 1: 'Primary record', 2: 'Investigation or scholarship', 3: 'Reference' };

  /* Words and phrases Theia understands as filters. Longest phrases are matched first. */
  var TYPE_WORDS = {
    'genocide': ['genocide', 'genocides', 'genocidal', 'extermination', 'ethnic cleansing', 'mass extermination'],
    'massacre': ['massacre', 'massacres', 'massacred', 'slaughter', 'killings', 'mass killing', 'mass killings', 'mass shooting'],
    'war-crime': ['war crime', 'war crimes', 'war', 'wars', 'bombing', 'bombings', 'airstrike', 'airstrikes'],
    'torture-detention': ['torture', 'tortured', 'detention', 'prisoner abuse', 'black site', 'black sites'],
    'forced-removal': ['forced removal', 'removal', 'removals', 'deportation', 'deportations', 'internment', 'interned', 'relocation', 'concentration camp', 'concentration camps'],
    'enslavement-forced-labor': ['slavery', 'slave', 'slaves', 'enslaved', 'enslavement', 'forced labor', 'slave trade'],
    'repression': ['repression', 'crackdown', 'crackdowns', 'persecution', 'police violence'],
    'covert-intervention': ['coup', 'coups', 'regime change', 'covert intervention', 'overthrow', 'overthrew'],
    'protest-resistance': ['protest', 'protests', 'uprising', 'uprisings', 'resistance', 'rebellion', 'general strike'],
    'covert-program': ['covert program', 'covert programs', 'secret program', 'secret programs', 'mind control'],
    'human-experimentation': ['experiment', 'experiments', 'experimentation', 'human experiment', 'human experiments', 'medical experiments'],
    'conquest-occupation': ['conquest', 'conquests', 'occupation', 'occupations', 'invasion', 'invasions', 'colonization', 'colonial', 'colonialism', 'annexation'],
    'rights-law': ['civil rights', 'rights law', 'voting rights'],
    'humanitarian-aid': ['humanitarian aid', 'foreign aid', 'relief'],
    'redress-apology': ['apology', 'apologies', 'reparations', 'redress', 'compensation'],
    'justice-accountability': ['prosecution', 'prosecutions', 'tribunal', 'accountability']
  };
  var ENTITY_ALIASES = {
    'us': 'United States', 'u s': 'United States', 'usa': 'United States', 'u s a': 'United States', 'america': 'United States',
    'american': 'United States', 'americans': 'United States', 'united states of america': 'United States', 'the us': 'United States',
    'us government': 'United States', 'us military': 'United States', 'us army': 'United States',
    'uk': 'United Kingdom', 'britain': 'United Kingdom', 'british': 'United Kingdom', 'england': 'England', 'english': 'England',
    'soviet': 'Soviet Union', 'soviets': 'Soviet Union', 'ussr': 'Soviet Union', 'nazi': 'Nazi Germany', 'nazis': 'Nazi Germany',
    'german': 'Germany', 'germans': 'Germany', 'russian': 'Russia', 'russians': 'Russia', 'israeli': 'Israel', 'israelis': 'Israel',
    'gaza': 'Palestine', 'palestinian': 'Palestine', 'palestinians': 'Palestine', 'west bank': 'Palestine',
    'chinese': 'China', 'japanese': 'Japan', 'spanish': 'Spain', 'french': 'France', 'turkish': 'Turkey', 'ottoman': 'Ottoman Empire', 'ottomans': 'Ottoman Empire',
    'isis': 'Islamic State', 'isil': 'Islamic State', 'khmer rouge': 'Democratic Kampuchea (Khmer Rouge)', 'rsf': 'Rapid Support Forces (Sudan)',
    'congo': 'Democratic Republic of the Congo', 'drc': 'Democratic Republic of the Congo', 'bosnia': 'Bosnia and Herzegovina',
    'korea': 'Korea', 'vietnamese': 'Vietnam', 'iraqi': 'Iraq', 'afghan': 'Afghanistan', 'mexican': 'Mexico', 'filipino': 'Philippines'
  };
  var STOP = ('a an the of in on at to for from by with and or about into over under during against what who whom when where which why how ' +
    'is are was were be been being do does did done has have had i me my we our you your it its this that these those there their they them ' +
    'show tell list find give find search all any some every much many more most people person anything everything something happen happened ' +
    'please can could would should will know want see look ever kind kinds sort type types thing things time times year years entry entries event events ' +
    'record records document documented documents commit committed carried carry out against responsible').split(' ');
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });

  var EXAMPLES = [
    'Massacres by the U.S. in the 1800s',
    'Deadliest genocides',
    'CIA coups',
    'What happened at My Lai?',
    'Human experiments on Americans',
    'Is the moon landing fake?',
    'Cases in court now',
    'What did the U.S. apologize for?'
  ];

  var $ = function (id) { return document.getElementById(id); };
  var events = [], byId = {}, docs = [], df = {}, avgLen = {}, ready = null;
  var entityIndex = {}, phraseKeys = [], usStates = [];
  var FIELDS = { title: 5, place: 3, who: 3, types: 2, body: 1 };

  /* ---------- Text helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/u\.s\.a?\.?/g, 'us ').replace(/['\u2019]s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 4 && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /[^su]s$/.test(w)) return w.slice(0, -1);
    if (w.length > 6 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 5 && /ed$/.test(w)) return w.slice(0, -2);
    return w;
  }
  function tokens(s) { return norm(s).split(' ').filter(function (w) { return w && !STOPSET[w]; }).map(stem); }
  function yearOf(s) { var m = String(s || '').match(/-?\d{3,4}/); return m ? parseInt(m[0], 10) : null; }
  function startYear(e) { return yearOf(e.date && e.date.start); }
  function endYear(e) { return yearOf(e.date && e.date.end) || startYear(e); }
  function killedHigh(e) { var k = e.scale && e.scale.killed; return k ? (k.high || k.low || 0) : 0; }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function killedText(e) {
    var k = e.scale && e.scale.killed;
    if (!k || (k.low == null && k.high == null)) return '';
    if (k.high == null) return 'At least ' + fmt(k.low);
    if (k.low == null) return 'Up to ' + fmt(k.high);
    return k.low === k.high ? fmt(k.low) : fmt(k.low) + ' to ' + fmt(k.high);
  }
  function parties(e) { return (e.responsible || []).map(function (r) { return r.party; }).filter(function (p) { return p && !/^no state party$/i.test(p); }); }
  function countries(e) { return String((e.location && e.location.country) || '').split(';').map(function (s) { return s.trim(); }).filter(Boolean); }
  function typesOf(e) { return [e.type.primary].concat(e.type.secondary || []); }
  function isTheory(e) { return e.evidence_strength === 'unproven' || e.evidence_strength === 'disproven'; }
  function isGood(e) { return e.kind === 'positive' || e.kind === 'good'; }
  function isNow(e) { return !!(e.current && e.current.status); }
  var ABBR = /(?:\b(?:Col|Gen|Lt|Capt|Sgt|Maj|Adm|Gov|Sen|Rep|Pres|Mr|Mrs|Ms|Dr|St|Mt|Ft|No|Jr|Sr|Inc|Co|vs|approx|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec)|\b[A-Z]|\bU\.S|\bU\.N|\bD\.C)\.$/;
  function sentences(s) {
    var parts = String(s || '').split(/(?<=[.!?])\s+(?=[A-Z0-9"\u201c(])/), out = [];
    parts.forEach(function (x) { if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ' ' + x; else out.push(x); });
    return out;
  }

  /* ---------- Data and index ---------- */
  function load() {
    if (ready) return ready;
    var get = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    ready = Promise.all([get('data/events.json'), get('data/good.json'), get('data/current-patches.json'), get('data/places.json'), get('data/theia-aliases.json')]).then(function (res) {
      if (res[4] && res[4].aliases) Object.keys(res[4].aliases).forEach(function (k) { userAliases.push([norm(k), norm(res[4].aliases[k])]); });
      var all = (res[0] || []).slice(), seen = {};
      all.forEach(function (e) { seen[e.id] = 1; });
      var good = res[1] && (Array.isArray(res[1]) ? res[1] : res[1].events || []);
      (good || []).forEach(function (e) { if (!seen[e.id]) { if (!e.kind) e.kind = 'positive'; all.push(e); seen[e.id] = 1; } });
      var patches = (res[2] && (res[2].patches || res[2])) || {};
      all.forEach(function (e) {
        var p = patches[e.id]; if (!p || typeof p !== 'object') return;
        if (p.current) e.current = p.current;
        if (p.court) e.court = p.court;
        if (p.sources_add) { e.sources = e.sources || []; p.sources_add.forEach(function (s) { if (!e.sources.some(function (x) { return x.id === s.id; })) e.sources.push(s); }); }
      });
      usStates = res[3] && res[3].states ? Object.keys(res[3].states) : [];
      build(all.filter(function (e) { return e && e.id && e.title && e.type; }));
    });
    return ready;
  }

  function build(list) {
    events = list; byId = {}; docs = []; df = {};
    var sums = {};
    Object.keys(FIELDS).forEach(function (f) { sums[f] = 0; });
    list.forEach(function (e) {
      byId[e.id] = e;
      var s = e.sections || {};
      var said = (s.what_those_responsible_said || []).map(function (q) { return (q.speaker || '') + ' ' + (q.quote || ''); }).join(' ');
      var disp = (s.what_is_disputed || []).map(function (d) { return (d.question || '') + ' ' + (d.positions || []).map(function (p) { return p.view; }).join(' '); }).join(' ');
      var theory = e.theory ? [e.theory.claim, e.theory.what_is_supported, e.theory.what_is_not_supported].join(' ') : '';
      var raw = {
        title: e.title,
        place: [e.location && e.location.name, e.location && e.location.country].join(' '),
        who: (e.responsible || []).map(function (r) { return r.party + ' ' + (r.unit || ''); }).join(' '),
        types: typesOf(e).map(function (t) { return (TYPE_LABELS[t] || t) + ' ' + t.replace(/-/g, ' '); }).join(' '),
        body: [s.what_happened, s.who_was_affected, s.what_the_records_show, said, disp, theory, (e.timeline || []).map(function (t) { return t.text || t.event || ''; }).join(' ')].join(' ')
      };
      var d = { e: e, tf: {}, len: {} };
      var seenTerm = {};
      Object.keys(FIELDS).forEach(function (f) {
        var ts = tokens(raw[f]); var tf = {};
        ts.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; seenTerm[t] = 1; });
        d.tf[f] = tf; d.len[f] = ts.length; sums[f] += ts.length;
      });
      d.titleNorm = norm(e.title);
      Object.keys(seenTerm).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
      docs.push(d);
    });
    Object.keys(FIELDS).forEach(function (f) { avgLen[f] = sums[f] / Math.max(1, list.length); });

    // Names Theia can recognise: every responsible party and country in the data, plus common aliases.
    entityIndex = {};
    list.forEach(function (e) {
      parties(e).concat(countries(e)).forEach(function (n) { entityIndex[norm(n)] = n; });
    });
    Object.keys(ENTITY_ALIASES).forEach(function (k) { entityIndex[k] = ENTITY_ALIASES[k]; });
    var keys = {};
    Object.keys(TYPE_WORDS).forEach(function (t) { TYPE_WORDS[t].forEach(function (w) { keys[norm(w)] = { kind: 'type', value: t }; }); });
    Object.keys(entityIndex).forEach(function (k) { if (k.length > 1) keys[k] = { kind: 'entity', value: entityIndex[k] }; });
    usStates.forEach(function (s) { keys[norm(s)] = { kind: 'usstate', value: s }; });
    phraseKeys = Object.keys(keys).sort(function (a, b) { return b.split(' ').length - a.split(' ').length || b.length - a.length; })
      .map(function (k) { return { key: k, info: keys[k] }; });
  }

  /* ---------- Understanding the question ---------- */
  function parse(q) {
    var p = { raw: q, terms: [], types: [], entities: [], usstate: '', from: null, to: null, sort: '', theories: false, onlyDisproven: false,
      good: false, now: false, count: false, disputed: false, understood: [] };
    var s = ' ' + expandAliases(norm(q)) + ' ';
    var take = function (re, fn) { s = s.replace(re, function () { fn.apply(null, arguments); return ' '; }); };

    take(/ between (\d{3,4}) (?:and|to) (\d{3,4})(?= )/g, function (m, a, b) { p.from = +a; p.to = +b; });
    take(/ from (\d{3,4}) (?:to|until|through) (\d{3,4})(?= )/g, function (m, a, b) { p.from = +a; p.to = +b; });
    take(/ (\d{3,4}) (?:to|until|through) (\d{3,4})(?= )/g, function (m, a, b) { p.from = +a; p.to = +b; });
    take(/ (\d{1,2})(?:st|nd|rd|th) century(?= )/g, function (m, c) { p.from = (c - 1) * 100; p.to = c * 100 - 1; });
    take(/ (\d{2})00s(?= )/g, function (m, c) { p.from = +c * 100; p.to = +c * 100 + 99; });
    take(/ (\d{3})0s(?= )/g, function (m, d) { p.from = +d * 10; p.to = +d * 10 + 9; });
    take(/ (\d{2})s(?= )/g, function (m, d) { var y = 1900 + +d; p.from = y; p.to = y + 9; });
    take(/ (?:since|after) (\d{3,4})(?= )/g, function (m, y) { p.from = +y; });
    take(/ before (\d{3,4})(?= )/g, function (m, y) { p.to = +y; });
    take(/ (?:in )?(1[0-9]{3}|20[0-9]{2})(?= )/g, function (m, y) { p.from = +y; p.to = +y; });

    take(/ (deadliest|largest|biggest|worst|bloodiest|most deadly|most killed|highest death toll)(?= )/g, function () { p.sort = 'deadliest'; });
    take(/ (latest|newest|most recent|recent)(?= )/g, function () { p.sort = 'newest'; });
    take(/ (oldest|earliest|first)(?= )/g, function () { p.sort = 'oldest'; });
    take(/ how many (?:people )?(?:were )?(?:killed|died|dead|deaths|victims)?(?= )/g, function () { p.count = true; });
    take(/ (death toll|body count|killed|deaths|died|victims)(?= )/g, function () { p.count = true; });
    take(/ (now|ongoing|current|currently|today|in court|on trial|cases?)(?= )/g, function () { p.now = true; });
    take(/ (debunked|disproven|hoax|fake|false)(?= )/g, function () { p.theories = true; p.onlyDisproven = true; });
    take(/ (conspiracy theories|conspiracy theory|conspiracy|conspiracies|theories|theory|myth|myths|rumou?r)(?= )/g, function () { p.theories = true; });
    take(/ (disputed|contested|debated|controversial)(?= )/g, function () { p.disputed = true; });
    take(/ (good things?|did right|got right|positive|helped|good)(?= )/g, function () { p.good = true; });
    take(/ (apologi[sz]e|apologi[sz]ed)(?= )/g, function () { p.good = true; p.types.push('redress-apology'); });

    // Phrase matching for types, places, parties and U.S. states (longest first).
    var padded = ' ' + s.replace(/\s+/g, ' ').trim() + ' ';
    phraseKeys.forEach(function (k) {
      var needle = ' ' + k.key + ' ';
      if (padded.indexOf(needle) === -1) return;
      padded = padded.split(needle).join(' ');
      if (k.info.kind === 'type') { if (p.types.indexOf(k.info.value) === -1) p.types.push(k.info.value); }
      else if (k.info.kind === 'usstate') p.usstate = k.info.value;
      else if (p.entities.indexOf(k.info.value) === -1) p.entities.push(k.info.value);
    });
    if (p.types.indexOf('covert-intervention') !== -1 || /\bcia\b/.test(norm(q))) { /* CIA stays a search word too */ }
    p.terms = tokens(padded);
    return p;
  }

  /* ---------- Ranking ---------- */
  // Aliases from data/theia-aliases.json, longest first: "shoah" is searched as "holocaust".
  var userAliases = [];
  function expandAliases(s) {
    var out = ' ' + s + ' ';
    userAliases.slice().sort(function (a, b) { return b[0].length - a[0].length; }).forEach(function (a) {
      out = out.split(' ' + a[0] + ' ').join(' ' + a[1] + ' ');
    });
    return out.trim();
  }
  // Typo tolerance: an unknown word matches index words one edit away (two for long words).
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  var fuzzCache = {};
  function fuzzTerms(terms, p) {
    var out = [];
    terms.forEach(function (t) {
      if (df[t] || t.length < 4 || /^\d+$/.test(t)) { out.push(t); return; }
      if (!fuzzCache[t]) {
        var max = t.length >= 7 ? 2 : 1, hits = [];
        Object.keys(df).forEach(function (k) { var d = editDistance(t, k, max); if (d <= max) hits.push([d, -df[k], k]); });
        hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
        fuzzCache[t] = hits.slice(0, 3).map(function (h) { return h[2]; });
      }
      if (fuzzCache[t].length) { out = out.concat(fuzzCache[t]); if (p) p.fixed = (p.fixed || []).concat([fuzzCache[t][0]]); }
      else out.push(t);
    });
    return out;
  }
  // Wrap the reader's search words in <mark> inside an already-escaped snippet.
  function highlight(html, terms) {
    var ws = (terms || []).filter(function (t) { return t.length > 2; });
    if (!ws.length) return html;
    var re = new RegExp('\\b(' + ws.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')[a-z]*', 'gi');
    return html.replace(/(^|>)([^<]+)/g, function (m, a, txt) { return a + txt.replace(re, '<mark>$&</mark>'); });
  }
  function bm25(d, terms) {
    var score = 0, k1 = 1.2, b = 0.75, N = docs.length;
    terms.forEach(function (t) {
      var n = df[t]; if (!n) return;
      var idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      Object.keys(FIELDS).forEach(function (f) {
        var tf = d.tf[f][t]; if (!tf) return;
        score += FIELDS[f] * idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * d.len[f] / (avgLen[f] || 1)));
      });
    });
    return score;
  }
  function prefixTerms(terms) {
    // Let the last word match as a prefix while the reader is still typing.
    if (!terms.length) return terms;
    var last = terms[terms.length - 1]; if (last.length < 3 || df[last]) return terms;
    var ext = Object.keys(df).filter(function (t) { return t.indexOf(last) === 0; }).slice(0, 8);
    return terms.slice(0, -1).concat(ext.length ? ext : [last]);
  }
  function entityMatch(e, name) {
    if (name === 'Korea') return countries(e).some(function (c) { return /Korea/.test(c); }) || parties(e).some(function (c) { return /Korea/.test(c); });
    return parties(e).indexOf(name) !== -1 || countries(e).indexOf(name) !== -1;
  }
  function search(p, live) {
    var terms = fuzzTerms(live ? prefixTerms(p.terms) : p.terms, live ? null : p);
    var hasFilters = p.types.length || p.entities.length || p.usstate || p.from != null || p.to != null || p.now || p.good || p.theories || p.disputed;
    var out = [];
    docs.forEach(function (d) {
      var e = d.e;
      if (p.types.length && !typesOf(e).some(function (t) { return p.types.indexOf(t) !== -1; })) return;
      if (p.entities.length && !p.entities.every(function (n) { return entityMatch(e, n); })) return;
      if (p.usstate && (e.location.country !== 'United States' || norm(e.location.name).indexOf(norm(p.usstate)) === -1)) return;
      if (p.from != null && endYear(e) != null && endYear(e) < p.from) return;
      if (p.to != null && startYear(e) != null && startYear(e) > p.to) return;
      if (p.now && !isNow(e)) return;
      if (p.disputed && e.evidence_strength !== 'contested' && !((e.sections || {}).what_is_disputed || []).length) return;
      if (p.theories && !isTheory(e) && !e.theory) return;
      if (p.onlyDisproven && e.evidence_strength !== 'disproven') return;
      // Theories and good actions only join a browse-style answer when asked for; a direct text match still finds them.
      if (!terms.length) {
        if (isTheory(e) && !p.theories) return;
        if (isGood(e) && !p.good && !p.types.some(function (t) { return typesOf(e).indexOf(t) !== -1; })) return;
      }
      if (p.good && !isGood(e) && !p.types.length) return;
      var score = terms.length ? bm25(d, terms) : 1;
      if (terms.length && !score) return;
      // Phrase bonus: the whole question appears in the title.
      var qn = norm(p.raw);
      if (qn.length > 3 && d.titleNorm.indexOf(qn) !== -1) score += 25;
      if (terms.length && terms.every(function (t) { return d.tf.title[t]; })) score += 8;
      out.push({ e: e, score: score });
    });
    if (!hasFilters && !terms.length) return [];
    var sortFn;
    if (p.sort === 'deadliest' || (p.count && !terms.length)) sortFn = function (a, b) { return killedHigh(b.e) - killedHigh(a.e); };
    else if (p.sort === 'newest') sortFn = function (a, b) { return (startYear(b.e) || 0) - (startYear(a.e) || 0); };
    else if (p.sort === 'oldest' || (!terms.length && (p.from != null || p.to != null))) sortFn = function (a, b) { return (startYear(a.e) || 0) - (startYear(b.e) || 0); };
    else if (!terms.length) sortFn = function (a, b) { return killedHigh(b.e) - killedHigh(a.e); };
    else sortFn = function (a, b) { return b.score - a.score; };
    if (p.types.length && !terms.length) {
      var base = sortFn;
      sortFn = function (a, b) {
        var pa = p.types.indexOf(a.e.type.primary) !== -1 ? 0 : 1, pb = p.types.indexOf(b.e.type.primary) !== -1 ? 0 : 1;
        return pa - pb || base(a, b);
      };
    }
    out.sort(sortFn);
    if (terms.length && !p.sort) {
      // Drop weak tail matches: keep results scoring at least a quarter of the best.
      var top = out.length ? out[0].score : 0;
      out = out.filter(function (r) { return r.score >= top * 0.25; });
    }
    return out;
  }

  // If a word Theia read as a filter (like "Japanese" or "war") rules everything out, read it as a plain search word instead.
  function answer(q) {
    var p = parse(q), r = search(p, false);
    if (!r.length && (p.types.length || p.entities.length || p.usstate)) {
      var steps = [function (x) { x.entities = []; x.usstate = ''; }, function (x) { x.types = []; }];
      var loose = parse(q);
      for (var i = 0; i < steps.length && !r.length; i++) {
        steps[i](loose);
        loose.terms = tokens(q).filter(function (t) { return !/^\d+s?$/.test(t); });
        var r2 = search(loose, false);
        if (r2.length) { p = loose; r = r2; }
      }
    }
    return { p: p, r: r };
  }

  /* ---------- Writing the answer ---------- */
  function bestSentence(e, terms) {
    var s = e.sections || {};
    var pool = [];
    ['what_happened', 'what_the_records_show', 'who_was_affected'].forEach(function (k) { sentences(s[k]).forEach(function (t) { pool.push(t.trim()); }); });
    if (e.theory && e.theory.what_is_not_supported) sentences(e.theory.what_is_not_supported).forEach(function (t) { pool.push(t.trim()); });
    if (!pool.length) return '';
    if (!terms.length) return pool[0];
    var best = pool[0], bestScore = 0;
    pool.forEach(function (sent, i) {
      var ts = tokens(sent), sc = 0;
      terms.forEach(function (t) { if (ts.indexOf(t) !== -1) sc += 1; });
      sc -= i * 0.01;
      if (sc > bestScore) { bestScore = sc; best = sent; }
    });
    return best;
  }
  function sourcesHtml(e, max) {
    var src = (e.sources || []).filter(function (s) { return s.url; }).slice().sort(function (a, b) { return (a.tier || 9) - (b.tier || 9); }).slice(0, max);
    if (!src.length) return '';
    return '<ol class="theia-sources">' + src.map(function (s) {
      return '<li><span class="theia-tier t' + esc(s.tier) + '">' + esc(TIER[s.tier] || 'Source') + '</span> ' +
        '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title || s.publisher) + '</a>' + (s.publisher ? ' <small>' + esc(s.publisher) + '</small>' : '') + '</li>';
    }).join('') + '</ol>';
  }
  function chip(e) {
    var ev = e.evidence_strength;
    return '<span class="theia-chip ev-' + esc(ev) + '" title="How strong the evidence is">' + esc(EVIDENCE_LABELS[ev] || ev) + '</span>' +
      (isGood(e) ? '<span class="theia-chip good">The good</span>' : '') +
      (isNow(e) ? '<span class="theia-chip now">Now</span>' : '');
  }
  function meta(e) {
    var bits = [e.date && e.date.display, e.location && e.location.name].filter(Boolean);
    var k = killedText(e);
    if (k && !isGood(e)) bits.push(k + ' killed');
    return esc(bits.join(' · '));
  }
  function featureHtml(e, p) {
    var s = e.sections || {};
    var h = '<article class="theia-feature">';
    h += '<div class="theia-feature-head"><h3>' + esc(e.title) + '</h3>' + chip(e) + '</div>';
    h += '<p class="theia-meta">' + meta(e) + '</p>';
    if (e.content_warning) h += '<p class="theia-cw">Content warning: describes killing and abuse.</p>';
    if (isTheory(e)) h += '<p class="theia-theory">This is a theory checked against the record, not a documented event. ' + (e.evidence_strength === 'disproven' ? 'The record contradicts it.' : 'The record does not support it.') + '</p>';
    h += '<p class="theia-answer">' + highlight(esc(bestSentence(e, p.terms)), p.terms.concat(p.fixed || [])) + '</p>';
    var said = (s.what_those_responsible_said || []).filter(function (q) { return q.quote; })[0];
    if (said) h += '<blockquote><p>\u201c' + esc(said.quote) + '\u201d</p><footer>' + esc(said.speaker) + (said.date ? ', ' + esc(said.date) : '') + '</footer></blockquote>';
    var disp = (s.what_is_disputed || []).filter(function (d) { return d.question; });
    if (disp.length) h += '<p class="theia-disputed"><b>Still disputed:</b> ' + esc(disp[0].question) + (disp.length > 1 ? ' <small>(and ' + (disp.length - 1) + ' more)</small>' : '') + '</p>';
    h += sourcesHtml(e, 3);
    h += '<div class="theia-actions"><button type="button" class="primary" data-open="' + esc(e.id) + '">Read the full story</button>' +
      '<a href="events/' + encodeURIComponent(e.id) + '.html">Text page</a></div>';
    return h + '</article>';
  }
  function rowHtml(e) {
    return '<li><button type="button" data-open="' + esc(e.id) + '"><span class="theia-row-title">' + esc(e.title) + '</span>' + chip(e) +
      '<span class="theia-meta">' + meta(e) + '</span></button></li>';
  }
  function describe(p) {
    var parts = [];
    if (p.theories) parts.push(p.onlyDisproven ? 'disproven theories' : 'theories checked against the record');
    if (p.types.length) parts.push(p.types.map(function (t) { return PLURAL[t] || (TYPE_LABELS[t] || t).toLowerCase(); }).join(' or '));
    if (p.entities.length) parts.push('involving ' + p.entities.map(function (x) { return /^(United|Soviet|Democratic|Islamic|Ottoman|Philippines|Netherlands)/.test(x) ? 'the ' + x : x; }).join(' and '));
    if (p.usstate) parts.push('in ' + p.usstate);
    if (p.from != null && p.to != null) parts.push(p.from === p.to ? 'in ' + p.from : 'from ' + p.from + ' to ' + p.to);
    else if (p.from != null) parts.push('since ' + p.from);
    else if (p.to != null) parts.push('before ' + p.to);
    if (p.now) parts.push('that are ongoing or in court');
    if (p.disputed) parts.push('with open disputes');
    if (p.good) parts.push('from "The good"');
    if (p.terms.length) return 'for \u201c' + esc(p.raw) + '\u201d';
    return parts.length ? 'on ' + parts.join(', ') : '';
  }
  function answerHtml(p, results) {
    if (!results.length) {
      var issue = 'https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?title=' + encodeURIComponent('Suggest an entry: ' + p.raw);
      return '<p class="theia-lead">I found nothing on the map ' + (describe(p) || 'for that') + '.</p>' +
        '<p class="theia-note">I only answer from entries that meet the site\u2019s evidence standard, so a missing entry means it has not been researched yet, not that it did not happen.</p>' +
        '<div class="theia-actions"><a href="' + esc(issue) + '" target="_blank" rel="noopener">Suggest this as a new entry</a></div>' + examplesHtml('Try one of these');
    }
    var top = results[0].e, n = results.length;
    var single = p.terms.length && (n === 1 || results[0].score > results[1].score * 1.8);
    var h = '';
    if (p.count && single) {
      var k = killedText(top);
      h += '<p class="theia-lead">' + (k ? '<b>' + esc(k) + '</b> people were killed in ' + (/^the /i.test(top.title) ? '' : 'the ') + esc(top.title) + ', according to the sources on this entry.' : 'This entry gives no death toll for ' + esc(top.title) + '.') + '</p>';
      if (top.scale && top.scale.killed && top.scale.killed.note) h += '<p class="theia-note">' + esc(top.scale.killed.note) + '</p>';
    } else if (single) {
      h += '<p class="theia-lead">Here is what the record shows.</p>';
    } else {
      h += '<p class="theia-lead">I found <b>' + n + '</b> ' + (n === 1 ? 'entry' : 'entries') + ' ' + (describe(p) || '') + '.';
      if (!p.terms.length && (p.sort === 'deadliest' || p.count || (p.from == null && p.to == null && p.sort !== 'newest'))) {
        var dead = results.filter(function (r) { return killedHigh(r.e); })[0];
        if (dead) h += ' The deadliest recorded is <b>' + esc(dead.e.title) + '</b> (' + esc(killedText(dead.e)) + ' killed).';
      }
      var open = results.filter(function (r) { return ((r.e.sections || {}).what_is_disputed || []).length; }).length;
      if (open) h += ' ' + open + ' of them still have open disputes, shown on each story.';
      h += '</p>';
    }
    h += featureHtml(top, p);
    if (n > 1) {
      h += '<h4 class="theia-more">' + (single ? 'Related entries' : 'More entries') + '</h4><ul class="theia-list">' +
        results.slice(1, 12).map(function (r) { return rowHtml(r.e); }).join('') + '</ul>';
      if (n > 12) h += '<p class="theia-note">' + (n - 12) + ' more. Show them all on the globe to browse.</p>';
    }
    var hash = mapHash(p);
    if (hash) h += '<div class="theia-actions"><button type="button" data-hash="' + esc(hash) + '">Show ' + (p.terms.length ? 'this filter' : 'these') + ' on the globe</button></div>';
    h += '<p class="theia-note theia-foot">Theia answers only from this site\u2019s sourced entries and keeps each entry\u2019s evidence label. Every entry is still under review. <a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/blob/main/docs/evidence-standard.md" target="_blank" rel="noopener">How evidence is judged</a></p>';
    return h;
  }
  function mapHash(p) {
    var q = new URLSearchParams();
    if (p.types.length) q.set('type', p.types.join(','));
    if (p.from != null) q.set('from', p.from);
    if (p.to != null) q.set('to', p.to);
    if (p.usstate) q.set('state', p.usstate);
    var ent = p.entities[0];
    if (ent) {
      var isParty = events.some(function (e) { return parties(e).indexOf(ent) !== -1; });
      q.set(isParty ? 'party' : 'country', ent);
    }
    if (p.theories) q.set('section', 'covert');
    else if (p.good) q.set('section', 'good');
    else if (p.now) q.set('section', 'now');
    if (p.onlyDisproven) q.set('evidence', 'disproven');
    return q.toString();
  }
  function examplesHtml(label) {
    return '<p class="theia-note">' + esc(label) + '</p><div class="theia-examples">' +
      EXAMPLES.map(function (x) { return '<button type="button" data-ask="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>';
  }
  function introHtml() {
    return '<p class="theia-lead">Ask me about anything on the map.</p>' +
      '<p class="theia-note">I am Theia, named for the Titaness of sight and light. I answer only from this site\u2019s documented entries, I show each one\u2019s evidence label, and I link the records so you can check for yourself.</p>' +
      examplesHtml('For example');
  }

  /* ---------- Interface ---------- */
  var box, input, panel, live, timer;
  function openPanel() { panel.hidden = false; document.body.classList.add('theia-open'); box.classList.add('open'); input.setAttribute('aria-expanded', 'true'); }
  function closePanel() { panel.hidden = true; document.body.classList.remove('theia-open'); box.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); if (window.innerWidth <= 1100 && !input.value) box.classList.remove('expanded'); }
  function ask(q) {
    q = String(q || '').trim();
    input.value = q;
    openPanel();
    if (!q) { live.innerHTML = introHtml(); return; }
    live.innerHTML = '<p class="theia-note">Looking\u2026</p>';
    load().then(function () {
      var a = answer(q);
      live.innerHTML = (a.p.fixed && a.p.fixed.length && a.r.length ? '<p class="theia-note">Showing results for \u201c' + esc(a.p.fixed.join(' ')) + '\u201d</p>' : '') + answerHtml(a.p, a.r);
      live.scrollTop = 0;
    }).catch(function () { live.innerHTML = '<p class="theia-note">I could not load the entries. Please reload the page.</p>'; });
  }
  function suggest() {
    var q = input.value.trim();
    if (!q) { live.innerHTML = introHtml(); return; }
    load().then(function () {
      var p = parse(q), r = search(p, true).slice(0, 6);
      if (input.value.trim() !== q) return;
      live.innerHTML = '<p class="theia-note">Press Enter to ask Theia, or pick an entry.</p>' +
        (r.length ? '<ul class="theia-list">' + r.map(function (x) { return rowHtml(x.e); }).join('') + '</ul>' : '');
    });
  }
  function setup() {
    box = $('theia'); input = $('theia-q'); panel = $('theia-panel'); live = $('theia-answer');
    if (!box || !input) return;
    $('theia-form').addEventListener('submit', function (ev) { ev.preventDefault(); ask(input.value); });
    input.addEventListener('focus', function () { load(); if (panel.hidden) { openPanel(); if (!input.value.trim()) live.innerHTML = introHtml(); } });
    input.addEventListener('input', function () { clearTimeout(timer); openPanel(); timer = setTimeout(suggest, 120); });
    $('theia-toggle').addEventListener('click', function () { box.classList.add('expanded'); input.focus(); });
    $('theia-close').addEventListener('click', function () { closePanel(); input.blur(); });
    // Arrow keys move between results; Enter opens the focused one.
    var items = function () { return Array.prototype.slice.call(panel.querySelectorAll('button[data-open], button[data-ask]')); };
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { var l = items(); if (l.length) { ev.preventDefault(); openPanel(); l[0].focus(); } }
    });
    panel.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      var l = items(), i = l.indexOf(document.activeElement); if (i === -1) return;
      ev.preventDefault();
      if (ev.key === 'ArrowUp' && i === 0) { input.focus(); return; }
      l[Math.max(0, Math.min(l.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))].focus();
    });
    panel.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-open],[data-ask],[data-hash]'); if (!t) return;
      if (t.hasAttribute('data-ask')) { ask(t.getAttribute('data-ask')); return; }
      if (t.hasAttribute('data-hash')) { location.hash = t.getAttribute('data-hash'); closePanel(); return; }
      var id = t.getAttribute('data-open'), e = byId[id];
      var params = new URLSearchParams(location.hash.replace(/^#/, ''));
      var sec = e && isGood(e) ? 'good' : e && isTheory(e) ? 'covert' : '';
      params = new URLSearchParams();
      if (sec) params.set('section', sec);
      params.set('event', id);
      location.hash = params.toString();
      closePanel();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !panel.hidden) { ev.stopPropagation(); closePanel(); input.blur(); }
      var tag = (ev.target && ev.target.tagName) || '';
      if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !ev.target.isContentEditable) { ev.preventDefault(); box.classList.add('expanded'); input.focus(); }
    }, true);
    document.addEventListener('click', function (ev) { if (!panel.hidden && !box.contains(ev.target)) closePanel(); });
  }

  window.Theia = { parse: function (q) { return load().then(function () { return parse(q); }); }, ask: function (q) { ask(q); },
    search: function (q) { return load().then(function () { return answer(q).r.map(function (r) { return r.e.id; }); }); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
