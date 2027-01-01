/* One event's story as HTML, shared by the Atlas panel (app.js) and the Evidence Vault's record pages
   (events/<id>.html: written by scripts/render_records.mjs, made interactive by record.js).
   Change a section here and both places change together. No page set-up happens in this file. */
(function (root) {
  'use strict';
  var TYPES = [
    ['genocide', 'Genocide', '#d7263d'],
    ['massacre', 'Massacre', '#f46036'],
    ['war', 'War or military campaign', '#a9886b'],
    ['war-crime', 'War crime', '#e0a458'],
    ['torture-detention', 'Torture and detention abuse', '#c45bd6'],
    ['forced-removal', 'Forced removal and internment', '#4f9dde'],
    ['enslavement-forced-labor', 'Enslavement and forced labor', '#b9c0cc'],
    ['repression', 'Repression', '#7bc47f'],
    ['famine', 'Famine', '#c9a227'],
    ['covert-intervention', 'Covert intervention', '#8a8fa3'],
    ['protest-resistance', 'Protest and resistance', '#f2e94e'],
    ['covert-program', 'Covert program', '#5fd3c6'],
    ['concealment', 'Cover-up or deception', '#6f8fd6'],
    ['industrial-disaster', 'Industrial or health disaster', '#d9d08a'],
    ['criminal-case', 'Criminal case', '#d08c8c'],
    ['claim', 'Claim or allegation under examination', '#b8bcc8'],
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
  var COURT_STAGES = { investigation: 'Under investigation', warrant: 'Arrest warrant', trial: 'On trial', verdict: 'Verdict', appeal: 'On appeal', closed: 'Closed' };
  var NOW_STATUS = { ongoing: 'Ongoing', 'in-court': 'In court', recent: 'Recent' };
  var THEORY_LEVELS = ['unproven', 'disproven'];
  // The five evidence labels, used per allegation on claim cards (the editor, Dec 18).
  // record.inquiry.independent: whether someone with no stake in the claim has checked the facts the assessment rests on.
  var CHECKED = {
    yes: ['Checked independently.', 'Someone with no stake in the claim has confirmed the main facts.'],
    partly: ['Partly checked.', 'Some of the main facts rest on a party to the claim, or on one source.'],
    no: ['Not checked independently.', 'The main facts come from one side, or there is nothing yet to check.']
  };
  var CLAIM_LABELS = { established: 'Established', 'well-documented': 'Well documented', contested: 'Contested', unproven: 'Unproven', disproven: 'Disproven' };
  // What each rating means, in the words of data/evidence-ratings.json (scripts/check_claim_evidence.py keeps the two the same).
  var CLAIM_MEANS = {
    established: 'Supported by strong and converging evidence.',
    'well-documented': 'Credible documentation supports the finding.',
    contested: 'Significant disagreement remains about the interpretation or facts.',
    unproven: 'Insufficient evidence to establish the claim.',
    disproven: 'Reliable evidence contradicts the claim.'
  };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function longDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? MONTHS[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : String(d || '');
  }
  // Link straight to the passage where the browser supports text fragments; others open the page.
  function passageURL(url, find) {
    if (!/^https?:\/\//i.test(String(url || ''))) return '';
    if (!find || /\.pdf($|[?#])/i.test(url)) return url;
    return url.split('#')[0] + '#:~:text=' + encodeURIComponent(find).replace(/-/g, '%2D').replace(/,/g, '%2C').replace(/&/g, '%26');
  }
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
  // How the United States relates to each event (the editor, Dec 17: make the US-first lens explicit).
  var US_ROLES = [
    ['perpetrated', 'Perpetrated by the U.S.', 'The United States (or colonial powers on what is now U.S. soil) carried it out.'],
    ['backed', 'U.S.-backed or complicit', 'The United States supported those responsible: coups, funding, arms, training or diplomatic cover.'],
    ['response', 'U.S. witness, relief or response', 'The United States witnessed, reported, sent relief, responded or formally recognized it.'],
    ['none', 'Little or no U.S. role', 'Our sources show little or no direct U.S. role.']
  ];
  var US_ROLE = {}; US_ROLES.forEach(function (r) { US_ROLE[r[0]] = r; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function isTheory(e) { return THEORY_LEVELS.indexOf(e.evidence_strength) !== -1; }
  function isGood(e) { return e.kind === 'positive' || e.kind === 'good'; }
  function killedText(e) {
    var k = e.scale && e.scale.killed;
    if (!k || (k.low == null && k.high == null)) return 'Not estimated';
    // A total that leaves people out says so beside the number, wherever the number is shown.
    var covers = k.covers ? ' (' + k.covers + ')' : '';
    if (k.high == null) return 'At least ' + fmt(k.low) + covers;
    if (k.low == null) return 'Up to ' + fmt(k.high) + covers;
    return (k.low === k.high ? fmt(k.low) : fmt(k.low) + ' to ' + fmt(k.high)) + covers;
  }
  function amountText(a) {
    if (a == null) return '';
    if (typeof a === 'number') return fmt(a);
    if (typeof a === 'string') return a;
    if (a.low != null || a.high != null) return a.low === a.high || a.high == null ? fmt(a.low) : a.low == null ? 'up to ' + fmt(a.high) : fmt(a.low) + ' to ' + fmt(a.high);
    return a.note || a.text || '';
  }
  function initials(name) { return String(name || '?').split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  function personEvents(p) { return [p.event].concat(p.events || []).filter(Boolean); }
  function sourceNames(x) {
    var seen = {}, out = [];
    (x.sources || []).slice().sort(function (a, b) { return (a.tier || 9) - (b.tier || 9); }).forEach(function (s) { if (s.publisher && !seen[s.publisher]) { seen[s.publisher] = 1; out.push(s.publisher); } });
    return out.slice(0, 3);
  }
  // The archive as the site shows it: every data file joined into one list. Later files never replace an earlier record.
  // Later findings kept in data/current-patches.json. Safe to run twice on the same records.
  function patch(all, patches) {
    patches = patches || {};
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
  }
  function merge(main, expansion, good, patches) {
    var all = main.concat(expansion || []), seen = {};
    all.forEach(function (e) { seen[e.id] = 1; });
    (good && (Array.isArray(good) ? good : good.events) || []).forEach(function (e) { if (!seen[e.id]) { if (!e.kind) e.kind = 'positive'; all.push(e); seen[e.id] = 1; } });
    patch(all, patches);
    return all;
  }

  // ctx: events, people, media and learning (read live, so they may load later), page (true on a record page: links instead of
  // buttons that open the panel), color(e) and glyph(e) for markers, answered() after a quiz answer, base (site address outside a browser).
  var CLASS_NOTE = '<p>Subject type says what the record is about, and never implies blame. Documented misconduct names specific acts, each with the record’s own words. Legal status lists only what a named court or official body decided; no entry does not mean that nobody was responsible. Evidence strength describes the support for the record. Editorial status describes the archive’s own review process.</p>';
  function create(ctx) {
    var PAGE = !!ctx.page, color = ctx.color || typeColor;
    var glyph = ctx.glyph || function (e) { return window.OATypeIcons ? window.OATypeIcons.svg(window.OATypeIcons.kindOf(e)) : '◆'; };
    var REPO = 'https://github.com/joshuadeworden-warthrone/Our-Atrocities';
    var study = (function () { try { return JSON.parse(localStorage.getItem('oa-learning')) || {}; } catch (e) { return {}; } })();
    study.answers = study.answers || {}; study.notes = study.notes || {}; study.lab = study.lab || {};
    function usRole(e) { return e.us_role && US_ROLE[e.us_role.bucket] ? e.us_role.bucket : ''; }
    function typeColor(e) {
      if (isGood(e)) return (typeInfo[e.type.primary] || {}).color || '#6fd08c';
      if (isTheory(e)) return e.evidence_strength === 'disproven' ? '#7a7f8c' : '#b8bcc8';
      return (typeInfo[e.type.primary] || {}).color || '#ffffff';
    }
    function sourceRef(e, sid) {
      var i = (e.sources || []).findIndex(function (s) { return s.id === sid; });
      if(i===-1)return '';
      var source=e.sources[i],label='Source '+(i+1)+': '+(source.title||'Untitled source')+(source.publisher?' · '+source.publisher:'');
      return ' <a href="' + (PAGE ? 'events/' + esc(e.id) + '.html' : '') + '#src-' + esc(e.id) + '-' + esc(sid) + '" class="ref" data-source-ref="src-' + esc(e.id) + '-' + esc(sid) + '" aria-label="'+esc(label)+'" title="'+esc(label)+'">[' + (i + 1) + ']</a>';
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
    function datesHtml(e, list) {
      return '<ol class="key-dates">' + list.map(function (t) {
        return '<li><b>' + esc(t.date) + '</b> ' + cited(e, t.event) + sourceRef(e, t.source_id) + '</li>';
      }).join('') + '</ol>';
    }
    // Claims Observatory records answer the same seven questions, in the same order (docs/evidence-standard.md section 10).
    function inquiryHtml(e, rec, claimCards, recList) {
      var q = rec.inquiry || {}, tl = (e.timeline || []).filter(function (t) { return t.event; }), n = 0;
      var ask = function (question, answer) { n += 1; return '<h3><span class="oa-q" aria-hidden="true">' + n + '</span> ' + question + '</h3>' + answer; };
      var part = function (title, body) { return body ? '<h4>' + title + '</h4>' + body : ''; };
      var say = function (text) { return text ? '<p>' + cited(e, text) + '</p>' : ''; };
      var list = function (arr, k) { return (arr || []).length ? recList(arr, k) : ''; };
      var how = CHECKED[q.independent];
      return '<p class="oa-inquiry-note">Every claim in the Observatory answers the same seven questions. <a href="methodology.html#claims">How we investigate a claim</a></p>' +
        ask('What exactly is being claimed?', (q.claim ? '<p class="oa-exact-claim">' + cited(e, q.claim) + '</p>' : '') + part('Each allegation, rated separately', claimCards)) +
        ask('Where did the claim come from?', say(rec.origins) + part('Historical background', say(rec.background)) + part('How it developed', tl.length ? datesHtml(e, tl) : '')) +
        ask('What evidence is offered in support?', list(rec.proponent_evidence, 'evidence')) +
        ask('What evidence goes against it?', list(rec.contradictory_evidence, 'text') + part('Other explanations', list(rec.alternative_explanations, 'text'))) +
        ask('What has been independently verified?', (how ? '<p class="oa-checked is-' + esc(q.independent) + '"><b>' + how[0] + '</b> ' + how[1] + '</p>' : '') + say(q.verified) + part('Documented facts', list(rec.documented_facts, 'text'))) +
        ask('What is missing?', say(q.missing) + part('Unanswered questions', list(rec.unanswered_questions, 'text'))) +
        ask('What would change this assessment?', (q.would_strengthen ? '<dl class="oa-would"><div><dt>Would make the claim stronger</dt><dd>' + cited(e, q.would_strengthen) + '</dd></div><div><dt>Would make it weaker, or settle it</dt><dd>' + cited(e, q.would_weaken) + '</dd></div></dl>' : '')) +
        (rec.assessment ? '<div class="oa-assessment"><h3>Current evidence assessment</h3>' + say(rec.assessment) + '</div>' : '');
    }
    function linkList(ids) {
      return '<ul class="place-events">' + ids.map(function (id) {
        var x = ctx.events.find(function (y) { return y.id === id; }); if (!x) return '';
        if (PAGE) return '<li><a href="events/' + esc(x.id) + '.html"><span style="color:' + color(x) + '" aria-hidden="true">' + glyph(x) + '</span> ' + esc(x.title) + ' <small>' + esc(x.date.display) + '</small></a></li>';
        return '<li><button type="button" data-go="' + esc(x.id) + '"><span style="color:' + color(x) + '">' + glyph(x) + '</span> ' + esc(x.title) + ' <small>' + esc(x.date.display) + '</small></button></li>';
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
    function figureHtml(e, small, img) {
      var m = img || (ctx.media[e.id] || [])[0]; if (!m) return '';
      return '<figure class="' + (small ? 'thumb' : 'photo') + '"><img src="' + esc(small ? m.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp') : m.src) + '" alt="' + esc(m.alt || '') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest(\'figure\').remove()">' +
        (small ? '' : '<figcaption>' + esc(m.caption || '') + ' <a href="' + esc(m.link) + '" target="_blank" rel="noopener">' + esc(m.credit || 'Source') + '</a></figcaption>') + '</figure>';
    }
    function personCard(p) {
      var img = p.portrait && p.portrait.src ? '<img src="' + esc(p.portrait.src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'initials\',textContent:\'' + esc(initials(p.name)) + '\'}))">' : '<span class="initials">' + esc(initials(p.name)) + '</span>';
      var open = PAGE ? '<a class="person-card" href="people/' + esc(p.id) + '.html">' : '<button type="button" class="person-card" data-person="' + esc(p.id) + '">';
      return open + '<span class="portrait">' + img + '</span>' +
        '<span class="person-text"><b>' + esc(p.name) + '</b><span class="role">' + esc(p.role || '') + '</span>' +
        (p.summary ? '<span class="teaser">' + esc(p.summary) + '</span>' : '') + '<span class="read">Read their story &rarr;</span></span>' + (PAGE ? '</a>' : '</button>');
    }
    function peopleFor(id) { return ctx.people.filter(function (p) { return personEvents(p).indexOf(id) !== -1; }); }
    function quizHtml(e, q, key, heading) {
      q = q || (ctx.learning[e.id] || {}).question; if (!q) return '';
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
      var r = (ctx.learning[e.id] || {}).reflect; if (!r) return '';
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
          if (ctx.answered) ctx.answered();
        });
      });
      var ta = root.querySelector('#story-note'), timer;
      if (ta && !ta._bound) {
        ta._bound = true;
        ta.addEventListener('input', function () {
          study.notes[e.id] = ta.value; clearTimeout(timer);
          timer = setTimeout(function () { saveStudy(); var sv = document.getElementById('story-saved'); if (sv) sv.textContent = 'Saved on this device'; }, 400);
        });
      }
    }
    function saveStudy() { try { localStorage.setItem('oa-learning', JSON.stringify(study)); } catch (e) {} }
    // Title, date, place, responsible party and tags: shown on the story and above a content note.
    function storyHead(e) {
      var good = isGood(e), C = root.OAClasses;
      var h = '<button type="button" class="icon close" aria-label="Close">&times;</button>';
      h += '<h2><span class="eyebrow">' + esc((!good && C && C.subject(e)) || (typeInfo[e.type.primary] || {}).label || '') + ' · ' + esc(e.date.display) + '</span>' + esc(e.title) + '</h2>';
      var par = e.parent && ctx.events.find(function (x) { return x.id === e.parent; });
      if (par) h += '<p class="part-of">Part of <button type="button" class="link" data-go="' + esc(par.id) + '">' + esc(par.title) + '</button></p>';
      h += '<p class="meta">' + esc(e.date.display) + ' · ' + esc(e.location.name) + '</p>';
      if(window.OAResearch){var prec=window.OAResearch.precision(e);h+='<p class="oa-location-precision"><span class="'+(prec.exact?'exact':'uncertain')+'">'+esc(prec.label)+'</span> · <a href="glossary.html">What location precision means</a></p>';}
      h += '<p class="meta">' + (good ? 'Done by: ' : 'Responsible: ') + esc((e.responsible || []).map(function (r) { return r.party + (r.unit ? ' (' + r.unit + ')' : ''); }).join('; ')) + '</p>';
      // The death toll sits beside the type tags, near the top, for every event (the editor, Dec 18). Acts of Humanity shows people helped.
      var toll;
      if (good) { var helped = amountText(e.scale && e.scale.affected); toll = helped ? '<span class="tag oa-toll good"><small>Helped</small> ' + esc(helped) + '</span>' : ''; }
      else { var kt = killedText(e); toll = '<span class="tag oa-toll' + (kt === 'Not estimated' ? ' none' : '') + '"><small>Killed</small> ' + esc(kt) + '</span>'; }
      h += '<div class="oa-story-tags">' + toll + [e.type.primary].concat(e.type.secondary || []).map(function (t) {
        var ti = typeInfo[t] || { label: t, color: '#888' };
        return '<span class="tag" style="border-color:' + ti.color + '">' + esc(ti.label) + '</span>';
      }).join('') + '</div>';
      h += '<div class="oa-evidence-grid"><div><small>Evidence</small><b>' + esc(evidenceLabel[e.evidence_strength] || 'Not assessed') + '</b></div>' +
        '<div><small>Editorial status</small><b>' + (e.status === 'published' ? 'Published' : 'Under review') + '</b></div>' +
        (C && C.subject(e) ? '<div><small>Subject type</small><b>' + esc(C.subject(e)) + '</b></div>' : '') +
        (C && C.detailed(e) ? '<div><small>Legal status</small><b>' + esc(C.legalList(e).join('; ')) + '</b></div>' : '') + '</div>' +
        '<details class="oa-evidence-explainer"><summary>Understand these classifications</summary>' + CLASS_NOTE + '<a href="methodology.html">Read our methodology ↗</a></details>';
      var sources=e.sources||[],primary=sources.filter(function(x){return x.tier===1;}).length,archived=sources.filter(function(x){return !!x.archived_url;}).length;
      h += '<div class="oa-provenance"><div><strong>'+sources.length+'</strong><span>Source citations</span></div><div><strong>'+primary+'</strong><span>Primary records</span></div><div><strong>'+archived+'</strong><span>Archived links</span></div></div><p class="oa-provenance-note">'+(e.last_checked?'Recorded review date: '+esc(e.last_checked)+'. ':'No recorded review date. ')+'Source counts are not a measure of certainty.</p>';

      h += '<div class="oa-story-actions"><a href="events/' + esc(e.id) + '.html">Read the full record</a><a href="events/' + esc(e.id) + '.html#verify">Verify this</a><a href="index.html">Evidence Vault</a>'+(window.OAResearch?window.OAResearch.saveButton('record',e.id):'')+'</div>';
      return h;
    }
    // Is the same child counted again? The answer is a word and a shape, never a colour alone.
    var AGAIN = { yes: 'Yes', both: 'Shown separately', none: 'Not counted at all', unknown: 'Not stated' };
    // Charts and checklists inside an optional extra section. bars: {title, rows: [{label, value, text}], note};
    // table: {title, head, rows: [{name, counts, again, again_text, out}]}; groups: [{title, kind: warn or help, items: [{head, text}]}].
    function contextExtras(e, c) {
      var h = '', b = c.bars, t = c.table;
      if (b) {
        var max = Math.max.apply(null, b.rows.map(function (r) { return r.value; }));
        h += '<figure class="oa-bars"><figcaption>' + esc(b.title) + '</figcaption><dl>' + b.rows.map(function (r) {
          return '<div><dt>' + esc(r.label) + '</dt><dd><i style="width:' + (r.value / max * 100).toFixed(1) + '%" aria-hidden="true"></i><span><b>' + r.value.toLocaleString('en-US') + '</b>' + cited(e, r.text || '') + '</span></dd></div>';
        }).join('') + '</dl>' + (b.note ? '<p>' + cited(e, b.note) + '</p>' : '') + '</figure>';
      }
      if (t) h += '<div class="oa-counts"><table><caption>' + esc(t.title) + '</caption><thead><tr>' + t.head.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.rows.map(function (r) {
        var cell = function (i, x) { return '<td><small aria-hidden="true">' + esc(t.head[i]) + '</small>' + x + '</td>'; };
        return '<tr><th scope="row">' + esc(r.name) + '</th>' + cell(1, cited(e, r.counts)) +
          cell(2, '<b class="oa-again ' + esc(r.again) + '">' + AGAIN[r.again] + '</b>' + (r.again_text ? '<span>' + cited(e, r.again_text) + '</span>' : '')) + cell(3, cited(e, r.out)) + '</tr>';
      }).join('') + '</tbody></table></div>';
      (c.groups || []).forEach(function (g) {
        h += '<section class="oa-checks ' + esc(g.kind) + '"><h4>' + esc(g.title) + '</h4><ul>' + g.items.map(function (x) { return '<li><b>' + esc(x.head) + '</b> ' + cited(e, x.text) + '</li>'; }).join('') + '</ul></section>';
      });
      return h;
    }
    // The main claims of a record, each with its own rating and the passages behind it (docs/evidence-standard.md, section 23).
    // The list lives in data/evidence/<id>.json. A record page gets it from the build (e.key_claims); the Atlas panel
    // shows a waiting line that assets/js/claim-evidence.js fills. Everything opens and closes without JavaScript.
    function ratedPassage(e, x) {
      var srcs = e.sources || [], i = srcs.findIndex(function (q) { return q.id === x.source; }), q = srcs[i] || {};
      var url = passageURL(q.url, x.find);
      return '<li><blockquote' + (url ? ' cite="' + esc(q.url) + '"' : '') + '><p>' + esc(x.excerpt) + '</p></blockquote>' +
        '<p class="oa-rated-src"><cite>' + esc(q.title || 'Source not found') + '</cite>' + (i !== -1 ? sourceRef(e, q.id) : '') +
        '<span>' + (q.publisher ? esc(q.publisher) + ' · ' : '') + esc(x.locator || '') + ' · Tier ' + esc(q.tier || '—') + ', ' + esc(TIER_NAMES[q.tier] || 'Unclassified') + '</span></p>' +
        (x.shows ? '<p class="oa-rated-shows"><b>What it shows</b> ' + esc(x.shows) + '</p>' : '') +
        (url ? '<p class="oa-rated-open"><a href="' + esc(url) + '" target="_blank" rel="noopener">Read it in the source<span class="oa-visually-hidden"> (opens in a new tab)</span> <span aria-hidden="true">↗</span></a></p>' : '') + '</li>';
    }
    function ratedList(e, list, fileDate) {
      list = (list || []).filter(function (c) { return c && c.claim && CLAIM_LABELS[c.label]; });
      if (!list.length) return '';
      var n = {}, order = Object.keys(CLAIM_LABELS);
      list.forEach(function (c) { n[c.label] = (n[c.label] || 0) + 1; });
      var h = '<p class="oa-rated-count"><span>' + list.length + '</span> <span>' + (list.length === 1 ? 'main claim rated' : 'main claims rated') + '</span>: ' +
        order.filter(function (k) { return n[k]; }).map(function (k) { return '<span class="oa-rated-n label-' + k + '"><span>' + n[k] + '</span> <span>' + CLAIM_LABELS[k].toLowerCase() + '</span></span>'; }).join(', ') + '</p>';
      return h + '<ol class="oa-rated-list">' + list.map(function (c) {
        var ev = c.evidence || [], ag = c.against || [], total = ev.length + ag.length, id = 'rated-' + esc(c.id);
        var forTitle = c.label === 'unproven' || c.label === 'disproven' ? 'What is offered for it' : 'What supports it';
        return '<li class="oa-rated-item label-' + esc(c.label) + '" id="' + id + '" tabindex="-1">' +
          '<p class="oa-rated-claim"><span class="verdict-chip label-' + esc(c.label) + '" title="' + esc(CLAIM_MEANS[c.label]) + '">' + esc(CLAIM_LABELS[c.label]) + '</span> <b>' + esc(c.claim) + '</b></p>' +
          (c.why ? '<p class="oa-rated-why"><span class="claim-label">Why this rating</span>' + esc(c.why) + '</p>' : '') +
          (total ? '<details class="oa-rated-proof"><summary><span>See the evidence</span> <small><span>' + total + '</span> <span>' + (total === 1 ? 'passage' : 'passages') + '</span></small></summary>' +
            (ev.length ? '<h4>' + forTitle + '</h4><ul>' + ev.map(function (x) { return ratedPassage(e, x); }).join('') + '</ul>' : '') +
            (ag.length ? '<h4>What goes against it</h4><ul class="is-against">' + ag.map(function (x) { return ratedPassage(e, x); }).join('') + '</ul>' : '') +
            '<p class="oa-rated-checked"><span>Checked against the sources on</span> ' + esc(longDate(c.checked || fileDate)) + '. <span>Passages are copied word for word.</span> ' +
            '<a href="events/' + esc(e.id) + '.html#' + id + '">Link to this claim</a></p></details>' : '') + '</li>';
      }).join('') + '</ol>';
    }
    function ratedHtml(e) {
      var how = ' <a href="methodology.html#claim-ratings">How claims are rated</a>';
      if (isTheory(e) || e.record || (e.claims || []).some(function (c) { return c.label; })) return '';   // these rate their allegations already
      if (!e.claim_ratings) return '<p class="oa-rated-none"><span>The main claims in this record have not been rated one by one yet. The rating at the top is for the record as a whole.</span>' + how + '</p>';
      var list = ratedList(e, e.key_claims, e.key_claims_checked);
      return '<h3>The main claims, rated</h3><div class="oa-rated" data-rated="' + esc(e.id) + '">' +
        '<p class="oa-rated-lede"><span>Each main claim in this record has its own rating, with the passages it rests on. One claim can be weaker or stronger than the record as a whole.</span>' + how + '</p>' +
        (list || '<p class="oa-rated-wait"><span>Loading the ratings…</span> <a href="events/' + esc(e.id) + '.html#the-main-claims-rated">Open them on the record page</a></p>') + '</div>';
    }
    // The story in parts, so the Atlas panel and the Evidence Vault's record page show the same words in their own order.
    function storyParts(e) {
      var s = e.sections || {};
      var good = isGood(e);
      var T = good ? { who_was_affected: 'Who benefited', what_those_responsible_said: 'What officials said', what_is_disputed: 'Limits and debates' } : {};
      var title = function (k) { return T[k] || SECTION_TITLES[k]; };
      var h = '', out = { figure: figureHtml(e, false) };
      if (e.evidence_strength === 'disproven') h += '<div class="banner theory disproven"><b>Disproven theory.</b> Official investigations and independent experts directly refute the core claim. It is listed so readers can see what the evidence shows.</div>';
      else if (e.evidence_strength === 'unproven') h += '<div class="banner theory"><b>Theory, not established fact.</b> The record does not settle the core claim either way. Below is what is and is not supported.</div>';
      var rec = e.record || null;
      if (rec && rec.description) h += '<p class="oa-record-lede">' + cited(e, rec.description) + '</p>';
      if (rec && rec.group_note) h += '<p class="oa-group-note">' + cited(e, rec.group_note) + '</p>';
      if (e.status !== 'published') h += '<div class="banner">Draft under review. Facts and quotes are still being checked against the sources below.</div>';

      h += usRoleHtml(e);
      h += nowHtml(e);
      out.intro = h; h = '';
      ['what_happened', 'who_was_affected', 'what_the_records_show'].forEach(function (k) {
        if (s[k]) h += '<h3>' + title(k) + '</h3><p data-claim-section="' + k + '">' + cited(e, s[k]) + '</p>';
      });
      h += ratedHtml(e);
      // Optional extra sections: [{title, text, items, after}] with inline [sN] citations (e.g. the Holocaust's "Why it can feel unknown").
      (e.context || []).filter(function (c) { return c.title && c.text; }).forEach(function (c) {
        h += '<h3>' + esc(c.title) + '</h3><p>' + cited(e, c.text) + '</p>';
        // items: [{head, text}], a dated or named list. look: 'steps' numbers them. bars, table and groups: see contextExtras. after: a closing paragraph.
        if ((c.items || []).length) h += '<ol class="' + (c.look === 'steps' ? 'oa-steps' : 'key-dates') + '">' + c.items.map(function (x) { return '<li><b>' + esc(x.head) + '</b> ' + cited(e, x.text) + '</li>'; }).join('') + '</ol>';
        h += contextExtras(e, c);
        if (c.after) h += '<p>' + cited(e, c.after) + '</p>';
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
      // Lists inside Claims records.
      if (root.OAClasses) h += root.OAClasses.html(e, esc);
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
      if (!rec && e.theory && e.theory.claim) {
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
      var claimCards = '';
      if (cl.length) {
        var vClass = function (v) { v = String(v || '').toLowerCase(); return /confirmed|true$/.test(v) && !/partly/.test(v) ? 'confirmed' : /partly/.test(v) ? 'partly' : /unresolved|unknown|disputed/.test(v) ? 'unresolved' : /explained|misquoted/.test(v) ? 'explained' : 'false'; };
        claimCards = '<div class="claims">' + cl.map(function (c) {
          var ids = c.sources_for || (c.source_id ? [c.source_id] : []);
          var chip = c.label ? '<span class="verdict-chip label-' + esc(c.label) + '">' + esc(CLAIM_LABELS[c.label] || c.label) + '</span>'
            : c.verdict ? '<span class="verdict-chip ' + vClass(c.verdict) + '">' + esc(c.verdict) + '</span>' : '';
          return '<div class="claim-card"><div class="claim-head"><b>' + esc(c.claim) + '</b>' + chip + '</div>' +
            (c.believers_say ? '<p><span class="claim-label">What believers say</span>' + esc(c.believers_say) + '</p>' : '') +
            (c.evidence ? '<p><span class="claim-label">What the evidence shows</span>' + (/\[s\d+\]/.test(c.evidence) ? cited(e, c.evidence) : esc(c.evidence) + ids.map(function (id) { return sourceRef(e, id); }).join('')) + '</p>' : '') +
            '</div>';
        }).join('') + '</div>';
        if (!rec) h += '<h3>Claim by claim</h3>' + claimCards;
      }
      if (rec) h += inquiryHtml(e, rec, claimCards, recList);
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
      if (tl.length && !rec) h += '<h3>Key dates</h3>' + datesHtml(e, tl);
      var qs = (e.questions_to_consider || []).filter(Boolean);
      if (qs.length) {
        h += '<h3>Questions to consider</h3><ul class="questions">' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>';
      }
      out.body = h; h = '';
      var ppl = peopleFor(e.id);
      if (ppl.length) h += '<h3>Personal stories</h3><div class="people-grid">' + ppl.map(personCard).join('') + '</div>';
      var kids = ctx.events.filter(function (x) { return x.parent === e.id; }).sort(function (a, b) { return String(a.date.start).localeCompare(String(b.date.start)); });
      if (kids.length) h += '<h3>Go deeper</h3><p class="notes">' + kids.length + ' documented incidents inside this event. Each has its own marker and full story.</p>' + linkList(kids.map(function (x) { return x.id; }));
      var answers = (e.responds_to || []).filter(function (id) { return ctx.events.some(function (x) { return x.id === id; }); });
      if (answers.length) h += '<h3>What this answered</h3>' + linkList(answers);
      var responses = ctx.events.filter(function (x) { return (x.responds_to || []).indexOf(e.id) !== -1; }).map(function (x) { return x.id; });
      if (responses.length) h += '<h3>What was done about it</h3>' + linkList(responses);
      var rel = (e.related || []).filter(function (id) { return id !== e.id && ctx.events.some(function (x) { return x.id === id; }); });
      if (rel.length) h += '<h3>Related events</h3>' + linkList(rel);
      if (!isTheory(e)) h += '<div class="oa-mini-web" data-mini-web="' + esc(e.id) + '"></div>';   // filled by event-web.js
      out.links = h; h = '';
      h += learningHtml(e);
      out.learn = h; h = '';
      h += '<h3>Check for yourself</h3><p class="notes">Source citations are listed in their original reference order. Source type is distinct from evidence strength. Open the original or its archived copy to inspect the record.</p><ol class="oa-source-cards">' + (e.sources || []).map(function (src) {
        var arch = src.archived_url ? ' · <a href="' + esc(src.archived_url) + '" rel="noopener" target="_blank">archived copy</a>' : '';
        return '<li tabindex="-1" id="src-' + esc(e.id) + '-' + esc(src.id) + '"><span class="oa-source-tier">Tier ' + esc(src.tier || '—') + ' · ' + esc(TIER_NAMES[src.tier] || 'Unclassified') + '</span><b>' + esc(src.title) + '</b><span class="notes">' + esc(src.publisher || '') + (src.checked ? ' · Recorded check: ' + esc(src.checked) : '') + '</span>' +
          (src.page || src.pages ? '<span class="notes">Pages: ' + esc(src.page || src.pages) + '</span>' : '') + (src.reliability ? '<span class="notes oa-source-reliability">' + esc(src.reliability) + '</span>' : '') + '<div class="oa-source-links"><a href="' + esc(src.url) + '" rel="noopener" target="_blank">Original document ↗</a>' + arch + (window.OAResearch?' <a class="oa-source-view" href="'+window.OAResearch.sourceURL(e.id,src.id)+'">Inspect source &amp; cite</a>':'') + '</div></li>';
      }).join('') + '</ol>';
      out.sources = h; h = '';
      var log = (e.changelog || []).filter(function (c) { return c.change; });
      if (log.length) h += '<details class="changelog"><summary>Change log (' + log.length + ')</summary><ol>' + log.map(function (c) { return '<li><b>' + esc(c.date) + '</b> ' + esc(c.change) + '</li>'; }).join('') + '</ol></details>';
      h += '<p class="notes">' + (rec && rec.last_reviewed ? 'Last editorial review ' + esc(rec.last_reviewed) + '. ' : '') + 'Last checked ' + esc(e.last_checked) + '. ' +
        (PAGE ? '' : '<a href="events/' + esc(e.id) + '.html">Full record page</a> · ') +
        '<a href="' + reportUrl(e.title, 'events/' + e.id + '.html') + '" rel="noopener" target="_blank">Report a mistake</a></p>';
      out.foot = h;
      return out;
    }
    function storyHtml(e) {
      var p = storyParts(e);
      return storyHead(e) + p.figure + p.intro + p.body + p.links + p.learn + p.sources + p.foot;
    }
    function teaser(e) {
      return window.OAResearch&&window.OAResearch.describeRecord ? window.OAResearch.describeRecord(e) : 'Explore the historical context and supporting evidence.';
    }
    function siteBase() { if (ctx.base) return ctx.base; var m = document.querySelector('meta[name="oa-site"]'); if (m && m.content) return m.content; return (document.baseURI || location.href).split('#')[0].split('?')[0].replace(/[^/]*$/, ''); }
    function reportUrl(title, path) {
      return 'report.html?page=' + encodeURIComponent(path) + '&title=' + encodeURIComponent(title);
    }
    function share(e, btn) {
      var url = siteBase() + 'events/' + e.id + '.html';
      if (navigator.share) { navigator.share({ title: e.title, url: url }).catch(function () {}); return; }
      var done = function () { btn.textContent = 'Link copied'; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link', url); });
      else prompt('Copy this link', url);
    }
    // "5,600,000 to 6,000,000" reads better on a card as "5.6 to 6 million".
    function killedShort(e) {
      var k = e.scale.killed, round = function (n) { return n == null || (n >= 1e6 && n % 1e5 === 0); }, m = function (n) { return String(n / 1e6); };
      if (!round(k.low) || !round(k.high)) return killedText(e);
      return (k.high == null ? 'At least ' + m(k.low) : k.low == null ? 'Up to ' + m(k.high) : k.low === k.high ? m(k.low) : m(k.low) + ' to ' + m(k.high)) + ' million' + (k.covers ? ' (' + k.covers + ')' : '');
    }
    // The facts on a share card. share-cards.js draws them. The words come from the entry itself, never from a generic blurb.
    // A card names what was done, from the documented misconduct, and falls back to the subject type.
    function cardKicker(e) {
      var C = root.OAClasses, done = C.detailed(e) ? C.conductList(e).slice(0, 2).join(' · ') : '';
      return done || C.subject(e);
    }
    function eventCardData(e) {
      var theory = isTheory(e), k = e.scale && e.scale.killed, sec = e.sections || {}, m = (ctx.media[e.id] || [])[0], facts = [];
      var verdict = theory ? evidenceLabel[e.evidence_strength].replace(/ theory$/i, '') + ' claim' : '';
      if (k && k.low !== 0 && (k.low || k.high)) facts.push(['Killed', killedShort(e), '#ff8d85']);
      if (!theory) facts.push(['Evidence', evidenceLabel[e.evidence_strength] || 'Not assessed']);
      var primary = (e.sources || []).filter(function (s) { return s.tier === 1; }).length;
      var total = (e.sources || []).length;
      facts.push(['Sources', !primary ? String(total) : primary < total ? total + ' (' + primary + ' primary)' : total === 1 ? '1 primary record' : total + ', all primary']);
      if (e.status !== 'published' && facts.length < 3) facts.push(['Status', 'Under review']);
      return { id: e.id, url: siteBase() + 'events/' + e.id + '.html', title: e.title, when: e.date.display,
        kicker: (theory ? 'Checked against the record' : (!isGood(e) && root.OAClasses && cardKicker(e)) || (typeInfo[e.type.primary] || {}).label || '') + (e.status === 'published' ? '' : ' · Draft'),
        verdict: verdict, verdictColor: e.evidence_strength === 'disproven' ? '#ff8d85' : '#e6c384',
        meta: [e.date.display, e.location.name].filter(Boolean).join(' · '), color: theory ? '#b8bcc8' : (typeInfo[e.type.primary] || {}).color || '#e0a458',
        text: theory && e.theory && e.theory.claim ? 'The claim: ' + e.theory.claim.replace(/([^.!?])$/, '$1.') + (e.evidence_strength === 'disproven' ? ' The available record contradicts it.' : ' The available record does not establish it.') : sec.what_happened || teaser(e),
        facts: facts, sources: sourceNames(e), credit: m && m.credit, place: { lat: e.location.lat, lng: e.location.lng } };
    }
    return { study: study, usRole: usRole, typeColor: typeColor, sourceRef: sourceRef, cited: cited, usRoleHtml: usRoleHtml, linkList: linkList, nowHtml: nowHtml, figureHtml: figureHtml, personCard: personCard, peopleFor: peopleFor, quizHtml: quizHtml, reflectHtml: reflectHtml, learningHtml: learningHtml, bindLearning: bindLearning, saveStudy: saveStudy, storyHead: storyHead, teaser: teaser, siteBase: siteBase, reportUrl: reportUrl, share: share, killedShort: killedShort, eventCardData: eventCardData, storyParts: storyParts, storyHtml: storyHtml, ratedList: ratedList };
  }
  root.OAStory = { CLAIM_LABELS: CLAIM_LABELS, CLAIM_MEANS: CLAIM_MEANS, create: create, CLASS_NOTE: CLASS_NOTE, merge: merge, patch: patch, TYPES: TYPES, COURT_STAGES: COURT_STAGES, NOW_STATUS: NOW_STATUS, THEORY_LEVELS: THEORY_LEVELS, EVIDENCE: EVIDENCE, TIER_NAMES: TIER_NAMES, US_ROLES: US_ROLES, US_ROLE: US_ROLE, typeInfo: typeInfo, evidenceLabel: evidenceLabel, esc: esc, fmt: fmt, isTheory: isTheory, isGood: isGood, killedText: killedText, amountText: amountText, initials: initials, personEvents: personEvents, sourceNames: sourceNames };
})(typeof window !== 'undefined' ? window : globalThis);
