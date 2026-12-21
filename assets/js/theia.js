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
  // Regions match app.js REGIONS (the "Region" filter). A continent word can cover two of them.
  var REGION_WORDS = {
    'north america': ['North America'], 'central america': ['Central America & Caribbean'], 'caribbean': ['Central America & Caribbean'],
    'latin america': ['Central America & Caribbean', 'South America'], 'south america': ['South America'], 'south american': ['South America'],
    'europe': ['Europe'], 'european': ['Europe'], 'eastern europe': ['Europe'], 'western europe': ['Europe'],
    'middle east': ['Middle East & North Africa'], 'north africa': ['Middle East & North Africa'],
    'africa': ['Sub-Saharan Africa'], 'african': ['Sub-Saharan Africa'],
    'sub saharan africa': ['Sub-Saharan Africa'], 'asia': ['Central & South Asia', 'East & Southeast Asia'], 'asian': ['Central & South Asia', 'East & Southeast Asia'],
    'south asia': ['Central & South Asia'], 'central asia': ['Central & South Asia'], 'east asia': ['East & Southeast Asia'], 'southeast asia': ['East & Southeast Asia'],
    'oceania': ['Oceania & Pacific'], 'pacific': ['Oceania & Pacific'], 'pacific islands': ['Oceania & Pacific']
  };
  // Phrases for the U.S. relationship lens (text is already normalised: "U.S.-backed" reads "us backed").
  var US_ROLE_WORDS = [
    [/ (?:perpetrated|carried out|committed|done|caused) by (?:the )?us(?: government| military)?(?= )/g, 'perpetrated'],
    [/ us (?:perpetrated|committed)(?= )/g, 'perpetrated'],
    // "Massacres by the U.S." means carried out by it, not merely located there.
    [/ by (?:the )?us(?: government| military| army)?(?= )/g, 'perpetrated'],
    [/ (?:us|cia) (?:backed|supported|sponsored|funded|armed|aided)(?= )/g, 'backed'],
    [/ (?:backed|supported|sponsored|funded|armed) by (?:the )?(?:us|cia)(?= )/g, 'backed'],
    [/ (?:the )?us (?:responded|response|relief|witnessed)(?= )/g, 'response'],
    [/ (?:no|little) us (?:role|involvement)(?= )/g, 'none']
  ];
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
  var entityIndex = {}, phraseKeys = [], usStates = [], surface = {};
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
  function isPerson(e) { return e.kind === 'person'; }
  // Same rule as app.js isCovert: covert program, human experiment or covert intervention, or any checked theory.
  var COVERT_TYPES = ['covert-program', 'human-experimentation', 'covert-intervention'];
  function isCovert(e) { return isTheory(e) || !!e.theory || !!e.corporate || typesOf(e).some(function (t) { return COVERT_TYPES.indexOf(t) !== -1; }); }
  // The section tab an entry belongs to when opened from Theia.
  function sectionOf(e) { return isGood(e) ? 'good' : isTheory(e) ? 'claims' : isCovert(e) ? 'covert' : isNow(e) ? 'now' : ''; }
  function uncite(s) { return String(s || '').replace(/\s*\[s\d+\]/g, ''); }
  var ABBR = /(?:\b(?:Col|Gen|Lt|Capt|Sgt|Maj|Adm|Gov|Sen|Rep|Pres|Mr|Mrs|Ms|Dr|St|Mt|Ft|No|Jr|Sr|Inc|Co|vs|approx|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec)|\b[A-Z]|\bU\.S|\bU\.N|\bD\.C)\.$/;
  function sentences(s) {
    // Inline citations like "[s3]" stay with the sentence they follow.
    var parts = String(s || '').split(/(?:(?<=[.!?])|(?<=[.!?]\s*(?:\[s\d+\]\s*)*\[s\d+\]))\s+(?=[A-Z0-9"\u201c(])/), out = [];
    parts.forEach(function (x) { if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ' ' + x; else out.push(x); });
    return out;
  }

  /* ---------- Data and index ---------- */
  // Personal stories (data/people.json) are searched as their own kind of entry and open with #person=<id>.
  function personDoc(p) {
    return { id: 'person:' + p.id, personId: p.id, kind: 'person', title: p.name, type: { primary: 'person', secondary: [] },
      date: { display: p.life || '' }, location: { name: (p.location && p.location.name) || '', country: '' },
      evidence_strength: p.evidence_strength || 'established', content_warning: p.content_warning, status: p.status, verified_on: p.verified_on,
      role: p.role || '', event: p.event, events: p.events || (p.event ? [p.event] : []),
      sections: { what_happened: p.summary || '', who_was_affected: (p.story || []).join(' ') }, sources: p.sources || [] };
  }
  // Presidents and political figures (data/leaders.json) are people too; they open their own page, people/<id>.html.
  function leaderDoc(l) {
    var recs = [];
    (l.good || []).concat(l.bad || [], l.disputed || []).forEach(function (x) { (x.records || []).forEach(function (r) { if (recs.indexOf(r) === -1) recs.push(r); }); });
    (l.records || []).forEach(function (r) { if (recs.indexOf(r) === -1) recs.push(r); });
    var line = function (x) { return x.text; };
    return { id: 'person:' + l.id, personId: l.id, leader: l.kind || 'figure', kind: 'person', title: l.name, type: { primary: 'person', secondary: [] },
      date: { display: l.kind === 'president' ? (l.term || '') : (l.life || '') }, location: { name: '', country: '' },
      evidence_strength: 'established', status: l.status, role: l.kind === 'president' ? 'President of the United States' + (l.party ? ' · ' + l.party : '') : (l.office || ''),
      events: recs, sections: { what_happened: l.summary || '', who_was_affected: 'Good: ' + (l.good || []).map(line).join(' ') + ' Bad: ' + (l.bad || []).map(line).join(' ') }, sources: l.sources || [] };
  }
  function load() {
    if (ready) return ready;
    var get = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    // The prebuilt index (scripts/build_theia_index.py) is one small file; the full data files are the fallback.
    ready = Promise.all([get('data/theia-index.json'),get('data/expansion.json')]).then(function (rs) { var ix=rs[0], extra=rs[1]||[];
      if (ix && ix.events) {
        Object.keys(ix.aliases || {}).forEach(function (k) { userAliases.push([norm(k), norm(ix.aliases[k])]); });
        usStates = ix.states || [];
        var ids=new Set(ix.events.map(function(e){return e.id;})); build(ix.events.concat(extra.filter(function(e){return !ids.has(e.id);}), (ix.people || []).map(personDoc), (ix.leaders || []).map(leaderDoc)));
        return;
      }
      return Promise.all([get('data/events.json'), get('data/good.json'), get('data/current-patches.json'), get('data/places.json'), get('data/theia-aliases.json'), get('data/people.json'), get('data/leaders.json')]).then(function (res) {
        if (res[4] && res[4].aliases) Object.keys(res[4].aliases).forEach(function (k) { userAliases.push([norm(k), norm(res[4].aliases[k])]); });
        var all = (res[0] || []).concat(extra), seen = {};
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
        all = all.filter(function (e) { return e && e.id && e.title && e.type; });
        build(all.concat(((res[5] && res[5].people) || []).filter(function (p) { return p.id && p.name; }).map(personDoc), ((res[6] && res[6].leaders) || []).map(leaderDoc)));
      });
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
      var tx = function (v) { return Array.isArray(v) ? v.map(function (x) { return typeof x === 'string' ? x : (x && x.text) || ''; }).join(' ') : (v || ''); };
      var theory = e.theory ? [e.theory.claim, tx(e.theory.what_is_supported), tx(e.theory.what_is_not_supported)].join(' ') : '';
      var raw = {
        title: e.title,
        place: [e.location && e.location.name, e.location && e.location.country].join(' '),
        who: (e.responsible || []).map(function (r) { return r.party + ' ' + (r.unit || ''); }).join(' ') + (e.role ? ' ' + e.role : ''),
        types: typesOf(e).map(function (t) { return (TYPE_LABELS[t] || t) + ' ' + t.replace(/-/g, ' '); }).join(' '),
        body: uncite([s.what_happened, s.who_was_affected, s.what_the_records_show, said, disp, theory, (e.sources||[]).map(function(src){return [src.title,src.publisher].join(' ');}).join(' '), (e.timeline || []).map(function (t) { return t.text || t.event || ''; }).join(' ')].join(' '))
      };
      var d = { e: e, tf: {}, len: {} };
      var seenTerm = {};
      Object.keys(FIELDS).forEach(function (f) {
        norm(raw[f]).split(' ').forEach(function (w) { var st = stem(w); if (w && (!surface[st] || w.length < surface[st].length)) surface[st] = w; });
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
    Object.keys(REGION_WORDS).forEach(function (w) { keys[w] = { kind: 'region', value: REGION_WORDS[w] }; });
    phraseKeys = Object.keys(keys).sort(function (a, b) { return b.split(' ').length - a.split(' ').length || b.length - a.length; })
      .map(function (k) { return { key: k, info: keys[k] }; });
  }

  /* ---------- Understanding the question ---------- */
  function parse(q) {
    var p = { raw: q, terms: [], types: [], entities: [], regions: [], usrole: '', usstate: '', from: null, to: null, sort: '', theories: false, onlyDisproven: false,
      good: false, verified: false, now: false, count: false, disputed: false, understood: [] };
    var s = ' ' + expandAliases(norm(q)) + ' ';
    var take = function (re, fn) { s = s.replace(re, function () { fn.apply(null, arguments); return ' '; }); };
    var thisYear = new Date().getFullYear();
    take(/ (?:verified only|verified records only|published only|published records only|only verified|only published)(?= )/g,function(){p.verified=true;});

    // Relative dates: "last 20 years", "past decade", "this century".
    take(/ (?:in )?(?:the )?(?:last|past) (\d{1,3}) years?(?= )/g, function (m, n) { p.from = thisYear - +n; });
    take(/ (?:in )?(?:the )?(?:last|past) (decade|century)(?= )/g, function (m, u) { p.from = thisYear - (u === 'decade' ? 10 : 100); });
    take(/ (?:in )?this (decade|century)(?= )/g, function (m, u) { p.from = u === 'decade' ? thisYear - thisYear % 10 : thisYear - thisYear % 100; });
    // The U.S. relationship lens (app.js #us=<bucket>).
    US_ROLE_WORDS.forEach(function (r) { take(r[0], function () { p.usrole = r[1]; }); });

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
      else if (k.info.kind === 'region') k.info.value.forEach(function (r) { if (p.regions.indexOf(r) === -1) p.regions.push(r); });
      else if (p.entities.indexOf(k.info.value) === -1) p.entities.push(k.info.value);
    });
    if (p.types.indexOf('covert-intervention') !== -1 || /\bcia\b/.test(norm(q))) { /* CIA stays a search word too */ }
    p.terms = tokens(padded);
    return p;
  }

  /* Regional filtering is available on every research page, even without the globe app. */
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
  function indexedRegion(e) {
    var c = countries(e)[0];
    if (c && regionOfCountry[c]) return regionOfCountry[c];
    var la = e.location.lat, ln = e.location.lng;
    if (ln < -30) return la < 12 ? 'South America' : 'North America';
    if (ln > 110 && la < -10) return 'Oceania & Pacific';
    if (la > 36 && ln < 45) return 'Europe';
    if (ln > 60) return la > 0 ? 'East & Southeast Asia' : 'Oceania & Pacific';
    return la < 12 && ln < 52 ? 'Sub-Saharan Africa' : 'Middle East & North Africa';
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
    // Levenshtein plus swapped neighbours ("massacer" is one edit from "massacre").
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var rowMin = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      prev2 = prev; prev = cur;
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
      if (fuzzCache[t].length) { out = out.concat(fuzzCache[t]); if (p) { p.fixed = (p.fixed || []).concat([fuzzCache[t][0]]); p.fixedPairs = (p.fixedPairs || []).concat([[t, fuzzCache[t][0]]]); } }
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
    var hasFilters = p.types.length || p.entities.length || p.regions.length || p.usrole || p.usstate || p.from != null || p.to != null || p.now || p.good || p.theories || p.disputed || p.verified;
    var regionOf = window.OurAtrocities && window.OurAtrocities.region || indexedRegion;
    var out = [];
    docs.forEach(function (d) {
      var e = d.e;
      if (p.scopedIds && !p.scopedIds.has(e.id)) return;
      // Personal stories match by name and text only; filters are about events.
      if (isPerson(e) && ((!terms.length)||p.types.length||p.entities.length||p.regions.length||p.usrole||p.usstate||p.from!=null||p.to!=null||p.now||p.good||p.theories||p.disputed)) return;
      if(p.verified && e.status!=='published')return;
      if (p.usrole && (!e.us_role || e.us_role.bucket !== p.usrole)) return;
      if (p.regions.length && regionOf && e.location && p.regions.indexOf(regionOf(e)) === -1) return;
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
        if (isTheory(e) && !p.theories && !p.scopedIds) return;
        if (isGood(e) && !p.good && !p.scopedIds && !p.types.some(function (t) { return typesOf(e).indexOf(t) !== -1; })) return;
      }
      if (p.good && !isGood(e) && !p.types.length) return;
      var score = terms.length ? bm25(d, terms) : 1;
      if (terms.length && !score) return;
      // Phrase bonus: the whole question appears in the title.
      var qn = norm(p.raw);
      if (qn.length > 3 && d.titleNorm.indexOf(qn) !== -1) score += 25;
      if (terms.length && terms.every(function (t) { return d.tf.title[t]; })) score += 8;
      // The whole question names the place ("Jekyll Island").
      if (qn.length > 5 && norm(e.location && e.location.name).indexOf(qn) !== -1) score += 12;
      // On a plain name search, the event itself leads and its apology or settlement follows as a connection.
      if (isGood(e) && !p.good && terms.length) score *= 0.85;
      out.push({ e: e, score: score });
    });
    if (!hasFilters && !terms.length) return [];
    var sortFn;
    if (p.sort === 'deadliest' || (p.count && !terms.length)) sortFn = function (a, b) { return (startYear(a.e)||0)-(startYear(b.e)||0)||a.e.title.localeCompare(b.e.title); };
    else if (p.sort === 'newest') sortFn = function (a, b) { return (startYear(b.e) || 0) - (startYear(a.e) || 0); };
    else if (p.sort === 'oldest' || (!terms.length && (p.from != null || p.to != null))) sortFn = function (a, b) { return (startYear(a.e) || 0) - (startYear(b.e) || 0); };
    else if (!terms.length) sortFn = function (a, b) { return (startYear(a.e)||0)-(startYear(b.e)||0)||a.e.title.localeCompare(b.e.title); };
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
  function answer(q, publishedOnly) {
    publishedOnly=!!publishedOnly||/\b(?:verified|published)(?: records)? only\b/i.test(q);
    // "My Lai vs Haditha", "compare Tulsa and Rosewood": answer each side, then show them together.
    var cm = String(q).match(/^\s*(?:compare\s+)?(.+?)\s+(?:vs\.?|versus|compared (?:to|with))\s+(.+?)\s*\??$/i) || String(q).match(/^\s*compare\s+(.+?)\s+(?:and|with|to)\s+(.+?)\s*\??$/i);
    if (cm) {
      var a = answer(cm[1],publishedOnly), b = answer(cm[2],publishedOnly);
      if (a.r.length && b.r.length && a.r[0].e !== b.r[0].e) return { p: a.p, r: a.r, compare: [a, b] };
    }
    var p = parse(q);if(publishedOnly)p.verified=true;var r = search(p, false);
    if (!r.length && (p.types.length || p.entities.length || p.regions.length || p.usstate)) {
      var steps = [function (x) { x.entities = []; x.regions = []; x.usstate = ''; }, function (x) { x.types = []; }];
      var loose = parse(q);if(publishedOnly)loose.verified=true;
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
  var SECTION_LABELS = [['what_happened', 'What happened'], ['what_the_records_show', 'What the records show'], ['who_was_affected', 'Who was affected']];
  // The 2 or 3 sentences that best match the question, labelled by the section they come from, in reading order.
  function topSentences(e, terms, n) {
    var s = e.sections || {}, pool = [];
    var labels = e.leader ? [['what_happened', 'Summary'], ['who_was_affected', 'The good and the bad']] : isPerson(e) ? [['what_happened', 'Their story'], ['who_was_affected', 'Their story']] : SECTION_LABELS;
    labels.forEach(function (l, li) { sentences(s[l[0]]).forEach(function (t, i) { pool.push({ label: l[1], text: t.trim(), order: li * 1000 + i }); }); });
    if (e.theory && typeof e.theory.what_is_not_supported === 'string') sentences(e.theory.what_is_not_supported).forEach(function (t, i) { pool.push({ label: 'What the record does not support', text: t.trim(), order: 5000 + i }); });
    pool = pool.filter(function (x) { return uncite(x.text).length > 20; });
    if (!pool.length) return [];
    pool.forEach(function (x) {
      var ts = tokens(uncite(x.text)), sc = 0;
      (terms || []).forEach(function (t) { if (ts.indexOf(t) !== -1) sc += 1; });
      x.score = sc - x.order * 0.0001;
    });
    // Open with the story's first sentence for context, then the sentences that best match the question.
    var picked = [pool[0]];
    if (terms && terms.length) pool.slice(1).sort(function (a, b) { return b.score - a.score; }).forEach(function (x) { if (picked.length < n && x.score > 0) picked.push(x); });
    if (picked.length < 2 && pool[1]) picked.push(pool[1]);
    return picked.sort(function (a, b) { return a.order - b.order; });
  }
  // Escaped text with "[s3]" turned into a numbered link to that source.
  function citedHtml(e, text, terms) {
    var srcs = {}; (e.sources || []).forEach(function (x) { srcs[x.id] = x; });
    var h = highlight(esc(text), terms);
    return h.replace(/\s*\[(s\d+)\]/g, function (m, id) {
      var x = srcs[id]; if (!x || !x.url) return '';
      return '<a class="theia-cite" href="' + esc(x.url) + '" target="_blank" rel="noopener" title="' + esc(x.title || x.publisher || '') + '">' + esc(id.slice(1)) + '</a>';
    });
  }
  function answerLines(e, p) {
    var terms = p.terms.concat(p.fixed || []), last = '';
    return topSentences(e, p.terms, 3).map(function (x) {
      var lab = x.label === last ? '' : '<span class="theia-label">' + esc(x.label) + '</span>';
      last = x.label;
      return '<p class="theia-answer">' + lab + citedHtml(e, x.text, terms) + '</p>';
    }).join('');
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
    if (e.leader) return '<span class="theia-chip person">'+(e.leader==='president'?'President':'Political figure')+'</span><span class="theia-chip">'+(e.status==='published'?'Published':'Under review')+'</span>';
    if (isPerson(e)) return '<span class="theia-chip person">Personal story</span><span class="theia-chip">'+(e.status==='published'?'Published':'Under review')+'</span>';
    var ev = e.evidence_strength;
    return '<span class="theia-chip ev-' + esc(ev) + '" title="How strong the evidence is">' + esc(EVIDENCE_LABELS[ev] || ev) + '</span>' +
      '<span class="theia-chip ' + (e.status==='published'?'good':'review') + '">' + (e.status==='published'?'Published':'Under review') + '</span>' +
      (isGood(e) ? '<span class="theia-chip good">The good</span>' : '') +
      (isNow(e) ? '<span class="theia-chip now">Now</span>' : '');
  }
  function meta(e) {
    if (isPerson(e)) return esc([e.role, e.date && e.date.display].filter(Boolean).join(' · '));
    var bits = [e.date && e.date.display, e.location && e.location.name].filter(Boolean);
    return esc(bits.join(' · '));
  }
  function openAttr(e) { return e.leader ? 'data-leader="' + esc(e.personId) + '"' : isPerson(e) ? 'data-person="' + esc(e.personId) + '"' : 'data-open="' + esc(e.id) + '"'; }
  // Entries the record ties to this one: its related list, what it responds to, the good that responds to it, and personal stories.
  function connections(e) {
    var out = [], seen = {}; seen[e.id] = 1;
    var add = function (x) { if (x && !seen[x.id]) { seen[x.id] = 1; out.push(x); } };
    if (isPerson(e)) { (e.events || []).slice(0, e.leader ? 8 : 99).forEach(function (id) { add(byId[id]); }); return out; }
    events.forEach(function (x) { if (isGood(x) && (x.responds_to || []).indexOf(e.id) !== -1) add(x); });
    (e.responds_to || []).forEach(function (id) { add(byId[id]); });
    events.forEach(function (x) { if (isPerson(x) && (x.events || []).indexOf(e.id) !== -1) add(x); });
    (e.related || []).forEach(function (id) { add(byId[id]); });
    return out;
  }
  function featureHtml(e, p) {
    var s = e.sections || {};
    var h = '<article class="theia-feature">';
    h += '<div class="theia-feature-head"><h3>' + esc(e.title) + '</h3>' + chip(e) + '</div>';
    h += '<p class="theia-meta">' + meta(e) + '</p>';
    if (e.content_warning) h += '<p class="theia-cw">Content warning: describes killing and abuse.</p>';
    if (isTheory(e)) h += '<p class="theia-theory">This is a theory checked against the record, not a documented event. ' + (e.evidence_strength === 'disproven' ? 'The available record contradicts the core claim.' : 'The available record does not establish the core claim.') + '</p>';
    h += e.content_warning ? '<p class="theia-note">Open the record to read the contextual account and its citations.</p>' : answerLines(e,p);
    var said = (s.what_those_responsible_said || []).filter(function (q) { return q.quote; })[0];
    if (said && !e.content_warning) h += '<blockquote><p>\u201c' + esc(said.quote) + '\u201d</p><footer>' + esc(said.speaker) + (said.date ? ', ' + esc(said.date) : '') + '</footer></blockquote>';
    var disp = (s.what_is_disputed || []).filter(function (d) { return d.question; });
    if (disp.length) h += '<p class="theia-disputed"><b>Still disputed:</b> ' + esc(disp[0].question) + (disp.length > 1 ? ' <small>(and ' + (disp.length - 1) + ' more)</small>' : '') + '</p>';
    h += sourcesHtml(e, 3);
    var con = connections(e).slice(0, 4);
    if (con.length) h += '<h4 class="theia-more">' + (e.leader ? 'On the map' : isPerson(e) ? 'The event' : 'Connected on the record') + '</h4><ul class="theia-list">' + con.map(rowHtml).join('') + '</ul>';
    h += '<div class="theia-actions"><button type="button" class="primary" ' + openAttr(e) + '>' + (e.leader ? 'See the good and the bad' : isPerson(e) ? 'Read their story' : 'Read the full story') + '</button>' +
      (e.leader ? '' : isPerson(e) ? '<a href="people/' + encodeURIComponent(e.personId) + '.html?view=text">Text page</a>' : '<a href="events/' + encodeURIComponent(e.id) + '.html?view=text">Text page</a>') + '</div>';
    return h + '</article>';
  }
  function rowHtml(e) {
    return '<li><button type="button" ' + openAttr(e) + '><span class="theia-row-title">' + esc(e.title) + '</span>' + chip(e) +
      '<span class="theia-meta">' + meta(e) + '</span></button></li>';
  }
  // Results grouped the way the site is: events, theories checked against the record, personal stories, the good.
  var GROUPS = [['Events', function (e) { return !isGood(e) && !isPerson(e) && !isTheory(e); }], ['Theories checked', isTheory], ['People', isPerson], ['The good', isGood]];
  function groupedHtml(list, max) {
    var shown = list.slice(0, max), h = '';
    GROUPS.forEach(function (g) {
      var rows = shown.filter(function (e) { return g[1](e); });
      if (rows.length) h += '<h4 class="theia-more">' + esc(g[0]) + ' <small>' + rows.length + '</small></h4><ul class="theia-list">' + rows.map(rowHtml).join('') + '</ul>';
    });
    return h;
  }
  function describe(p) {
    var parts = [];
    if (p.theories) parts.push(p.onlyDisproven ? 'disproven theories' : 'theories checked against the record');
    if (p.types.length) parts.push(p.types.map(function (t) { return PLURAL[t] || (TYPE_LABELS[t] || t).toLowerCase(); }).join(' or '));
    if (p.usrole) parts.push(US_ROLE_TEXT[p.usrole]);
    if (p.entities.length) parts.push('involving ' + p.entities.map(function (x) { return /^(United|Soviet|Democratic|Islamic|Ottoman|Philippines|Netherlands)/.test(x) ? 'the ' + x : x; }).join(' and '));
    if (p.regions.length) parts.push('in ' + p.regions.join(' or '));
    if (p.usstate) parts.push('in ' + p.usstate);
    if (p.from != null && p.to != null) parts.push(p.from === p.to ? 'in ' + p.from : 'from ' + p.from + ' to ' + p.to);
    else if (p.from != null) parts.push('since ' + p.from);
    else if (p.to != null) parts.push('before ' + p.to);
    if (p.now) parts.push('that are ongoing or in court');
    if (p.disputed) parts.push('with open disputes');
    if(p.verified)parts.push('published records only');
    if (p.good) parts.push('from "The good"');
    if (p.terms.length) return 'for \u201c' + esc(p.raw) + '\u201d';
    return parts.length ? 'on ' + parts.join(', ') : '';
  }
  var US_ROLE_TEXT = { perpetrated: 'perpetrated by the U.S.', backed: 'U.S.-backed or complicit', response: 'with a U.S. witness, relief or response role', none: 'with little or no U.S. role' };
  function footHtml() {
    var list = events.filter(function (e) { return !isPerson(e); });
    var done = list.filter(function (e) { return e.status==='published'; }).length;
    return '<p class="theia-note theia-foot">Theia answers only from this site\u2019s sourced entries and keeps each entry\u2019s evidence label. ' +
      fmt(done) + ' of ' + fmt(list.length) + ' records are marked published; the remaining records are still under editorial review. ' +
      '<a href="methodology.html" target="_blank" rel="noopener">How evidence is judged</a></p>';
  }
  function answerHtml(p, results) {
    if (!results.length) {
      var issue = 'https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?title=' + encodeURIComponent('Suggest an entry: ' + p.raw);
      return '<p class="theia-lead">I found nothing on the map ' + (describe(p) || 'for that') + '.</p>' +
        '<p class="theia-note">I search only the records in this archive, including labeled drafts. No match here does not establish that an event did not happen.</p>' +
        '<div class="theia-actions"><a href="' + esc(issue) + '" target="_blank" rel="noopener">Suggest this as a new entry</a></div>' + examplesHtml('Try one of these');
    }
    var top = results[0].e, n = results.length;
    var single = p.terms.length && (n === 1 || results[0].score > results[1].score * 1.8);
    var h = '';
    // Two close matches: let the reader pick instead of guessing.
    if (p.terms.length && n > 1 && n <= 6 && !p.sort && results[1].score >= results[0].score * 0.8 && connections(top).indexOf(results[1].e) === -1) {
      h += '<p class="theia-didyou">Did you mean ' + results.slice(0, 2).map(function (r) { return '<button type="button" class="link" ' + openAttr(r.e) + '>' + esc(r.e.title) + '</button>'; }).join(' or ') + '?</p>';
    }
    if(single) {
      h += '<p class="theia-lead">Here is the matching record.</p>';
    } else {
      h += '<p class="theia-lead">I found <b>' + n + '</b> ' + (n===1?'record':'records') + ' ' + (describe(p)||'') + '.';
      var open = results.filter(function (r) { return ((r.e.sections || {}).what_is_disputed || []).length; }).length;
      if (open) h += ' ' + open + ' of them still have open disputes, shown on each story.';
      h += '</p>';
    }
    h += featureHtml(top, p);
    if (n > 1) {
      var shownIds = {}; connections(top).slice(0, 4).forEach(function (x) { shownIds[x.id] = 1; });
      var rest = results.slice(1).map(function (r) { return r.e; }).filter(function (e) { return !shownIds[e.id]; });
      h += groupedHtml(rest, 12);
      if (rest.length > 12) h += '<p class="theia-note">' + (rest.length - 12) + ' more. Show them all on the globe to browse.</p>';
    }
    h += '<div class="theia-actions"><button type="button" data-close>See ' + (n === 1 ? 'it' : 'all ' + n) + ' on the globe</button></div>';
    return h + footHtml();
  }
  // "My Lai vs Haditha": the two entries side by side.
  function compareHtml(a, b) {
    var col = function (x) {
      var e = x.r[0].e, ur = e.us_role && US_ROLE_TEXT[e.us_role.bucket];
      var who = parties(e).slice(0, 3).join(', ');
      return '<article class="theia-feature theia-col"><div class="theia-feature-head"><h3>' + esc(e.title) + '</h3>' + chip(e) + '</div>' +
        '<dl class="theia-facts">' +
        (e.date && e.date.display ? '<dt>When</dt><dd>' + esc(e.date.display) + '</dd>' : '') +
        (e.location && e.location.name ? '<dt>Where</dt><dd>' + esc(e.location.name) + '</dd>' : '') +
        
        (who ? '<dt>Responsible</dt><dd>' + esc(who) + '</dd>' : '') +
        (ur ? '<dt>U.S. role</dt><dd>' + esc(ur.charAt(0).toUpperCase() + ur.slice(1)) + '</dd>' : '') +
        '<dt>Sources</dt><dd>' + (e.sources || []).length + ', ' + (e.sources || []).filter(function (s) { return s.tier === 1; }).length + ' primary</dd></dl>' +
        (e.content_warning ? '<p class="theia-note">Open the record to read its content note and account.</p>' : answerLines(e, { terms: x.p.terms, fixed: x.p.fixed }).replace(/^([\s\S]*?<\/p>)[\s\S]*$/, '$1')) +
        '<div class="theia-actions"><button type="button" class="primary" ' + openAttr(e) + '>Read the full story</button></div></article>';
    };
    return '<p class="theia-lead">Side by side: <b>' + esc(a.r[0].e.title) + '</b> and <b>' + esc(b.r[0].e.title) + '</b>.</p>' +
      '<div class="theia-compare">' + col(a) + col(b) + '</div><div class="theia-actions"><button type="button" data-close>See both on the globe</button></div>' + footHtml();
  }
  // Event ids to show on the globe for an answer: results, the events behind personal stories, both sides of a comparison.
  function mapIdsFor(a) {
    var out = [], seen = {};
    var add = function (e) { if (!e) return; if (isPerson(e)) { (e.events || []).forEach(function (id) { add(byId[id]); }); return; } if (!seen[e.id]) { seen[e.id] = 1; out.push(e.id); } };
    if (a.compare) a.compare.forEach(function (x) { add(x.r[0].e); });
    else a.r.forEach(function (r) { add(r.e); });
    return out;
  }
  // The globe follows every answer: #ask=<question> plus the filters Theia read, shown in the Filters panel.
  function globeHash(q, a) {
    var h = new URLSearchParams(), p = a.compare ? { types: [], regions: [] } : a.p;
    h.set('ask', q);
    if (p.types && p.types.length) h.set('type', p.types.join(','));
    h.set('from', p.from != null ? p.from : 'all');
    if (p.to != null) h.set('to', p.to);
    if (p.usrole) h.set('us', p.usrole);
    if (p.regions && p.regions.length === 1) h.set('region', p.regions[0]);
    return h.toString();
  }
  function examplesHtml(label) {
    return '<p class="theia-note">' + esc(label) + '</p><div class="theia-examples">' +
      EXAMPLES.map(function (x) { return '<button type="button" data-ask="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>';
  }
  // Recent searches stay in this browser only (localStorage), never sent anywhere.
  var RECENT_KEY = 'theia-recent';
  function recent() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(function (x) { return typeof x === 'string'; }); } catch (e) { return []; } }
  function remember(q) {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([q].concat(recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); })).slice(0, 6))); } catch (e) { /* private mode */ }
  }
  function introHtml() {
    var r = recent();
    return '<p class="theia-lead">Search the historical record.</p>' +
      '<p class="theia-note">Theia searches only this archive, not the entire internet. It searches every record, drafts included. Each result shows its evidence label and editorial status, with a link to the full record.</p>' +
      (r.length ? '<p class="theia-note">Your recent searches <button type="button" class="link theia-clear" data-clear-recent>Clear</button></p><div class="theia-examples theia-recent">' +
        r.map(function (x) { return '<button type="button" data-ask="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' : '') +
      examplesHtml('For example') + '<div class="theia-actions"><a href="library.html">Open research library</a></div>';
  }

  /* ---------- Interface ---------- */
  var box, input, panel, live, timer, scrim, asked = '';
  function openPanel() {
    panel.hidden = false; if (scrim) scrim.hidden = false;
    document.body.classList.add('theia-open'); box.classList.add('open'); input.setAttribute('aria-expanded', 'true');
  }
  function closePanel() {
    panel.hidden = true; if (scrim) scrim.hidden = true;
    document.body.classList.remove('theia-open'); box.classList.remove('open'); input.setAttribute('aria-expanded', 'false');
    if (window.innerWidth <= 1100 && !input.value) box.classList.remove('expanded');
  }
  // The reader's own words with each corrected typo swapped in, for the "Showing results for" notice.
  function correctedQuery(p) {
    var fixes = {}; (p.fixedPairs || []).forEach(function (f) { fixes[f[0]] = f[1]; });
    return String(p.raw).split(/(\s+)/).map(function (w) { var k = stem(norm(w)); return fixes[k] ? surface[fixes[k]] || fixes[k] : w; }).join('');
  }
  function ask(q) {
    q = String(q || '').trim();
    input.value = q;
    openPanel();
    clearTimeout(timer); asked = q;
    if (!q) { live.innerHTML = introHtml(); return; }
    remember(q);
    var effective=q;
    live.innerHTML = '<p class="theia-note">Looking\u2026</p>';
    load().then(function () {
      var a = answer(effective);
      if(input.value.trim()!==q||asked!==q)return;
      if (a.r.length) {
        // Filter the globe to this answer without leaving a history step per keystroke-free question.
        var gh = globeHash(effective, a);
        if (location.hash.replace(/^#/, '') !== gh) location.hash = gh;
      }
      if (a.compare) { live.innerHTML = compareHtml(a.compare[0], a.compare[1]); live.scrollTop = 0; return; }
      var note = a.p.fixedPairs && a.p.fixedPairs.length && a.r.length ?
        '<p class="theia-fixed">Showing results for <b>' + esc(correctedQuery(a.p)) + '</b>. No match for \u201c' + esc(q) + '\u201d as typed.</p>' : '';
      live.innerHTML = note + answerHtml(a.p, a.r);
      live.scrollTop = 0;
    }).catch(function () { live.innerHTML = '<p class="theia-note">I could not load the entries. Please reload the page.</p>'; });
  }
  function suggest() {
    var q = input.value.trim();
    if (!q) { asked = ''; live.innerHTML = introHtml(); return; }
    if (q === asked) return;
    load().then(function () {
      var p = parse(q);var r = search(p, true).slice(0, 8).map(function (x) { return x.e; });
      // Skip if the reader kept typing or already pressed Enter on this question.
      if (input.value.trim() !== q || q === asked) return;
      var queryLink='library.html?q='+encodeURIComponent(q);
      var correction=p.fixedPairs&&p.fixedPairs.length&&r.length?'<p class="theia-fixed">Suggested spelling: <button type="button" class="link" data-ask="'+esc(correctedQuery(p))+'">'+esc(correctedQuery(p))+'</button></p>':'';
      live.innerHTML = correction+(r.length?'<p class="theia-note">Matching records · choose a result or press Enter to search.</p>'+groupedHtml(r,8):'<p class="theia-note">No matching titles yet. Try a broader subject, place, era or source publisher, or press Enter for the full archive search.</p>')+'<div class="theia-actions"><button type="button" data-ask="'+esc(q)+'">Search archive</button><a href="'+esc(queryLink)+'">Open in research library ↗</a></div>';
    });
  }
  function openEntry(t) {
    // Keep the current Theia search on the globe while a story is open.
    var params = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (!params.get('ask')) params = new URLSearchParams();
    params.delete('event'); params.delete('person'); params.delete('section');
    if (t.hasAttribute('data-leader')) { location.href = new URL('people/' + encodeURIComponent(t.getAttribute('data-leader')) + '.html', document.baseURI).href; return; }
    if (t.hasAttribute('data-person')) {
      params.set('person', t.getAttribute('data-person'));
      location.hash = params.toString();
      closePanel(); return;
    }
    var id = t.getAttribute('data-open'), e = byId[id];
    var sec = e ? sectionOf(e) : '';
    if (sec) params.set('section', sec);
    params.set('event', id);
    location.hash = params.toString();
    closePanel();
  }
  function setup() {
    box = $('theia'); input = $('theia-q'); panel = $('theia-panel'); live = $('theia-answer');
    if (!box || !input) return;
    var scope=document.createElement('div');scope.className='theia-research-scope';scope.innerHTML='<a href="library.html">Research library ↗</a>';live.before(scope);
    input.placeholder='Search the historical record…';
    // A soft scrim behind the open panel, like a command palette. Clicking it closes Theia.
    scrim = document.createElement('div'); scrim.className = 'theia-scrim'; scrim.hidden = true; scrim.setAttribute('aria-hidden', 'true');
    document.body.appendChild(scrim);
    $('theia-form').addEventListener('submit', function (ev) { ev.preventDefault(); ask(input.value); });
    input.addEventListener('focus', function () { load(); if (panel.hidden) { openPanel(); if (!input.value.trim()) live.innerHTML = introHtml(); } });
    input.addEventListener('input', function () {
      clearTimeout(timer); asked = ''; openPanel();
      // Deleting the question resets the globe's filters.
      if (!input.value.trim() && window.OurAtrocities && window.OurAtrocities.clearFilters) window.OurAtrocities.clearFilters();
      timer = setTimeout(suggest, 120);
    });
    $('theia-toggle').addEventListener('click', function () { box.classList.add('expanded'); input.focus(); });
    $('theia-close').addEventListener('click', function () { closePanel(); input.blur(); });
    // Arrow keys move between results; Enter opens the focused one.
    var items = function () { return Array.prototype.slice.call(panel.querySelectorAll('button[data-open], button[data-person], button[data-leader], button[data-ask]')); };
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { var l = items(); if (l.length) { ev.preventDefault(); openPanel(); l[0].focus(); } }
    });
    panel.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      var l = items(), i = l.indexOf(document.activeElement); if (i === -1) return;
      ev.preventDefault();
      if (ev.key === 'ArrowUp' && i === 0) { input.focus(); return; }
      var next = l[Math.max(0, Math.min(l.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))];
      next.focus(); next.scrollIntoView({ block: 'nearest' });
    });
    panel.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-open],[data-person],[data-leader],[data-ask],[data-hash],[data-close],[data-clear-recent]'); if (!t) return;
      if (t.hasAttribute('data-close')) { closePanel(); input.blur(); return; }
      if (t.hasAttribute('data-clear-recent')) { try { localStorage.removeItem(RECENT_KEY); } catch (e) { /* ignore */ } live.innerHTML = introHtml(); input.focus(); return; }
      if (t.hasAttribute('data-ask')) { ask(t.getAttribute('data-ask')); return; }
      if (t.hasAttribute('data-hash')) { location.hash = t.getAttribute('data-hash'); closePanel(); return; }
      openEntry(t);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !panel.hidden) { ev.stopPropagation(); closePanel(); input.blur(); }
      var tag = (ev.target && ev.target.tagName) || '';
      if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !ev.target.isContentEditable) { ev.preventDefault(); box.classList.add('expanded'); input.focus(); }
    }, true);
    // A click on a suggested question re-renders the panel, so the clicked button is gone from the page by the time
    // this runs; only a click on something still on the page and outside Theia closes it.
    document.addEventListener('click', function (ev) { if (!panel.hidden && ev.target.isConnected && !box.contains(ev.target)) closePanel(); });
  }

  window.Theia = { parse: function (q) { return load().then(function () { return parse(q); }); }, ask: function (q) { ask(q); },
    search: function (q) { return load().then(function () { return answer(q).r.map(function (r) { return r.e.id; }); }); },
    // Run the same parser and index ranking inside the visible result set, not a separate keyword engine.
    searchScoped: function(q, ids) { return load().then(function(){
      if (!String(q).trim()) return ids.slice();
      var p=parse(q);p.scopedIds=new Set(ids);
      if (/\b(?:verified|published)(?: records)? only\b/i.test(q))p.verified=true;
      return search(p,false).map(function(r){return r.e.id;});
    }); },
    matchText: function(q, text) { var words=tokens(q),hay=tokens(text);return !words.length||words.every(function(w){return hay.some(function(t){return t.indexOf(w)===0;});}); },
    mapIds: function (q) { return load().then(function () { return mapIdsFor(answer(q)); }); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
