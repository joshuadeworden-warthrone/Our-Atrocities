/* Theia as a researcher: what the Evidence Vault shows beyond a list of records.
 * Sources one by one, every other public section, why a record matched, what is related to it, and answers quoted from the records with
 * the sources they stand on. Built on theia.js (Theia.core) and loaded only where its results are shown.
 * It writes nothing of its own: every answer is a sentence or a field of a record, and when there is none it says so.
 * It reads two built files, data/theia-index.json and data/theia-pages.json, and nothing a visitor has saved. */
(function () {
  'use strict';
  var T = window.Theia, C = T && T.core; if (!C) return;
  var norm = C.norm, tokens = C.tokens, stem = C.stem;
  var uniq = function (l) { var on = {}; return l.filter(function (x) { return on[x] ? false : (on[x] = 1); }); };

  /* ---------- Questions ---------- */
  // Spanish questions are read as English ones, so that they can be answered from the same fields.
  var SPANISH = [[/^cuant[oa]s (?:personas |gente )?(?:murieron|fueron asesinad[oa]s|mataron|perdieron la vida)(?: en)? /, 'how many people died in '], [/^cuando (?:fue|ocurrio|sucedio|paso|empezo|tuvo lugar) /, 'when was '], [/^donde (?:fue|ocurrio|sucedio|paso|tuvo lugar) /, 'where was '],
    [/^quien(?:es)? (?:fue(?:ron)?|es|son|eran?) (?:los )?responsables? (?:de|del|por) /, 'who was responsible for '], [/^quien(?:es)? (?:denuncio|denunciaron|revelo|revelaron|destapo|filtro|expuso) /, 'who exposed '], [/^que (?:paso|ocurrio|sucedio)(?: en| con| durante)? /, 'what happened in '], [/^que (?:fue|es|era|fueron) /, 'what was '],
    [/^por que (?:ocurrio|sucedio|paso|hubo) (?:el |la |los |las )?/, 'why '], [/^por que /, 'why '], [/^como /, 'how '], [/^quien(?:es)? /, 'who ']];
  function english(q) { var s = norm(q) + ' ', hit = SPANISH.find(function (x) { return x[0].test(s); }); return hit ? s.replace(hit[0], hit[1]).trim() + '?' : q; }
  // What kind of question this is, or '' for plain keywords.
  function kindOf(q) {
    var s = norm(q) + ' ';
    if (/^(?:how many|what was the (?:death toll|body count)|death toll)/.test(s)) return 'count';
    if (/^who (?:exposed|revealed|leaked|reported|uncovered|disclosed|blew the whistle)/.test(s)) return 'exposed';
    var m = /^(who|whose|when|where|why|how|what|which) /.exec(s); if (m) return m[1];
    if (/^(?:is|are|was|were|did|do|does|has|have|had|can|could|should|would|will) \w+ /.test(s)) return 'whether';
    return /\?\s*$/.test(q) && s.split(' ').length > 3 ? 'open' : '';
  }

  /* ---------- Sentences with the sources they cite ---------- */
  function sentences(e) {
    var s = e.sections || {}, out = [];
    ['what_happened', 'who_was_affected', 'what_the_records_show'].forEach(function (k) {
      if (typeof s[k] !== 'string') return;
      // "… not even once.” [s10] Wives" : a citation after the full stop belongs to the sentence before it.
      var text = s[k].replace(/([.!?]["\u201d]?)\s*((?:\[s\d+\]\s*)+)/g, function (m, stop, refs) { return ' ' + refs.trim() + stop + ' '; }), all = [];
      text.replace(/([.!?]["\u201d]?)\s+(?=[A-Z0-9"\u201c])/g, '$1\n').split('\n').forEach(function (part) {
        if (all.length && /(?:\b[A-Z]|\b(?:Mr|Mrs|Ms|Dr|Gen|Lt|Col|Sgt|Capt|Maj|Rev|Sen|Rep|Gov|St|No|Jr|Sr|vs|approx|Jan|Feb|Aug|Sept|Oct|Nov|Dec))\.$/.test(all[all.length - 1])) all[all.length - 1] += ' ' + part; else all.push(part);
      });
      all.forEach(function (t) { var refs = uniq((t.match(/\[s\d+\]/g) || []).map(function (x) { return x.slice(1, -1); })), clean = t.replace(/\s*\[s\d+\]/g, '').trim(); if (clean.length > 20) out.push({ text: clean, refs: refs }); });
    });
    return out;
  }
  function cites(e, refs) { return refs.map(function (id) { return (e.sources || []).find(function (s) { return s.id === id; }); }).filter(Boolean).map(function (s) { return { record: e.id, id: s.id, title: s.title, publisher: s.publisher || '', tier: s.tier }; }); }
  var about = function (e) { return { id: e.id, title: e.title, status: e.status, strength: e.evidence_strength }; };

  var NUMBERS = ' one two three four five six seven eight nine ten eleven twelve'.split(' ');
  // The sources behind a field of a record: the sentence that gives the figure, or the sentences that were quoted.
  function behind(fact, e) {
    var all = sentences(e), refs = [];
    if (fact.kind === 'killed') {
      var says = [fact.low, fact.high].filter(Boolean).map(function (n) { var ways = [Number(n).toLocaleString('en-US')]; if (n >= 1e6) { ways.push(n / 1e6 + ' million'); if (NUMBERS[n / 1e6]) ways.push(NUMBERS[n / 1e6] + ' million'); } return new RegExp('(?:^|[^\\d,.])(?:' + ways.join('|').replace(/\./g, '\\.') + ')(?![\\d]|,\\d)', 'i'); });
      all.forEach(function (x) { if (/kill|dead|death|died|murder|toll|lives|victim|perish|massacr/i.test(x.text) && says.some(function (r) { return r.test(x.text); })) refs = refs.concat(x.refs); });
    } else if (fact.kind === 'what') all.forEach(function (x) { if (fact.text.indexOf(x.text) !== -1) refs = refs.concat(x.refs); });
    return cites(e, uniq(refs)).slice(0, 4);
  }

  /* ---------- Answers ---------- */
  // Words that carry no part of a question. Everything else has to be in the sentence, the title, the place or the responsible party.
  var EMPTY = {}; ('a an the of in on at to for from by with and or about into during who whom whose when where which why how what is are was were be been being do does did done has have had can could should would will it its ' +
    'this that these those there their they them i me my we our you your he she his her really actually ever any some happen happened happening people person someone tell explain').split(' ').forEach(function (w) { EMPTY[w] = 1; });
  // Different words for one thing, as questions and records put them.
  var SAME = [['start', 'started', 'began', 'begin', 'begun', 'beginning', 'broke', 'launched'], ['end', 'ended', 'stopped', 'halted', 'ends', 'abolished'], ['kill', 'killed', 'died', 'die', 'dead', 'deaths', 'murdered', 'shot', 'executed'], ['exposed', 'revealed', 'leaked', 'reported', 'disclosed', 'uncovered'],
    ['punished', 'convicted', 'sentenced', 'prosecuted', 'tried', 'trial'], ['ordered', 'authorized', 'approved', 'directed', 'orders'], ['built', 'created', 'founded', 'established', 'set'], ['caused', 'cause', 'causes', 'led', 'triggered', 'because'], ['paid', 'compensated', 'compensation', 'settlement', 'reparations'], ['use', 'used', 'using', 'sprayed'], ['stolen', 'took', 'taken', 'seized'], ['hide', 'hid', 'hidden', 'concealed', 'secret', 'covered']].map(function (l) { return uniq(l.map(stem)); });
  var CAUSE = /\b(?:because|so that|in order to|due to|led to|aimed|feared|wanted|sought|goal|purpose|reasons?|caused?|intended|meant to|to (?:stop|keep|make|force|drive|end|study|punish|protect|prevent|seize|clear|destroy|record|win|gain|stay)|as (?:punishment|revenge|retaliation)|in (?:response|retaliation|revenge)|after)\b/i;
  function conceptsOf(q, p) {
    return uniq(norm(q).split(' ').filter(function (w) { return w && !EMPTY[w]; }).map(stem)).map(function (t) {
      var group = SAME.find(function (l) { return l.indexOf(t) !== -1; }), read = (p.concepts || []).find(function (c) { return c.indexOf(t) !== -1; }), swap = p.swaps && p.swaps.find(function (x) { return x.words.indexOf(t) !== -1; });
      return uniq([t].concat(group || [], read || [], swap ? swap.alts : []));
    });
  }
  function bag(text) { var has = {}; norm(text).split(' ').forEach(function (w) { if (w) has[stem(w)] = 1; }); return has; }
  // Sentences that hold everything asked, or null. "enough" is false when the best of them still leaves something out.
  function quotes(q, a, kind) {
    var p = a.read, wants = conceptsOf(p.q || q, p), rows = [], why = kind === 'why'; if (!wants.length) return null;
    var alias = p.other ? bag(p.other.phrase) : {}, lead = a.rows[0].title;
    a.rows.filter(function (r) { return !C.isPerson(r.e); }).slice(0, 8).forEach(function (r, i) {
      var e = r.e, frame = bag([e.title, (e.location || {}).name, (e.location || {}).country, (e.responsible || []).map(function (x) { return x.party; }).join(' '), C.typeLabel(e.type.primary)].join(' '));
      p.entities.forEach(function (n) { if (C.entityMatch(e, n)) Object.keys(p.eaten).forEach(function (t) { frame[t] = 1; }); });
      var known = wants.filter(function (c) { return c.some(function (t) { return frame[t] || alias[t] && r.title; }); }), rest = wants.filter(function (c) { return known.indexOf(c) === -1; });
      sentences(e).forEach(function (s, n) {
        var has = bag(s.text), said = wants.filter(function (c) { return c.some(function (t) { return has[t]; }); }).length, got = rest.filter(function (c) { return c.some(function (t) { return has[t]; }); }).length;
        // "How did it start" with nothing left but the name: a sentence that only says the name is no answer.
        if (rest.length ? !got : kind === 'how' || !said && !why) return;
        var share = rest.length ? (known.length + got) / wants.length : 1;
        // Outside the record that the question names, the sentence itself has to hold all of it: a sentence on "its population" in a record that touches France is not about France.
        if (!(r.title && r.title === lead)) share = said / wants.length;
        // "When" and "how many" ask for a number.
        if ((kind === 'when' || kind === 'count') && !/\d/.test(s.text)) share = Math.min(share, 0.5);
        if (why && !CAUSE.test(s.text)) share = Math.min(share, 0.5);
        rows.push({ e: e, s: s, share: share, score: share * 10 + (r.title ? 2 : 0) + said / wants.length + (s.refs.length ? 0.6 : 0) - i * 0.25 - n * 0.02 - (C.isTheory(e) ? 1 : 0), want: wants });
      });
    });
    rows.sort(function (x, y) { return y.score - x.score; });
    var full = rows.filter(function (x) { return x.share > 0.999; }); if (!full.length) return { enough: false, list: [] };
    // "They wrote that …" says little away from the sentence before it.
    var clear = full.filter(function (x) { return !/^(?:They|He|She|It|This|These|Those|Both|His|Her|Their)\b/.test(x.s.text); }); if (clear.length) full = clear;
    var per = {}, list = full.filter(function (x) { per[x.e.id] = (per[x.e.id] || 0) + 1; return per[x.e.id] < 3; }).slice(0, 3);
    return { enough: true, list: list.map(function (x) {
      var on = {}; x.want.forEach(function (c) { c.forEach(function (t) { on[t] = 1; }); });
      return { record: about(x.e), parts: x.s.text.split(/([A-Za-z0-9\u00c0-\u024f]+)/).filter(Boolean).map(function (w) { return { text: w, hit: !!on[stem(norm(w))] }; }), cites: cites(x.e, x.s.refs) };
    }) };
  }
  // "Did the Holocaust happen", "Is the moon landing fake", "Did the CIA kill JFK": how the archive rates the record that is about it.
  var TRUTH = {}; 'real true false fake hoax myth lie fact happen happened exist existed proven proof evidence made up staged faked'.split(' ').forEach(function (w) { TRUTH[stem(w)] = 1; });
  function rating(q, a) {
    var top = a.rows.find(function (r) { return !C.isPerson(r.e); }); if (!top) return null;
    var e = top.e, left = norm(a.read.q || q).split(' ').filter(function (w) { return w && !EMPTY[w]; }).map(stem), title = bag(e.title), named = left.filter(function (t) { return !TRUTH[t]; });
    if (C.isTheory(e) ? !(top.title || top.all) : !(left.length > named.length || / happen/.test(' ' + norm(q))) || !named.length || !named.every(function (t) { return title[t]; })) return null;
    return { kind: 'rating', strength: e.evidence_strength, claim: (e.theory && e.theory.claim) || '', id: e.id, title: e.title, status: e.status, cites: [] };
  }
  function exposed(a) {
    var top = a.rows.find(function (r) { return r.e.exposed_by; }); if (!top || a.rows[0].e !== top.e) return null;
    return { kind: 'exposed', id: top.e.id, title: top.e.title, status: top.e.status, strength: top.e.evidence_strength,
      told: top.e.exposed_by.map(function (b) { var text = b.what_they_did || ''; return { name: b.name, role: b.role || '', year: b.year || '', text: text.replace(/\s*\[s\d+\]/g, ''), cites: cites(top.e, uniq((text.match(/s\d+(?=\])/g) || []))) }; }) };
  }
  // The question names the record or who was behind it, and not only something mentioned in passing in its text.
  function isAbout(e, q, a) { var on = bag([e.title, (e.responsible || []).map(function (r) { return r.party + ' ' + (r.unit || ''); }).join(' ')].join(' ')); return conceptsOf(a.read.q || q, a.read).some(function (c) { return on[c[0]] && C.common(c[0]) < 120; }); }
  function answer(q, a) {
    var kind = a.read && a.read.logic ? '' : kindOf(q), out = { kind: kind, fact: a.fact, quotes: [], short: '' }, lead = a.rows && a.rows[0] && a.rows[0].e;
    if (a.fact) { a.fact.cites = behind(a.fact, C.find(a.fact.id)); return out; }
    if (!kind || a.compare) return out;
    if (!lead) { out.short = 'none'; return out; }
    if (kind === 'count' && a.rows[0].title && !C.isPerson(lead) && !((lead.scale || {}).killed) && /\b(?:die|died|killed|dead|deaths|toll|victims)\b/.test(norm(q))) { out.short = 'count'; out.about = about(lead); return out; }
    if (kind === 'exposed') out.fact = exposed(a);
    if (kind === 'whether') out.fact = rating(q, a);
    if (out.fact) return out;
    var found = quotes(q, a, kind); if (found && found.enough) out.quotes = found.list; else {
      out.short = 'thin';
      // The record that the question names is there, but no one sentence answers: how that record tells it, in its own first sentences.
      if ((a.rows[0].title || (a.rows[0].all && a.rows.length < 6 && isAbout(lead, q, a))) && kind !== 'count' && kind !== 'when' && !C.isPerson(lead) && !(a.missing || []).length) { var told = sentences(lead).slice(0, 2); if (told.length) { out.short = 'near'; out.near = { record: about(lead), told: told.map(function (x) { return { text: x.text, cites: cites(lead, x.refs) }; }) }; } }
    }
    return out;
  }

  /* ---------- Sources, one by one ---------- */
  var shelf = null;
  function shelve() {
    if (shelf) return shelf; var by = {}; shelf = [];
    C.all().forEach(function (e) {
      (e.sources || []).forEach(function (s) {
        var key = String(s.url).replace(/^https?:\/\/(?:www\.)?/, '').replace(/[#/]+$/, ''), had = by[key], host = key.split('/')[0];
        if (!had) { had = by[key] = { title: s.title || '', publisher: s.publisher || '', host: host, tier: s.tier, url: s.url, record: e.id, id: s.id, person: C.isPerson(e), by: [], name: tokens(s.title), all: tokens(s.title + ' ' + (s.publisher || '')).concat(host.split('.').map(stem)) }; shelf.push(had); }
        if (had.person && !C.isPerson(e)) { had.record = e.id; had.id = s.id; had.person = false; } // the source viewer opens a record's sources
        if (!had.by.some(function (x) { return x.id === e.id; })) had.by.push({ id: e.id, title: e.title, url: C.isPerson(e) ? 'people/' + encodeURIComponent(e.personId) + '.html' : 'events/' + encodeURIComponent(e.id) + '.html' });
      });
    });
    return shelf;
  }
  // An exact search read against one title: what it asks for, and what it leaves out. Limits that a title cannot show, such as a place, do not count for or against it.
  function fits(tree, name, more) {
    var text = ' ' + norm(name + ' ' + more) + ' ', words = tokens(name + ' ' + more), title = tokens(name), said = false;
    function has(list, all) { var w = all.filter(function (t) { return !/^\d+s?$/.test(t); }); return !w.length || w.every(function (t) { return list.indexOf(t) !== -1; }); }
    function walk(n, out) {
      if (n.not) return !walk(n.not, !out);
      if (n.or) return n.or.map(function (x) { return walk(x, out); }).some(Boolean);
      if (n.and) return n.and.map(function (x) { return walk(x, out); }).every(Boolean);
      if (n.field && n.field !== 'title' && n.field !== 'source') return !out;
      var yes = n.phrase ? text.indexOf(' ' + norm(n.phrase) + ' ') !== -1 : has(n.field === 'title' ? title : words, tokens(n.field ? n.text : n.run));
      if (yes && !out) said = true; return yes;
    }
    return walk(tree, false) && said;
  }
  function plainWords(q) { return String(q).replace(/\b(?:AND|OR|NOT)\b|["\u201c\u201d()]|(?:^|\s)-\S+|\b[a-z]+:/g, ' '); }
  function sources(q, a) {
    var p = a.read || C.parse(q), typed = uniq(tokens(plainWords(q))), forms = [typed, uniq(p.subject || [])]; if (p.other) forms.push(uniq(p.other.words)); if (norm(p.q) !== norm(q) && !p.logic) forms.push(uniq(tokens(p.q)));
    var wants = forms.filter(function (f) { return f.length; }), alts = {}; (p.swaps || []).forEach(function (x) { if (x.words.length === 1) alts[x.words[0]] = x.alts; }); (p.concepts || []).forEach(function (c) { c.forEach(function (t) { alts[t] = (alts[t] || []).concat(c); }); });
    var holds = function (list, t) { return list.indexOf(t) !== -1 || (alts[t] || []).some(function (x) { return list.indexOf(x) !== -1; }); }, out = [];
    var dated = p.from != null || p.to != null, here = {}; if (dated) (a.ids || []).forEach(function (id) { here[id] = 1; });
    shelve().forEach(function (s) {
      if (dated && !s.by.some(function (x) { return here[x.id]; })) return; // a range of years asks about events, so a source counts through its record
      if (p.logic) { if (fits(p.logic.tree, s.title, s.publisher + ' ' + s.host.replace(/\./g, ' '))) out.push({ s: s, score: (s.tier === 1 ? 1.5 : s.tier === 2 ? 0.5 : 0) + Math.min(1, s.by.length / 5) }); return; }
      var best = 0; wants.forEach(function (f) { if (f.every(function (t) { return holds(s.all, t); })) best = Math.max(best, 1 + f.filter(function (t) { return holds(s.name, t); }).length / f.length); });
      var title = ' ' + norm(s.title) + ' '; if (typed.length && typed.every(function (t) { return title.indexOf(' ' + t + ' ') !== -1; })) best += 0.3; // "France" before "Frances"
      if (best) out.push({ s: s, score: best * 4 + (s.tier === 1 ? 1.5 : s.tier === 2 ? 0.5 : 0) + Math.min(1, s.by.length / 5) });
    });
    // A question rarely stands in a source's title. Then these are the sources of the record that the question is about.
    var quoted = a.question && a.question.quotes[0], top = a.rows && a.rows[0], lead = out.length || !kindOf(q) ? '' : quoted ? quoted.record.id : top && top.title && !C.isPerson(top.e) ? top.e.id : '';
    if (lead) shelve().forEach(function (s) { if (s.by.some(function (x) { return x.id === lead; })) out.push({ s: s, score: s.tier === 1 ? 2 : s.tier === 2 ? 1 : 0 }); });
    return out.sort(function (x, y) { return y.score - x.score || x.s.title.localeCompare(y.s.title); }).map(function (x) { var s = x.s; return { title: s.title, publisher: s.publisher, tier: s.tier, url: s.person ? s.url : 'source.html?record=' + encodeURIComponent(s.record) + '&source=' + encodeURIComponent(s.id), by: s.by }; });
  }

  /* ---------- The rest of the site ---------- */
  var pages = null, WHERE = { page: 6, history: 5, topic: 5, theme: 3, lesson: 3, glossary: 3, web: 2, turn: 0 };
  function sections(q, a) {
    pages = pages || fetch(C.base + 'data/theia-pages.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { pages = null; return []; }).then(function (l) { return l.map(function (x) { return { name: x.name, find: [x.es, x.find].join(' '), x: x }; }); });
    return pages.then(function (list) {
      // With a question, what it is about is looked for: its words that stand in the title of the record that answers it.
      var p = a.read || {}, asked = plainWords(p.q && !p.logic ? p.q : q), words = uniq(tokens(asked)), lead = a.rows && a.rows[0], whole = norm(asked);
      if (p.logic) return list.filter(function (it) { return fits(p.logic.tree, it.name, it.x.in === 'turn' ? '' : it.find || ''); }).map(function (it) { return it.x; }).sort(function (m, n) { return (WHERE[n.in] || 0) - (WHERE[m.in] || 0) || m.name.localeCompare(n.name); });
      if (!words.length) return [];
      function look(words, strict) {
        var out = [], one = words.length === 1;
        list.forEach(function (it) {
          var d = C.termsOf(it), named = words.filter(function (t) { return d.name.indexOf(t) !== -1; }).length;
          if (named < words.length && (strict || !words.every(function (t) { return d.all.indexOf(t) !== -1; }))) return;
          // A turning point that only mentions one everyday word is not about it.
          if (named < words.length && (one ? C.common(words[0]) >= 6 || C.isEntity(asked) : !named && words.length < 3 && it.x.in !== 'turn')) return;
          out.push({ x: it.x, score: named / words.length * 20 + (d.norm === whole ? 30 : 0) + (WHERE[it.x.in] || 0) - d.name.length / 10 });
        });
        return out.sort(function (m, n) { return n.score - m.score || m.x.name.localeCompare(n.x.name); }).map(function (r) { return r.x; });
      }
      var got = look(words); if (got.length || !kindOf(asked) || !lead) return got;
      var title = bag(lead.e.title), left = words.filter(function (t) { return title[t]; }); if (left.length && left.length < words.length) got = look(left);
      var rare = left.filter(function (t) { return C.common(t) < 20; }); return got.length || !rare.length ? got : look(rare, true);
    });
  }

  /* ---------- Why a record matched, and what stands beside it ---------- */
  function why(a, id) {
    var e = C.find(id), p = a.read, d = e && C.doc(e), out = []; if (!d || !p) return out;
    var cs = (p.concepts || []).slice(); (p.typed || []).forEach(function (t) { if (!cs.some(function (c) { return c.indexOf(t) !== -1; }) && (p.eaten || {})[t]) cs.push([t]); });
    var on = function (f) { return cs.filter(function (c) { return c.some(function (t) { return d.tf[f][t]; }); }); };
    var title = on('title'), left = cs.filter(function (c) { return title.indexOf(c) === -1; }), say = function (f) { var hit = left.filter(function (c) { return c.some(function (t) { return d.tf[f][t]; }); }); left = left.filter(function (c) { return hit.indexOf(c) === -1; }); return hit; };
    if (title.length) out.push({ in: 'title' });
    if (say('place').length) out.push({ in: 'place', text: (e.location || {}).name || e.location.country });
    if (say('who').length) out.push({ in: 'who', text: uniq((e.responsible || []).map(function (r) { return r.party; }).filter(Boolean)).slice(0, 2).join(', ') });
    if (p.types && p.types.length) { var t = [e.type.primary].concat(e.type.secondary || []).find(function (x) { return p.types.indexOf(x) !== -1; }); if (t) out.push({ in: 'kind', text: C.typeLabel(t) }); }
    if (left.length) {
      var text = bag([(e.sections || {}).what_happened, (e.sections || {}).who_was_affected, (e.sections || {}).what_the_records_show].join(' ')), here = left.filter(function (c) { return c.some(function (t) { return text[t]; }); }), other = left.filter(function (c) { return here.indexOf(c) === -1; });
      if (here.length) out.push({ in: 'text' });
      if (other.length) {
        var src = (e.sources || []).find(function (s) { var has = bag(s.title + ' ' + s.publisher); return other.every(function (c) { return c.some(function (t) { return has[t]; }); }); });
        if (src) out.push({ in: 'source', text: src.title }); else if (other.some(function (c) { return c.some(function (t) { return d.tf.body[t]; }); })) out.push({ in: 'more' });
      }
    }
    if (p.from != null || p.to != null) out.push({ in: 'date', text: (e.date || {}).display || '' });
    if (p.entities && p.entities.length && !out.some(function (x) { return x.in === 'place' || x.in === 'who' || x.in === 'title'; })) out.push({ in: 'place', text: (e.location || {}).country || '' });
    return out;
  }
  function related(a) {
    var top = (a.rows || [])[0]; if (!top || C.isPerson(top.e) || !(top.title || a.rows.length < 4)) return null;
    var e = top.e, shown = {}, out = []; a.ids.slice(0, 8).forEach(function (id) { shown[id] = 1; });
    var list = function (v) { return Array.isArray(v) ? v : v ? [v] : []; }, put = function (id, how) { var x = C.find(id); if (x && !shown[id] && !C.isPerson(x)) { shown[id] = 1; out.push({ id: id, title: x.title, how: how, when: (x.date || {}).display || '', strength: x.evidence_strength, status: x.status }); } };
    list(e.parent).forEach(function (id) { put(id, 'part'); }); list(e.responds_to).forEach(function (id) { put(id, 'answers'); });
    C.all().forEach(function (x) { if (list(x.responds_to).indexOf(e.id) !== -1) put(x.id, 'response'); else if (x.parent === e.id) put(x.id, 'inside'); });
    list(e.related).forEach(function (id) { put(id, 'listed'); });
    C.all().forEach(function (x) { if (list(x.related).indexOf(e.id) !== -1) put(x.id, 'lists'); });
    return out.length ? { id: e.id, title: e.title, list: out } : null;
  }

  // Everything the Evidence Vault shows for a search.
  T.research = function (q, ids) {
    var asked = english(q);
    return T.ask(asked, ids).then(function (a) {
      a.question = answer(asked, a); a.fact = a.question.fact; a.sources = sources(asked, a); a.related = related(a); a.why = function (id) { return why(a, id); };
      return sections(asked, a).then(function (l) {
        a.sections = l;
        // A page named for the whole search, when no record is: "Oklahoma City bombing".
        var whole = norm((a.read && a.read.q) || asked), says = function (t) { return (' ' + norm(t) + ' ').indexOf(' ' + whole + ' ') !== -1; };
        a.named = whole.indexOf(' ') === -1 || (a.read && a.read.logic) || a.ids.some(function (id) { return says(C.find(id).title); }) ? null : l.find(function (x) { return says(x.name); }) || null;
        return a;
      });
    });
  };
})();
