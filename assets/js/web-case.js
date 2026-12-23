/* Pages for a web about living people: "What a mention means", "How the system failed" and "Survivors first".
   topic-webs.js hands over its tools through OAWebCase.start(kit). scripts/build_web.py checks every quote and every label. */
(function () {
  'use strict';
  var kit, esc, page;
  // Strongest first. Each label says what it means and what it does not. The keys are checked in scripts/build_web.py.
  var MEANS = {
    convicted: ['Convicted', 'A court found them guilty.', 'It says nothing about anyone else who knew them.'],
    finding: ['Official finding', 'A court, a regulator or an official review made a finding about what they did.', 'It is not a criminal conviction.'],
    charged: ['Charged, never tried', 'Prosecutors or a judge brought charges, but there was no trial.', 'A charge is not proof of guilt.'],
    investigated: ['Under investigation', 'Police have said they are looking into them.', 'No charge has been brought.'],
    settled: ['Settled a lawsuit', 'They agreed to pay to end a lawsuit.', 'A settlement is not a finding of guilt.'],
    testified: ['Questioned under oath', 'They answered questions for an official inquiry.', 'Being questioned is not an accusation.'],
    business: ['Paid him', 'Records show that they paid him.', 'It does not show that they knew about his crimes.'],
    survivor: ['Survivor who chose to speak', 'They told their story in public under their own name.', 'Nobody else who was harmed is named here.']
  };
  var ONLY = [
    ['A flight log', 'Someone wrote down that this person was on a plane.', 'Not why they flew, or what they knew.'],
    ['A contact book', 'He had their name or number.', 'Not that they ever met.'],
    ['A photo', 'They were in the same place once.', 'Not what happened before or after.'],
    ['An email', 'Someone wrote to them, or about them.', 'Not that what it says is true.'],
    ['A tip', 'Someone told the police something.', 'Not that anyone checked it.']
  ];
  function link(web, id, text) { return id ? '<a class="tr-back" href="#web=' + web.id + '&amp;point=' + encodeURIComponent(id) + '">' + text + '</a>' : ''; }
  function proof(ev, label) { return '<details><summary>' + label + '</summary>' + kit.evidence(ev) + '</details>'; }
  function fill(html) { page.hidden = false; page.innerHTML = html; }

  function short(is) { return is === 'survivor' ? 'Survivor' : MEANS[is][0]; }
  function badge(web, s) { // on the panel of a person or company
    var m = MEANS[s.is];
    return '<div class="cs-badge is-' + s.is + '"><b>' + m[0] + '</b><p>' + esc(s.says) + '</p><small>' + m[2] + ' <a href="#web=' + web.id + '&amp;mention=1">What a mention means</a></small></div>';
  }

  /* ---------- what a mention means ---------- */
  function mentions(web) {
    var by = {}; Object.keys(MEANS).forEach(function (k) { by[k] = []; });
    web.mentions.forEach(function (m) { by[m.is].push(m); });
    Object.keys(web.points).forEach(function (id) { var p = web.points[id]; if (p.standing) by[p.standing.is].push({ name: p.name, says: p.standing.says, ev: p.standing.ev, id: id }); });
    fill('<div class="cs-head"><h2>What a mention means</h2><p>A name in the files can mean many things. This is what each one means here, from the strongest to the weakest.</p></div><ol class="cs-ladder">' +
      Object.keys(MEANS).filter(function (k) { return k !== 'survivor' && by[k].length; }).map(function (k) {
        var m = MEANS[k]; return '<li class="is-' + k + '"><div><h3>' + m[0] + '</h3><p>' + m[1] + '</p><p class="cs-not">' + m[2] + '</p></div><ul>' + by[k].map(function (x) { return '<li><b>' + esc(x.name) + '</b><p>' + esc(x.says) + '</p>' + proof(x.ev, 'Read the evidence') + link(web, x.id, 'See it in the web') + '</li>'; }).join('') + '</ul></li>';
      }).join('') + '<li class="is-named"><div><h3>Only named in the files</h3><p>The name appears somewhere in millions of pages.</p><p class="cs-not">Nobody is shown in this web for this reason alone.</p></div><dl>' + ONLY.map(function (o) { return '<div><dt>' + o[0] + '</dt><dd>' + o[1] + '</dd><dd class="cs-not">' + o[2] + '</dd></div>'; }).join('') + '</dl></li></ol>' +
      '<p class="tr-note">Survivors are not on this list. ' + (web.paths || []).filter(function (p) { return p.kind === 'voices'; }).map(function (p) { return '<a href="#web=' + web.id + '&amp;path=' + p.id + '">Read their own words</a>.'; }).join('') + '</p>');
  }

  /* ---------- how the system failed ---------- */
  function years(n) { return n + (n === 1 ? ' year' : ' years'); }
  function failed(web, path) {
    var s = path.steps, from = s[0].year, to = s[s.length - 1].year;
    fill('<div class="cs-head"><h2>' + esc(path.title) + '</h2><p>' + esc(path.intro) + '</p></div>' +
      '<nav class="cs-strip" aria-label="Jump to a failure"><i></i>' + s.map(function (x, i) { return '<button type="button" data-case="' + i + '" data-at="' + (x.year - from) / (to - from) + '" aria-label="' + esc(x.year + ', ' + x.name) + '" title="' + esc(x.year + ', ' + x.name) + '">' + (i + 1) + '</button>'; }).join('') + '<span class="is-from">' + from + '</span><span class="is-to">' + to + '</span></nav>' +
      '<ol class="cs-chain">' + s.map(function (x, i) {
        var gap = i ? x.year - s[i - 1].year : 0;
        return (gap > 1 ? '<li class="cs-gap" aria-label="' + years(gap) + ' pass"><span>' + years(gap) + ' pass</span></li>' : '') + '<li class="cs-fail" id="case-' + i + '" tabindex="-1"><span class="cs-year">' + esc(x.when) + '</span><span class="cs-num" aria-hidden="true">' + (i + 1) + '</span><article><h3>' + esc(x.name) + '</h3><div class="cs-two"><div><h4>What they had</h4><p>' + esc(x.had) + '</p></div><div class="is-did"><h4>What happened</h4><p>' + esc(x.did) + '</p></div></div>' + kit.proofLine(x.proof) + proof(x.ev, 'Read the evidence') + (x.answer ? '<div class="cs-answer"><b>Their answer</b><p>' + esc(x.answer.says) + '</p>' + proof(x.answer.ev, 'Where they said it') + '</div>' : '') + link(web, x.point, 'See it in the web') + '</article></li>';
      }).join('') + '</ol><p class="tr-note">Each step rests on its own evidence. That one failure came after another does not show that people planned them together.</p>');
    strip();
  }
  function strip() { // place the numbers by year, and keep those of the same year from covering each other
    var nav = page.querySelector('.cs-strip'); if (!nav) return; var all = [].slice.call(nav.querySelectorAll('button')), W = nav.clientWidth - 34, need = Math.min(38, W / (all.length - 1)), x = all.map(function (b) { return +b.dataset.at * W; });
    for (var i = 1; i < x.length; i++) x[i] = Math.max(x[i], x[i - 1] + need);
    x[x.length - 1] = Math.min(W, x[x.length - 1]); for (i = x.length - 2; i >= 0; i--) x[i] = Math.min(x[i], x[i + 1] - need);
    all.forEach(function (b, n) { b.style.left = x[n] + 'px'; });
  }

  /* ---------- survivors first ---------- */
  function rest(r) { // how many people are not named here, and who counted them
    return r ? '<p>' + esc(r.says) + '</p><h4>Who counted, and what they counted</h4><ul class="cs-counts">' + r.counts.map(function (c) { return '<li><b>' + esc(c.figure) + '</b><div><strong>' + esc(c.who) + '</strong><p>' + esc(c.what) + '</p>' + proof(c.ev, 'Read the evidence') + '</div></li>'; }).join('') + '</ul>' : '';
  }
  function voices(web, path) {
    fill('<div class="cs-head"><h2>' + esc(path.title) + '</h2><p>' + esc(path.intro) + '</p></div>' +
      '<section class="cs-safe"><h3>How this site protects survivors</h3><ul><li>We name only people who chose to speak in public under their own name.</li><li>Everyone else stays unnamed, even if a government release or another site exposed them.</li><li>We show no photos of survivors, and no details that could help someone find them.</li><li>If you find a survivor’s name in the files, please do not share it.</li></ul></section>' +
      '<ol class="cs-voices">' + path.steps.map(function (x) { return '<li><span class="cs-year">' + esc(x.when) + '</span><div><h3>' + esc(x.name) + '</h3>' + (x.words ? '<blockquote>' + esc(x.words.says) + '</blockquote>' : '') + '<p>' + esc(x.says) + '</p>' + proof(x.words ? x.words.ev.concat(x.ev) : x.ev, 'Read the evidence') + link(web, x.point, 'See it in the web') + '</div></li>'; }).join('') +
      '<li class="cs-rest"><span class="cs-year">Unnamed</span><div><h3>Everyone else</h3>' + (path.rest ? '<p class="cs-rest-n">' + esc(path.rest.figure) + '</p>' : '') + '<p>Most survivors have never been named, and many never want to be. They do not owe anyone their story.</p>' + rest(path.rest) + '</div></li></ol>' +
      '<section class="cs-help"><h3>If this is close to home</h3><p>In the United States, the National Sexual Assault Hotline is free and open day and night: call <a href="tel:18006564673">800-656-4673</a>, text HOPE to 64673, or <a href="https://rainn.org/help-and-healing/hotline/" target="_blank" rel="noopener">chat online</a>. You do not have to give your name.</p></section>');
  }

  function path(web, p) { if (p.kind === 'failed') failed(web, p); else voices(web, p); }
  function start(k) {
    kit = k; esc = k.esc; page = document.getElementById('tw-page');
    page.addEventListener('click', function (e) { var b = e.target.closest('[data-case]'); if (!b) return; var li = document.getElementById('case-' + b.dataset.case); li.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); li.focus({ preventScroll: true }); });
    window.addEventListener('resize', strip);
  }
  window.OAWebCase = { start: start, path: path, mentions: mentions, badge: badge, short: short };
})();
