/* Accountability sections on an event page: warning signs ignored, how it was carried out or how the system failed,
   what they said beside what the records show, what happened to those responsible, and what changed afterward.
   Data: the `accountability` object in data/events.json. Rules: docs/evidence-standard.md section 13.
   scripts/build_pages.py writes the same sections as plain HTML for readers without JavaScript: keep the labels in step. */
(function () {
  'use strict';
  // How each person or group ended up. The word is always shown, so the color is never the only signal.
  var OUTCOMES = {
    convicted: ['Convicted', 'held'], fined: ['Fined', 'held'], paid: ['Paid', 'held'], admitted: ['Admitted wrong', 'held'],
    disciplined: ['Disciplined, not tried', 'part'], 'honor-removed': ['Honors removed', 'part'], mixed: ['Mixed', 'part'],
    dismissed: ['Paid, then case dropped', 'part'], moved: ['Moved to another post', 'part'],
    acquitted: ['Acquitted', 'open'], none: ['Never charged', 'free'], promoted: ['Promoted', 'free'], 'no-verdict': ['No verdict', 'open'],
    dropped: ['Charges dismissed', 'open'], overturned: ['Verdict overturned', 'open'], honored: ['Later honored', 'free'],
    pardoned: ['Pardoned', 'free'], immunity: ['Given immunity', 'free'], refused: ['Refused to pay', 'free'],
    sanctioned: ['Under sanctions', 'part'], wanted: ['Arrest warrant issued', 'open'], ordered: ['Ordered to pay', 'held'], compensated: ['Were paid instead', 'free'], released: ['Held, then released', 'free'], uncharged: ['No charges yet', 'free'],
    absentia: ['Sentenced, but had fled', 'open'], toolate: ['Died before a ruling', 'open'], unpunished: ['Not punished', 'free']
  };
  function html(e, cited, esc) {
    var a = e.accountability; if (!a) return { story: '', said: '', end: '' };
    var c = function (t) { return cited(e, t); };
    var when = function (t) { return t ? '<span class="ac-when">' + esc(t) + '</span>' : ''; };
    var section = function (title, intro, body) { return '<h3>' + title + '</h3>' + (intro ? '<div class="ac-intro">' + c(intro) + '</div>' : '') + body; };
    var chain = function (steps, body) {
      return '<ol class="ac-chain">' + steps.map(function (x, i) {
        return '<li><span class="ac-num" aria-hidden="true">' + (i + 1) + '</span><div>' + when(x.when) + '<h4>' + esc(x.name) + '</h4>' + body(x) + '</div></li>';
      }).join('') + '</ol>';
    };
    var part = function (cls, label, text) { return '<div class="' + cls + '"><b>' + label + '</b><span>' + c(text) + '</span></div>'; };
    var out = { story: '', said: '', end: '' };
    if (a.warnings) out.story += section('Warning signs ignored', '', '<ol class="ac-warn">' + a.warnings.map(function (x) {
      return '<li>' + when(x.when) + '<h4>' + esc(x.who) + '</h4><div class="ac-text">' + c(x.text) + '</div><div class="ac-then"><b>What came of it</b><span>' + c(x.then) + '</span></div></li>';
    }).join('') + '</ol>');
    if (a.carried) out.story += section('How it was carried out', a.carried.intro, chain(a.carried.steps, function (x) { return '<div class="ac-text">' + c(x.text) + '</div>'; }));
    if (a.failed) out.story += section(esc(a.failed.title || 'How the system failed'), a.failed.intro, chain(a.failed.steps, function (x) {
      return '<div class="ac-two">' + part('ac-had', 'What they had', x.had) + part('ac-did', 'What they did', x.did) + '</div>';
    }));
    if (a.said) out.said = section('What they said, and what the records show', '', '<ul class="ac-check">' + a.said.map(function (x) {
      return '<li><div class="ac-said"><b>They said</b><span class="ac-quote">' + c(x.said) + '</span><small>' + esc(x.who) + (x.when ? ', ' + esc(x.when) : '') + '</small></div>' + part('ac-record', 'The records show', x.record) + '</li>';
    }).join('') + '</ul>');
    if (a.fates) out.end += section('What happened to those responsible', '', '<ul class="ac-fates">' + a.fates.map(function (x) {
      var o = OUTCOMES[x.outcome];
      return '<li class="is-' + o[1] + '"><div class="ac-who"><h4>' + esc(x.name) + '</h4>' + (x.role ? '<small>' + esc(x.role) + '</small>' : '') + '</div><div><span class="ac-outcome">' + o[0] + '</span><div class="ac-text">' + c(x.text) + '</div></div></li>';
    }).join('') + '</ul>');
    if (a.after) out.end += section('What changed afterward', '',
      '<ol class="ac-after">' + a.after.changed.map(function (x) { return '<li>' + when(x.when) + '<div class="ac-text">' + c(x.text) + '</div></li>'; }).join('') + '</ol>' +
      (a.after.never ? '<div class="ac-never"><b>What was never put right</b>' + a.after.never.map(function (t) { return '<span>' + c(t) + '</span>'; }).join('') + '</div>' : '') +
      (a.after.today ? '<div class="ac-today"><b>Protections today</b><span>' + c(a.after.today) + '</span></div>' : ''));
    return out;
  }
  window.OAAccountability = { html: html, outcomes: OUTCOMES };
})();
