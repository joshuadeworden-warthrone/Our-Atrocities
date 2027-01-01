/* Names, colors and icons for each kind of entry, and what each kind of connection means.
   Shared by the whole-archive map, the topic webs and the small webs on event pages. The keys are checked in scripts/build_web.py. */
(function () {
  'use strict';
  var colours = { event: '#e0857a', person: '#f3e6cb', government: '#e0b45f', military: '#b9a37c', organization: '#8fb8dd', corporation: '#c39ddb', movement: '#e59f5d', law: '#93c7a0', investigation: '#74cdc4', outcome: '#c9dc8b', unknown: '#aab4c2' };
  var names = { event: 'Event', person: 'Person', government: 'Government', military: 'Military', organization: 'Organization', corporation: 'Company', movement: 'Movement or group', law: 'Law or decision', investigation: 'Investigation or court', outcome: 'Outcome or redress', unknown: 'Still unknown' };
  var shapes = {
    war: '<path d="M5 4l13 13M19 4L6 17M15.5 19.5l4-4M8.5 19.5l-4-4"/>',
    event: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2"/>',
    person: '<circle cx="12" cy="8.3" r="4"/><path d="M4.5 20.5c.8-4.3 3.7-6.3 7.5-6.3s6.7 2 7.5 6.3"/>',
    government: '<path d="M3.5 9.5L12 4l8.5 5.5zM6 10v7M10 10v7M14 10v7M18 10v7M3.5 20h17"/>',
    military: '<path d="M12 3.5l7 2.700v5.300c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6.200z"/><path d="M8.5 13l3.5-3 3.5 3"/>',
    organization: '<circle cx="12" cy="5.5" r="2.3"/><circle cx="5.5" cy="18" r="2.3"/><circle cx="18.5" cy="18" r="2.3"/><path d="M11 7.600L6.6 15.900M13 7.600l4.4 8.300M7.8 18h8.4"/>',
    corporation: '<path d="M5 20.5V4.5h9v16M14 9.5h5v11M3 20.5h18M8 8h3M8 12h3M8 16h3"/>',
    movement: '<path d="M6 21V4M6 5c4-2 7 2 12 0v8.5c-5 2-8-2-12 0"/>',
    law: '<path d="M6 3.5h9l3.5 3.5v13.5H6zM9 10h6.5M9 13.5h6.5M9 17h4"/>',
    investigation: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
    outcome: '<path d="M4 12.5l5.5 5.5L20 6.5"/>',
    unknown: '<path d="M8.2 9.2a3.9 3.9 0 1 1 5.6 3.5c-1.2.7-1.8 1.4-1.8 2.9M12 19.2v.1"/>'
  };
  // Name, meaning, what it does not show, color. The first eight are the editor's own definitions. The last two are for what those eight cannot say:
  // that a court, an inquiry or a record names someone as responsible, and that someone was hurt.
  var means = {
    directed: ['Directed', 'Exercised documented authority', 'It does not show what they knew beyond the words quoted here.', '#e8b84f'],
    authorized: ['Authorized', 'Approved a documented decision', 'It does not show that they knew or wanted everything that followed.', '#e39a62'],
    funded: ['Funded', 'Provided documented financial support', 'It does not show that they ordered, knew about or agreed with how the money was used.', '#93c97f'],
    investigated: ['Investigated', 'Examined through an official inquiry', 'Being examined is not a finding of guilt. The quote says what was found.', '#74cdc4'],
    exposed: ['Exposed', 'Publicly disclosed documented wrongdoing', 'Making something public does not mean they took part in it.', '#8fc3ee'],
    opposed: ['Opposed', 'Resisted or challenged an action', 'It does not say whether they were right, or whether they succeeded.', '#c0a5ea'],
    alleged: ['Alleged', 'Claimed but not established', 'No court or inquiry has settled it. Treat it as a claim.', '#e6e2d6'],
    related: ['Related', 'Shares historical context without implying responsibility', 'It does not show guilt, cooperation or cause.', '#8d99a8'],
    responsible: ['Named responsible', 'Named as responsible by a court, an inquiry or the record', 'It goes no further than the source does. Read the quote for who said so.', '#e58a7f'],
    harmed: ['Harmed or targeted', 'Hurt, or singled out as a target, according to the record', 'It says nothing about anything they did.', '#f3e6cb']
  };
  var proof = {
    record: ['Official record', 'A ruling, an official finding or an original document'], reported: ['Reported', 'Reporting, history writing or testimony'],
    listed: ['Listed on the record', 'The record names them, and lists its sources together'], alleged: ['Alleged', 'An accusation that has not been decided'], grouping: ['Our own grouping', 'One record filed inside a larger one. Not a historical claim']
  };
  var safe = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function span(y) { return y[0] === y[1] ? String(y[0]) : y[0] + ' to ' + y[1]; }
  function chip(k) { return '<span class="web-mean" style="--m:' + means[k][3] + '"><i class="is-' + k + '" aria-hidden="true"></i>' + means[k][0] + '</span>'; }
  // The answer to "Why are these connected?". o: means, who (the entry the meaning describes), says (HTML), proof, y, about (the years are the event's).
  function why(o) {
    var m = means[o.means], p = proof[o.proof];
    return '<dl class="web-why"><div><dt>What it means</dt><dd>' + chip(o.means) + ' ' + m[1] + '.' + (o.who && o.means !== 'related' ? ' <span>This describes ' + safe(o.who) + '.</span>' : '') + '</dd></div>' +
      '<div><dt>When</dt><dd>' + (!o.y ? 'The quoted words give no year for this connection.' : o.about ? span(o.y) + ' <span>These are the years of the event. No source here dates the connection itself.</span>' : span(o.y) + ' <span>From the quoted words.</span>') + '</dd></div>' +
      (p ? '<div><dt>How strong</dt><dd>' + p[0] + '. <span>' + p[1] + '.</span></dd></div>' : '') +
      '<div><dt>What it does not show</dt><dd>' + m[2] + '</dd></div></dl>';
  }
  window.OAWebKinds = { means: means, proof: proof, chip: chip, why: why, span: span, names: names, colours: colours, glyph: function (kind) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (shapes[kind] || shapes.event) + '</svg>'; } };
})();
