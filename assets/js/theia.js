/* Theia: the site's search assistant.
 * Answers questions only from the entries on this site, cites their sources, and keeps their evidence labels.
 * No AI model, no server, no tracking: everything runs in the reader's browser.
 * Talks to the map only through the URL hash (see app.js readHash), so it does not depend on app.js internals. */
(function () {
  'use strict';

  var TYPE_LABELS = {
    'genocide': 'Genocide', 'massacre': 'Massacre', 'war': 'War or military campaign', 'war-crime': 'War crime', 'torture-detention': 'Torture and detention abuse',
    'forced-removal': 'Forced removal and internment', 'enslavement-forced-labor': 'Enslavement and forced labor',
    'repression': 'Repression', 'covert-intervention': 'Covert intervention', 'protest-resistance': 'Protest and resistance',
    'concealment': 'Cover-up or deception', 'industrial-disaster': 'Industrial or health disaster', 'criminal-case': 'Criminal case', 'claim': 'Claim or allegation under examination',
    'covert-program': 'Covert program', 'human-experimentation': 'Human experimentation', 'conquest-occupation': 'Conquest and occupation',
    'rights-law': 'Rights and laws', 'welfare-opportunity': 'Welfare and opportunity', 'humanitarian-aid': 'Humanitarian aid',
    'environment-health': 'Environment and health', 'redress-apology': 'Redress and apology', 'justice-accountability': 'Justice and accountability'
  };
  /* Words and phrases Theia understands as filters. Longest phrases are matched first. */
  var TYPE_WORDS = {
    'genocide': ['genocide', 'genocides', 'genocidal', 'extermination', 'ethnic cleansing', 'mass extermination'],
    'massacre': ['massacre', 'massacres', 'massacred', 'slaughter', 'killings', 'mass killing', 'mass killings', 'mass shooting'],
    'war': ['war', 'wars', 'armed conflict', 'armed conflicts'],
    'war-crime': ['war crime', 'war crimes'],
    'concealment': ['cover up', 'cover ups', 'coverup', 'coverups'],
    'industrial-disaster': ['industrial disaster', 'industrial disasters', 'chemical disaster'],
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

  var $ = function (id) { return document.getElementById(id); };
  var events = [], byId = {}, docs = [], df = {}, avgLen = {}, ready = null;
  var profiles = []; // Belief & Power profiles and their dark chapters, searched by profileHits
  var sanctuary = []; // public texts of the Sanctuary, searched by sanctuaryHits. Never what a visitor made there.
  var earlier = {}; // states of the past under the country of today, as the Country Histories count them
  var groups = []; // a people and the names of its nations: a record may say "Cheyenne" and never "Native American"
  var murders = []; // serial murder cases, searched by caseHits
  var entityIndex = {}, phraseKeys = [], usStates = [], surface = {};
  var FIELDS = { title: 5, place: 3, who: 3, types: 2, body: 1 };

  /* ---------- Text helpers ---------- */
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/u\.s\.a?\.?/g, 'us ').replace(/['\u2019]s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function stem(w) {
    if (w === 'starvation' || w === 'starve') return 'starv'; // as "starved" and "starving" already do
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
  function parties(e) { return (e.responsible || []).map(function (r) { return r.party; }).filter(function (p) { return p && !/^no state party$/i.test(p); }); }
  function countries(e) { return String((e.location && e.location.country) || '').split(';').map(function (s) { return s.trim(); }).filter(Boolean); }
  function typesOf(e) { return [e.type.primary].concat(e.type.secondary || []); }
  function isTheory(e) { return e.evidence_strength === 'unproven' || e.evidence_strength === 'disproven'; }
  function isGood(e) { return e.kind === 'positive' || e.kind === 'good'; }
  function isNow(e) { return !!(e.current && e.current.status); }
  function isPerson(e) { return e.kind === 'person'; }
  function uncite(s) { return String(s || '').replace(/\s*\[s\d+\]/g, ''); }
  /* ---------- Data and index ---------- */
  // Personal stories (data/people.json) are searched as their own kind of entry and open with #person=<id>.
  function personDoc(p) {
    return { id: 'person:' + p.id, personId: p.id, kind: 'person', title: p.name, type: { primary: 'person', secondary: [] },
      date: { display: p.life || '' }, location: { name: (p.location && p.location.name) || '', country: '' },
      evidence_strength: p.evidence_strength || 'established', content_warning: p.content_warning, status: p.status, verified_on: p.verified_on,
      role: p.role || '', event: p.event, events: p.events || (p.event ? [p.event] : []),
      sections: { what_happened: p.summary || '', who_was_affected: (p.story || []).join(' ').replace(/\s*\[s\d+\]/g, '') }, sources: p.sources || [] };
  }
  // Presidents and political figures (data/leaders.json) are people too; they open their own page, people/<id>.html.
  function leaderDoc(l) {
    var recs = [];
    (l.good || []).concat(l.bad || [], l.faults || [], l.disputed || []).forEach(function (x) { (x.records || []).forEach(function (r) { if (recs.indexOf(r) === -1) recs.push(r); }); });
    (l.records || []).forEach(function (r) { if (recs.indexOf(r) === -1) recs.push(r); });
    var line = function (x) { return x.text; };
    return { id: 'person:' + l.id, personId: l.id, leader: l.kind || 'figure', kind: 'person', title: l.name, type: { primary: 'person', secondary: [] },
      date: { display: l.kind === 'president' ? (l.term || '') : (l.life || '') }, location: { name: '', country: '' },
      evidence_strength: 'established', status: l.status, role: l.kind === 'president' ? 'President of the United States' + (l.party ? ' · ' + l.party : '') : (l.office || ''),
      events: recs, sections: { what_happened: l.summary || '', who_was_affected: 'Good: ' + (l.good || []).map(line).join(' ') + ' Bad: ' + (l.bad || []).map(line).join(' ') + ((l.faults || []).length ? ' Criticism and faults: ' + l.faults.map(line).join(' ') : '') }, sources: l.sources || [] };
  }
  function load() {
    if (ready) return ready;
    var get = function (u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    // The prebuilt index (scripts/build_theia_index.py) is one small file; the full data files are the fallback.
    ready = Promise.all([get('data/theia-index.json'),get('data/expansion.json')]).then(function (rs) { var ix=rs[0], extra=rs[1]||[];
      if (ix && ix.events) {
        Object.keys(ix.aliases || {}).forEach(function (k) { userAliases.push([norm(k), norm(ix.aliases[k])]); });
        earlier = ix.earlier || {}; groups = Object.keys(ix.groups || {}).map(function (k) { return [norm(k), ix.groups[k].map(norm).map(stem)]; });
        usStates = ix.states || []; murders = ix.cases || []; profiles = ix.profiles || []; sanctuary = ix.sanctuary || [];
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
      good: false, nations: [], verified: false, now: false, count: false, disputed: false, understood: [] };
    groups.forEach(function (g) { if ((' ' + norm(q) + ' ').indexOf(' ' + g[0] + ' ') !== -1) p.nations = g[1]; });
    var spent = {}; // words that set a date, an order or a kind of record, so they are not part of the subject
    var s = ' ' + expandAliases(norm(q)) + ' ';
    var take = function (re, fn) { s = s.replace(re, function (m) { tokens(m).forEach(function (t) { spent[t] = 1; }); fn.apply(null, arguments); return ' '; }); };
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

    // What was typed, kept for comparing with titles: "gaza" also means the place Palestine below, but a title that says Gaza comes first.
    p.phrase = norm(String(q).replace(/\b(?:verified|published)(?: records)? only\b|\bonly (?:verified|published)\b/gi, ' '));
    p.typed = tokens(p.phrase);
    p.subject = p.typed.filter(function (t) { return !spent[t]; });
    p.core = p.phrase.split(' ').filter(function (w) { return w && !STOPSET[w] && !spent[stem(w)]; }).join(' ');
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
    'Europe': ['Austria', 'Belgium', 'Bosnia and Herzegovina', 'Czechia', 'East Germany', 'France', 'Germany', 'Kosovo', 'Netherlands', 'Poland', 'Russia', 'Soviet Union', 'Ukraine', 'United Kingdom', 'Serbia', 'Spain', 'Italy', 'Ireland', 'Switzerland'],
    'Middle East & North Africa': ['Iran', 'Iraq', 'Israel', 'Kuwait', 'Lebanon', 'Libya', 'Palestine', 'Saudi Arabia', 'Syria', 'Turkey', 'Yemen', 'Egypt', 'Algeria', 'Jordan'],
    'Sub-Saharan Africa': ['Benin', 'Democratic Republic of the Congo', 'Ethiopia', 'Mali', 'Namibia', 'Nigeria', 'Rwanda', 'Somalia', 'Sudan', 'Tanzania', 'Uganda', 'South Africa', 'Burundi', 'Kenya', 'Angola', 'Eritrea', 'Ghana'],
    'Central & South Asia': ['Afghanistan', 'Bangladesh', 'India', 'Kazakhstan', 'Pakistan', 'Sri Lanka', 'Turkmenistan', 'Uzbekistan'],
    'East & Southeast Asia': ['Cambodia', 'China', 'Indonesia', 'Japan', 'Laos', 'Myanmar', 'North Korea', 'Philippines', 'South Korea', 'Thailand', 'Timor-Leste', 'Vietnam', 'Taiwan'],
    'Oceania & Pacific': ['Marshall Islands', 'Australia', 'New Zealand', 'Guam', 'Samoa', 'Papua New Guinea']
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
  // The last word is the start of a word in the archive ("tuske"), so it is unfinished rather than misspelled.
  function isPartial(terms) {
    var last = terms[terms.length - 1];
    return !!last && last.length > 2 && !df[last] && Object.keys(df).some(function (t) { return t.indexOf(last) === 0; });
  }
  function entityMatch(e, name) {
    if (name === 'Korea') return countries(e).some(function (c) { return /Korea/.test(c); }) || parties(e).some(function (c) { return /Korea/.test(c); });
    // A country also answers for its earlier states: "Germany" finds what Nazi Germany did, and "Russia" what the Soviet Union did.
    return countries(e).indexOf(name) !== -1 || parties(e).some(function (c) { return c === name || earlier[c] === name || (' ' + norm(c) + ' ').indexOf(' ' + norm(name) + ' ') !== -1; });
  }
  // How well a title answers what was typed: 4 is the title itself, 3 starts with it, 2 has the phrase, 1 has every word, 0 does not.
  function titleMatch(d, words, phrase) {
    if (!words.length || !words.every(function (t) { return d.tf.title[t]; })) return 0;
    var title = ' ' + d.titleNorm + ' ', at = title.indexOf(' ' + phrase + ' ');
    return title === ' ' + phrase + ' ' ? 4 : at === 0 ? 3 : at > 0 ? 2 : 1;
  }
  function search(p, live) {
    var terms = fuzzTerms(live ? prefixTerms(p.terms) : p.terms, live ? null : p);
    var hasFilters = p.types.length || p.entities.length || p.regions.length || p.usrole || p.usstate || p.from != null || p.to != null || p.now || p.good || p.theories || p.disputed || p.verified;
    var regionOf = window.OurAtrocities && window.OurAtrocities.region || indexedRegion;
    var out = [];
    // With nothing left to look up but filters, results are still ordered by how much they are about what was typed.
    var about = p.subject.concat(tokens(p.entities.join(' ')).filter(function (t) { return p.subject.indexOf(t) === -1; }));
    // The reader's own words, without the extra ones an alias adds or those already read as a country or a kind of event.
    var own = p.subject.filter(function (w) { return p.terms.indexOf(w) !== -1; });
    function passes(e) {
      // Personal stories match by name and text only; filters are about events.
      if (isPerson(e) && ((!terms.length)||p.types.length||p.entities.length||p.regions.length||p.usrole||p.usstate||p.from!=null||p.to!=null||p.now||p.good||p.theories||p.disputed)) return false;
      if(p.verified && e.status!=='published')return false;
      if (p.usrole && (!e.us_role || e.us_role.bucket !== p.usrole)) return false;
      if (p.regions.length && regionOf && e.location && p.regions.indexOf(regionOf(e)) === -1) return false;
      if (p.types.length && !typesOf(e).some(function (t) { return p.types.indexOf(t) !== -1; })) return false;
      if (p.entities.length && !p.entities.every(function (n) { return entityMatch(e, n); })) return false;
      if (p.usstate && (e.location.country !== 'United States' || norm(e.location.name).indexOf(norm(p.usstate)) === -1)) return false;
      if (p.from != null && endYear(e) != null && endYear(e) < p.from) return false;
      if (p.to != null && startYear(e) != null && startYear(e) > p.to) return false;
      if (p.now && !isNow(e)) return false;
      if (p.disputed && e.evidence_strength !== 'contested' && !((e.sections || {}).what_is_disputed || []).length) return false;
      if (p.theories && !isTheory(e) && !e.theory) return false;
      if (p.onlyDisproven && e.evidence_strength !== 'disproven') return false;
      // Theories and good actions only join a browse-style answer when asked for; a direct text match still finds them.
      if (!terms.length) {
        if (isTheory(e) && !p.theories && !p.scopedIds) return false;
        if (isGood(e) && !p.good && !p.scopedIds && !p.types.some(function (t) { return typesOf(e).indexOf(t) !== -1; })) return false;
      }
      if (p.good && !isGood(e) && !p.types.length) return false;
      return true;
    }
    docs.forEach(function (d) {
      var e = d.e;
      if (p.scopedIds && !p.scopedIds.has(e.id)) return;
      // A title with every typed word is always a result, even where a word also reads as a filter ("Opium Wars", "Chinese Exclusion Act").
      var named = titleMatch(d, p.typed, p.phrase), whole = p.typed.length > 1 && named > 1 ? named : 0;
      if (isPerson(e) && !whole) named = 0;
      if (named ? p.verified && e.status !== 'published' : !passes(e)) return;
      var title = (named ? 10 : 0) + Math.max(named, titleMatch(d, p.subject, p.core));
      var holds = function (t) { return Object.keys(FIELDS).some(function (f) { return d.tf[f][t]; }); };
      // A repair or a good act needs the word itself: a satellite built in South Dakota is not about the Dakota.
      var nation = !isPerson(e) && !isGood(e) && p.nations.some(holds);
      var score = bm25(d, terms.length ? terms : about) + (nation ? bm25(d, p.nations) / 2 : 0);
      if (terms.length && !score && !title) return;
      // Phrase bonus: the whole question appears in the title.
      var qn = norm(p.raw);
      if (qn.length > 3 && d.titleNorm.indexOf(qn) !== -1) score += 25;
      if (terms.length && terms.every(function (t) { return d.tf.title[t]; })) score += 8;
      // The whole question names the place ("Jekyll Island").
      if (qn.length > 5 && norm(e.location && e.location.name).indexOf(qn) !== -1) score += 12;
      // A country alone says nothing about what is wanted, so the records with the heaviest loss of life lead: "Germany" and the Holocaust.
      if (!terms.length && p.entities.length && !p.types.length && !isTheory(e)) { var k = e.scale && e.scale.killed; score *= 1 + Math.log((k && (k.low || k.high)) || 1) / Math.LN10 / 4; }
      // On a plain name search, the event itself leads and its apology or settlement follows as a connection.
      if (isGood(e) && !p.good && terms.length) score *= 0.85;
      out.push({ e: e, score: score, title: title, whole: whole, all: nation || !!terms.length && (terms.every(holds) || (own.length > 0 && own.every(holds))) });
    });
    // A claim record is not evidence about its subject. Unless claims were asked for, or are all there is to search, it follows the
    // documented records, and one that only shares a word or two is left out when a documented record has them all.
    if (!p.theories && out.some(function (r) { return !isTheory(r.e); })) {
      var answered = out.some(function (r) { return r.all && !isTheory(r.e) && !isPerson(r.e); });
      out = out.filter(function (r) { return !isTheory(r.e) || r.title || r.all || !answered; });
      out.forEach(function (r) { if (isTheory(r.e) && !r.title) { r.score *= 0.5; r.last = !terms.length; } });
    }
    if (!hasFilters && !terms.length) out = out.filter(function (r) { return r.title; });
    var byYear = function (a, b) { return (startYear(a.e) || 0) - (startYear(b.e) || 0) || a.e.title.localeCompare(b.e.title); };
    var typeFirst = function (r) { return p.types.length && !terms.length && p.types.indexOf(r.e.type.primary) === -1 ? 1 : 0; };
    var byType = !p.entities.length && !p.regions.length && !p.usstate, sortFn;
    // An order the reader asked for wins, unless the words are part of a title ("First Jewish-Roman War").
    if (p.sort) sortFn = function (a, b) { return b.whole - a.whole || (p.sort === 'newest' ? byYear(b, a) : byYear(a, b)); };
    // Otherwise titles with the typed words come first, then the records most about them.
    else sortFn = function (a, b) { return b.title - a.title || (a.last ? 1 : 0) - (b.last ? 1 : 0) || (byType ? typeFirst(a) - typeFirst(b) : 0) || b.score - a.score || typeFirst(a) - typeFirst(b) || byYear(a, b); };
    out.sort(sortFn);
    if (terms.length && !p.sort) {
      // Drop weak tail matches: keep results scoring at least a quarter of the best, and every title match.
      // A title counts for so much that it would hide every record that says the word only in its text ("famine" and the Holodomor),
      // so a record with every word is measured against the best of those instead.
      var best = function (rows) { return rows.reduce(function (m, r) { return Math.max(m, r.score); }, 0); };
      var top = best(out), topText = best(out.filter(function (r) { return !r.title; }));
      out = out.filter(function (r) { return r.title || r.score >= top * 0.25 || (r.all && r.score >= topText * 0.05); });
    }
    return out;
  }

  function claimsOnly(p, r) { return r.length > 0 && !p.theories && r.every(function (x) { return isTheory(x.e) && !x.title; }); }
  // If a word Theia read as a filter (like "Japanese" or "war") rules everything out, read it as a plain search word instead.
  // The same goes when all that is left is a claim record that happens to be placed there ("Austria").
  function loosen(q, p, r) {
    var claims = claimsOnly(p, r);
    if ((r.length && !claims) || !(p.types.length || p.entities.length || p.regions.length || p.usstate)) return { p: p, r: r };
    var steps = [function (x) { x.entities = []; x.regions = []; x.usstate = ''; }, function (x) { x.types = []; }];
    var loose = parse(q); loose.verified = p.verified; loose.scopedIds = p.scopedIds;
    for (var i = 0; i < steps.length; i++) {
      steps[i](loose);
      loose.terms = tokens(q).filter(function (t) { return !/^\d+s?$/.test(t); });
      var r2 = search(loose, false);
      if (claims ? r2.some(function (x) { return x.all && !isTheory(x.e); }) : r2.length) return { p: loose, r: r2 };
    }
    return { p: p, r: r };
  }
  function answer(q, publishedOnly) {
    publishedOnly=!!publishedOnly||/\b(?:verified|published)(?: records)? only\b/i.test(q);
    // "My Lai vs Haditha", "compare Tulsa and Rosewood": answer each side, then show them together.
    var cm = String(q).match(/^\s*(?:compare\s+)?(.+?)\s+(?:vs\.?|versus|compared (?:to|with))\s+(.+?)\s*\??$/i) || String(q).match(/^\s*compare\s+(.+?)\s+(?:and|with|to)\s+(.+?)\s*\??$/i);
    if (cm) {
      var a = answer(cm[1],publishedOnly), b = answer(cm[2],publishedOnly);
      if (a.r.length && b.r.length && a.r[0].e !== b.r[0].e) return { p: a.p, r: a.r, compare: [a, b] };
    }
    var p = parse(q);if(publishedOnly)p.verified=true;var r = search(p, isPartial(p.terms));
    return loosen(q, p, r);
  }

  /* ---------- What the globe shows ---------- */
  // Event ids to show on the globe for a search: results, the events behind personal stories, both sides of a comparison.
  function mapIdsFor(a) {
    var out = [], seen = {};
    var add = function (e) { if (!e) return; if (isPerson(e)) { (e.events || []).forEach(function (id) { add(byId[id]); }); return; } if (!seen[e.id]) { seen[e.id] = 1; out.push(e.id); } };
    if (a.compare) a.compare.forEach(function (x) { add(x.r[0].e); });
    else a.r.forEach(function (r) { add(r.e); });
    return out;
  }
  // The globe's address for a search: #ask=<question> plus the filters Theia read, shown in the Filters panel.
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
  // The reader's own words with each corrected typo swapped in.
  function correctedQuery(p) {
    var fixes = {}; (p.fixedPairs || []).forEach(function (f) { fixes[f[0]] = f[1]; });
    return String(p.raw).split(/(\s+)/).map(function (w) { var k = stem(norm(w)); return fixes[k] ? surface[fixes[k]] || fixes[k] : w; }).join('');
  }

  /* ---------- Interface ---------- */
  // On the Atlas, Theia searches the globe itself: markers filter as the reader types and nothing opens over the map.
  // Reading results as a list is the Library's job (Joshua, Dec 21).
  var box, input, timer, asked = '';
  function searchGlobe(commit) {
    clearTimeout(timer);
    var q = input.value.trim();
    if (!q) return;
    if (!commit && q === asked) return;
    load().then(function () {
      var app = window.OurAtrocities;
      // Skip if the reader kept typing, or the globe has not started yet (it reads #ask from the address when it does).
      if (!app || !app.search || input.value.trim() !== q) return;
      var a = answer(q);
      asked = q;
      app.search({ q: q, ids: mapIdsFor(a), hash: globeHash(q, a), corrected: a.p.fixedPairs && a.r.length ? correctedQuery(a.p) : '' }, commit);
    });
  }
  function expand() { box.classList.add('expanded'); input.focus(); input.select(); }
  function setup() {
    box = $('theia'); input = $('theia-q');
    if (!box || !input) return;
    input.addEventListener('focus', load);
    input.addEventListener('input', function () {
      clearTimeout(timer);
      // Deleting the question brings every record back.
      if (!input.value.trim()) { asked = ''; if (window.OurAtrocities && window.OurAtrocities.clearFilters) window.OurAtrocities.clearFilters(); return; }
      // One or two letters match too much to be useful, unless the reader presses Enter ("UK").
      if (input.value.trim().length > 2) timer = setTimeout(searchGlobe, 220);
    });
    $('theia-form').addEventListener('submit', function (ev) { ev.preventDefault(); searchGlobe(true); input.blur(); });
    $('theia-toggle').addEventListener('click', expand);
    // On narrow screens the bar folds back to its button, so the globe is clear.
    input.addEventListener('blur', function () { box.classList.remove('expanded'); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && document.activeElement === input) { ev.stopPropagation(); input.blur(); return; }
      var tag = (ev.target && ev.target.tagName) || '';
      if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !ev.target.isContentEditable) { ev.preventDefault(); expand(); }
    }, true);
  }

  /* ---------- Finding things in any other list: web points, people, terms, histories ---------- */
  // items: [{ name, find }]. Returns { items, read } best first, where read says what a typo or another name was read as.
  // Needs no data file, so every search bar can use it straight away.
  var listTerms = typeof WeakMap === 'function' ? new WeakMap() : null;
  function termsOf(item) {
    var had = listTerms && listTerms.get(item); if (had) return had;
    var uniq = function (s) { var on = {}; return tokens(s).filter(function (t) { return on[t] ? false : (on[t] = 1); }); };
    had = { name: uniq(item.name), all: uniq(item.name + ' ' + (item.find || '')), norm: norm(item.name) }; if (listTerms) listTerms.set(item, had); return had;
  }
  function wordScore(d, t) {
    // One and two letters ("us", "uk") must be whole words; longer ones may still be being typed.
    var hit = function (w) { return w === t ? 2 : t.length > 2 && w.indexOf(t) === 0 ? 1 : 0; }, best = 0, i;
    for (i = 0; i < d.name.length; i++) best = Math.max(best, hit(d.name[i]) * 7);
    if (!best) for (i = 0; i < d.all.length; i++) best = Math.max(best, hit(d.all[i]) * 2);
    return best;
  }
  function rankList(q, items, bonus) {
    var whole = norm(q), empty = { items: [], read: '' }; if (!whole) return empty;
    var ds = items.map(termsOf);
    function done(rows, read) { return { read: read || '', items: rows.sort(function (a, b) { return b[0] - a[0] || String(a[1].name).localeCompare(String(b[1].name)); }).map(function (r) { return r[1]; }) }; }
    function run(terms, share) {
      if (!terms.length) return [];
      var weight = terms.map(function (t) { var n = 0; ds.forEach(function (d) { if (wordScore(d, t)) n++; }); return Math.log(1 + ds.length / (n + 0.5)); }), total = weight.reduce(function (a, b) { return a + b; }, 0), rows = [];
      items.forEach(function (it, i) {
        var got = 0, score = 0; terms.forEach(function (t, j) { var s = wordScore(ds[i], t); /* a loose match counts whole words only (14 in the name, 4 in the text) */ if (share < 1 && s !== 14 && s !== 4) s = 0; if (s) { got += weight[j]; score += s; } });
        if (got < total * share - 1e-9 || !got) return;
        if (share === 1 && terms.every(function (t) { return ds[i].name.some(function (w) { return w === t || (t.length > 2 && w.indexOf(t) === 0); }); })) score += 50; // the name itself says it, not just the text under it
        if (ds[i].norm === whole) score += 60; else if (ds[i].norm.indexOf(whole) === 0) score += 30;
        rows.push([score + (share < 1 ? got * 10 : 0) + (bonus ? bonus(it) : 0), it]);
      });
      return rows;
    }
    var terms = tokens(q);
    // A name made only of small words ("The Who", "Time") is looked for as it was typed.
    if (!terms.length) return done(items.filter(function (it, i) { return (' ' + ds[i].norm).indexOf(' ' + whole) !== -1; }).map(function (it) { return [bonus ? bonus(it) : 0, it]; }));
    var rows = run(terms, 1); if (rows.length) return done(rows);
    // Written apart or together: "JP Morgan" is JPMorgan.
    var joined = whole.replace(/ /g, ''); if (joined !== whole) { rows = run([joined], 1); if (rows.length) return done(rows); }
    // Another name for the same thing: "Tamerlane" is Timur, "Britain" is the United Kingdom.
    var other = expandAliases(whole).split(' ').map(function (w) { return ENTITY_ALIASES[w] ? norm(ENTITY_ALIASES[w]) : w; }).join(' ');
    if (other !== whole) { rows = run(tokens(other), 1); if (rows.length) return done(rows, other); }
    // A typo: swap each unknown word for the closest word in this list.
    var vocab = {}; ds.forEach(function (d) { d.all.forEach(function (t) { vocab[t] = (vocab[t] || 0) + 1; }); });
    var words = Object.keys(vocab), swaps = {}, fix = function (t) {
      if (t.length < 4 || /^\d+$/.test(t) || df[t] || words.some(function (w) { return w.indexOf(t) === 0; })) return t;
      var max = t.length >= 7 ? 2 : 1, best = null; words.forEach(function (w) { var d = editDistance(t, w, max); if (d <= max && (!best || d < best[0] || (d === best[0] && vocab[w] > vocab[best[1]]))) best = [d, w]; });
      if (best) swaps[t] = best[1]; return best ? best[1] : t;
    }, fixed = terms.map(fix);
    var read = Object.keys(swaps).length ? String(q).trim().split(/\s+/).map(function (w) { return swaps[stem(norm(w))] || w; }).join(' ') : '';
    if (read) { rows = run(fixed, 1); if (rows.length) return done(rows, read); }
    if (joined !== whole && joined.length < 16 && !rows.length) { var one = fix(joined); if (one !== joined) { rows = run([one], 1); if (rows.length) return done(rows, one); } }
    // A question: keep what matches most of it, with rare words counting for more.
    return fixed.length > 1 ? done(run(fixed, 0.6), read) : empty;
  }

  // Serial murder cases live in their own section. A case is found by its name or a victim's; the country, place and kind only count
  // when the question is about murder, so an ordinary search for a country is not answered with killers.
  function caseHits(q) {
    q = q.replace(/\bstolen lives\b/i, 'serial killers');  // the section's own name
    var asked = tokens(q), about = /\b(?:serial|killers?|murder\w*)\b/.test(norm(q));
    var items = murders.map(function (c) { return { name: c.name, find: [c.known_as, c.victims.join(' '), about ? 'serial killer killing murder murderer case ' + c.place + ' ' + c.country + ' ' + (c.kind === 'medical' ? 'medical nurse doctor hospital' : '') : ''].join(' '), c: c }; });
    var got = rankList(q, items), read = got.read ? tokens(got.read) : asked;
    if (!read.length) return [];
    return got.items.filter(function (it) {
      var d = termsOf(it), all = read.every(function (t) { return d.all.indexOf(t) !== -1; });
      // One everyday word ("Young", "Park") is not a search for a person who had that name.
      return all && (about || read.length > 1 || d.name.indexOf(read[0]) !== -1 || !(df[read[0]] > 12));
    }).map(function (it) {
      var who = it.c.victims.filter(function (v) { return read.every(function (t) { return tokens(v).indexOf(t) !== -1; }); });
      return { id: it.c.id, name: it.c.name, known_as: it.c.known_as, years: it.c.years, place: it.c.place, victim: who[0] || '' };
    });
  }

  // Belief & Power profiles live in their own section too. Every word asked must be there. One everyday word, or a country alone,
  // finds a profile by its name but not a chapter that only mentions it.
  function profileHits(q) {
    q = q.replace(/\b(?:belief (?:&|and) power|religions?)\b/gi, ' ').trim();
    if (!q) return profiles.filter(function (p) { return p.url.indexOf('#') === -1; }); // the section's own name: its full profiles
    var got = rankList(q, profiles), read = tokens(got.read || q);
    if (!read.length) return [];
    return got.items.filter(function (it) {
      var d = termsOf(it), chapter = it.url.indexOf('#') !== -1;
      return read.every(function (t) { return d.all.indexOf(t) !== -1; }) && (!chapter || read.some(function (t) { return d.name.indexOf(t) !== -1; }) && (read.length > 1 || !(df[read[0]] > 12) && !entityIndex[norm(q)]));
    });
  }

  // The Sanctuary's traditions, practices, symbols, ways of asking and days. A search about an event, a country or a person must not be answered with an
  // altar, so the name has to say every word asked, unless the question itself is about practice or remembrance.
  var SACRED = /\b(?:sanctuary|santuario|altars?|rituals?|practi[cs]es?|prayers?|pray|meditat\w*|sacred|spiritual|symbols?|tarot|divination|oracles?|candles?|festivals?|holy days?|scriptures?|sutt?r?as?)\b/;
  var MEMORY = /\b(?:remembrance|remember|memorial|commemorat\w*|candles?|vigil|mourning|day of|eternal flame)\b/;
  function sanctuaryHits(q) {
    var asked = norm(q), about = SACRED.test(asked), memory = MEMORY.test(asked);
    var pool = sanctuary.filter(function (s) { return memory || s.for !== 'memory'; }).map(function (s) { return { name: s.name, find: s.es + ' ' + (about || memory ? s.find : ''), s: s }; });
    var got = rankList(q, pool, function (it) { return it.s.url === 'sanctuary.html#flame' ? 40 : 0; }), read = tokens(got.read || q); if (!read.length || (!about && !memory && entityIndex[asked])) return [];
    return got.items.filter(function (it) {
      var d = termsOf(it), says = function (list) { return read.every(function (t) { return list.indexOf(t) !== -1; }); };
      if (about || memory) return says(d.all);
      return says(d.name.concat(tokens(it.s.es))) && (read.length > 1 || !(df[read[0]] > 12) || norm(it.name) === asked);
    }).map(function (it) { return { name: it.s.name, es: it.s.es, url: it.s.url, note: it.s.note, noteEs: it.s.noteEs }; });
  }

  // A sort menu beside a search box: "Best match" is offered, and chosen, only while there is a search. A sort the reader picked is left alone.
  function orderFor(input, select, label) {
    var first = select.options[0], on = !!input.value.trim(), best = first.value === 'match';
    if (on === best) return;
    if (on) { var untouched = select.value === first.value; select.add(new Option(label, 'match'), 0); if (untouched) select.value = 'match'; }
    else { var was = select.value; select.remove(0); if (was === 'match') select.selectedIndex = 0; }
  }

  window.Theia = { rankList: rankList,
    cases: function (q) { return load().then(function () { return caseHits(q); }); },
    profiles: function (q) { return load().then(function () { return profileHits(q); }); },
    sanctuary: function (q) { return load().then(function () { return sanctuaryHits(q); }); },
    orderFor: orderFor, warm: load,
    // The records that answer a question, for lists whose entries quote records.
    records: function (q, n) { return load().then(function () { return answer(q).r.filter(function (r) { return !isPerson(r.e); }).slice(0, n || 4).map(function (r) { return { id: r.e.id, title: r.e.title }; }); }); },
    parse: function (q) { return load().then(function () { return parse(q); }); }, edit: function () { if (box) expand(); },
    search: function (q) { return load().then(function () { return answer(q).r.map(function (r) { return r.e.id; }); }); },
    // Run the same parser and index ranking inside the visible result set, not a separate keyword engine.
    searchScoped: function(q, ids) { return load().then(function(){
      if (!String(q).trim()) return ids.slice();
      var p=parse(q);p.scopedIds=new Set(ids);
      if (/\b(?:verified|published)(?: records)? only\b/i.test(q))p.verified=true;
      var r=search(p,false);if(claimsOnly(p,r))r=loosen(q,p,r).r;
      return r.map(function(x){return x.e.id;});
    }); },
    matchText: function(q, text) { var words=tokens(q),hay=tokens(text);return !words.length||words.every(function(w){return hay.some(function(t){return t.indexOf(w)===0;});}); },
    mapIds: function (q) { return load().then(function () { return mapIdsFor(answer(q)); }); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
