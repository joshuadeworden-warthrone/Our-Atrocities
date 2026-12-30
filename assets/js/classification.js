/* How each record is classified, in five separate fields that never stand in for one another
   (docs/evidence-standard.md section 16). Every label is written once here: [key, English, Spanish].
   Used by the Atlas, the Evidence Vault's filters and record pages, and scripts/check_classification.mjs. */
(function (root) {
  'use strict';
  // What the record is about. This says nothing about blame.
  var SUBJECTS = [
    ['war', 'War or armed conflict', 'Guerra o conflicto armado'],
    ['campaign', 'Military campaign or occupation', 'Campaña militar u ocupación'],
    ['attack', 'Attack or killing', 'Ataque o matanza'],
    ['violence', 'Campaign of mass violence', 'Campaña de violencia masiva'],
    ['policy', 'Law, policy or system', 'Ley, política o sistema'],
    ['institution', 'Institution', 'Institución'],
    ['program', 'Government program or operation', 'Programa u operación del gobierno'],
    ['disaster', 'Disaster or famine', 'Desastre o hambruna'],
    ['investigation', 'Investigation or disclosure', 'Investigación o revelación'],
    ['movement', 'Protest or movement', 'Protesta o movimiento'],
    ['event', 'Political event', 'Acontecimiento político'],
    ['company', 'Company conduct', 'Conducta de una empresa'],
    ['crime', 'Criminal case', 'Caso penal'],
    ['claim', 'Claim under examination', 'Afirmación en examen']
  ];
  // Specific wrongful conduct, each shown with the words of the record behind it.
  var CONDUCT = [
    ['killing', 'Killing of civilians', 'Matanza de civiles'],
    ['prisoners', 'Killing or abuse of prisoners', 'Matanza o abuso de prisioneros'],
    ['execution', 'Executions without fair trial', 'Ejecuciones sin juicio justo'],
    ['torture', 'Torture or abuse of detainees', 'Tortura o abuso de detenidos'],
    ['detention', 'Unjust detention', 'Detención injusta'],
    ['disappearance', 'Enforced disappearance', 'Desaparición forzada'],
    ['hostages', 'Hostage-taking', 'Toma de rehenes'],
    ['sexual', 'Sexual violence', 'Violencia sexual'],
    ['removal', 'Forced removal', 'Expulsión forzada'],
    ['slavery', 'Enslavement or forced labor', 'Esclavitud o trabajo forzado'],
    ['starvation', 'Starvation or denial of food and aid', 'Hambre o negación de alimentos y ayuda'],
    ['restriction', 'Collective restriction of movement, goods or aid', 'Restricción colectiva de movimiento, bienes o ayuda'],
    ['experiment', 'Experiments without consent', 'Experimentos sin consentimiento'],
    ['medical', 'Forced medical treatment', 'Tratamiento médico forzado'],
    ['exposure', 'Toxic or radioactive exposure', 'Exposición tóxica o radiactiva'],
    ['weapons', 'Chemical or biological weapons', 'Armas químicas o biológicas'],
    ['persecution', 'Persecution of a group', 'Persecución de un grupo'],
    ['suppression', 'Suppression of protest, speech or press', 'Represión de la protesta, la expresión o la prensa'],
    ['spying', 'Unlawful spying', 'Espionaje ilegal'],
    ['hiding', 'Concealment or deception', 'Ocultamiento o engaño'],
    ['corruption', 'Fraud, bribery, theft or obstruction', 'Fraude, soborno, robo u obstrucción'],
    ['neglect', 'Dangerous neglect', 'Negligencia peligrosa'],
    ['failure', 'Failure to protect or prevent', 'No proteger o no prevenir'],
    ['destruction', 'Destruction or looting', 'Destrucción o saqueo'],
    ['land', 'Taking of land or sovereignty', 'Apropiación de tierras o soberanía'],
    ['interference', 'Overthrow or undermining of a government', 'Derrocamiento o desestabilización de un gobierno'],
    ['overreach', 'Use of power beyond the law', 'Uso del poder más allá de la ley']
  ];
  // What an identified court or other competent authority decided.
  var LEGAL = [
    ['convicted', 'Court conviction', 'Condena judicial'],
    ['court', 'Court ruling', 'Fallo judicial'],
    ['inquiry', 'Official inquiry finding', 'Conclusión de una investigación oficial'],
    ['charges', 'Charges or warrants, no verdict', 'Cargos u órdenes de arresto, sin veredicto'],
    ['pending', 'Case pending, no ruling', 'Caso pendiente, sin fallo'],
    ['overturned', 'Conviction overturned', 'Condena anulada'],
    ['pardoned', 'Pardoned or amnestied', 'Indultado o amnistiado'],
    ['dismissed', 'Case dismissed', 'Caso desestimado'],
    ['dropped', 'No conviction or charges', 'Sin condena ni cargos'],
    ['settled', 'Settled', 'Acuerdo extrajudicial'],
    ['nofinding', 'Court made no finding', 'El tribunal no llegó a una conclusión']
  ];
  var NO_LEGAL = 'No court finding recorded here';
  function names(list) { var o = {}; list.forEach(function (x) { o[x[0]] = x[1]; }); return o; }
  var subjectNames = names(SUBJECTS), conductNames = names(CONDUCT), legalNames = names(LEGAL);
  function of(e) { return e.classification || {}; }
  function subject(e) { return subjectNames[of(e).subject] || ''; }
  // A record that is only an allegation, or an act of humanity, has a subject type and no findings to list.
  function detailed(e) { var c = of(e); return !!c.subject && c.subject !== 'claim' && e.kind !== 'positive' && e.kind !== 'good'; }
  function conduct(e, alleged) { return (of(e).misconduct || []).filter(function (m) { return !!m.alleged === !!alleged; }); }
  function unique(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function conductList(e, alleged) { return unique(conduct(e, alleged).map(function (m) { return conductNames[m.kind]; })); }
  function legalList(e) { var l = unique((of(e).legal || []).map(function (x) { return legalNames[x.status]; })); return l.length ? l : [NO_LEGAL]; }
  function editorial(e) { return e.status === 'published' ? 'Published' : e.status === 'draft' ? 'Draft' : 'Under review'; }

  function html(e, esc) {
    if (!detailed(e)) return '';
    var c = of(e), quote = function (q) { return '<q>' + esc(q) + '</q>'; };
    var row = function (name, body) { return '<div><dt>' + name + '</dt><dd>' + body + '</dd></div>'; };
    var list = function (items) { return '<ul>' + items.join('') + '</ul>'; };
    var acts = function (alleged) { return list(conduct(e, alleged).map(function (m) { return '<li><b>' + esc(conductNames[m.kind]) + '</b>' + quote(m.quote) + '</li>'; })); };
    var h = '<h3>How this record is classified</h3><p class="notes">Five separate questions. An answer to one is never an answer to another. Words in quotation marks come from this record.</p><dl class="oa-classes">';
    h += row('Subject type', '<b>' + esc(subject(e)) + '</b>');
    h += row('Documented misconduct', conduct(e).length ? acts(false) : '<p>None listed for this subject.</p>');
    if (conduct(e, true).length) h += row('Alleged, not established', acts(true));
    h += row('Historical interpretation', (c.interpretation || []).length ? list(c.interpretation.map(function (x) { return '<li><b>' + esc(x.by) + '</b>' + quote(x.quote) + '</li>'; })) : '<p>No historian’s characterization is listed here yet.</p>');
    h += row('Legal status', (c.legal || []).length ? list(c.legal.map(function (x) { return '<li><b>' + esc(legalNames[x.status]) + '</b><small>' + esc(x.by) + '</small>' + quote(x.quote) + '</li>'; })) : '<p><b>' + NO_LEGAL + '</b></p><p>This does not mean that nobody was responsible.</p>');
    h += row('Editorial status', '<b>' + editorial(e) + '</b>');
    return h + '</dl>';
  }
  root.OAClasses = { SUBJECTS: SUBJECTS, CONDUCT: CONDUCT, LEGAL: LEGAL, NO_LEGAL: NO_LEGAL, of: of, subject: subject, detailed: detailed, conduct: conduct, conductList: conductList, legalList: legalList, editorial: editorial, html: html };
})(typeof window !== 'undefined' ? window : globalThis);
