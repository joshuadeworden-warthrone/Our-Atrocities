// The Evidence Lens: what stands behind the moment on the screen, beside the film and not instead of it. It shows what the picture is and who made it, whether the sentence being spoken has a source,
// every claim of the scene with the case for and against, and the ways on from there. It follows the film until the visitor picks a claim, and starts following again with the next scene.
export const SORTS = {
  fact: ['Established', 'Establecido', 'The finds show this, and nobody has published a serious case against it.', 'Los hallazgos lo muestran y nadie ha publicado un argumento serio en contra.'],
  reading: ['Interpretation', 'Interpretación', 'A reading of the finds that most who studied them accept. It goes a step beyond what was dug up.', 'Una lectura de los hallazgos que acepta la mayoría de quienes los estudiaron. Va un paso más allá de lo excavado.'],
  contested: ['Contested', 'En disputa', 'Researchers disagree, and the finds do not decide between them.', 'Los investigadores no están de acuerdo y los hallazgos no lo deciden.'],
  unsupported: ['Not supported', 'Sin respaldo', 'This was widely repeated. When the evidence was checked, it did not hold.', 'Se repitió mucho. Al comprobar las pruebas, no se sostuvo.'],
};
export function lens(box, { film, base, lang, tr, esc, strength, facts, kinds, saved, save, theia }) {
  let scene = null, picked = null, spoken = null, seen = '', about = 'claims';
  const l = lang(), src = k => { const s = film.sources[k]; return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> <span>${s.author ? esc(s.author) + '. ' : ''}${esc(s.publisher)}${s.year ? ', ' + s.year : ''}</span></li>`; };
  const list = ids => { const first = ids.filter(k => film.sources[k].primary), more = ids.filter(k => !film.sources[k].primary); return (first.length ? `<h4>${tr('From those who dug it up or measured it', 'De quienes lo excavaron o lo midieron')}</h4><ul class="mu-src">${first.map(src).join('')}</ul>` : '') + (more.length ? `<h4>${tr('Other sources', 'Otras fuentes')}</h4><ul class="mu-src">${more.map(src).join('')}</ul>` : ''); };
  const badge = c => `<b class="mu-sort is-${c.sort}">${SORTS[c.sort][l === 'es' ? 1 : 0]}</b>`;
  function claims() {
    const own = scene.data.claims, c = picked ?? spoken ?? own[0], n = own.indexOf(c); if (!c) return `<p class="mu-small">${tr('This scene makes no claim of its own.', 'Esta escena no hace afirmaciones propias.')}</p>`;
    const kept = saved(scene.id, n, c);
    return (own.length > 1 ? `<div class="mu-picks" role="group" aria-label="${tr('Claims in this scene', 'Afirmaciones de esta escena')}">${own.map((x, i) => `<button type="button" data-claim="${i}" aria-pressed="${x === c}">${badge(x)}<span>${esc(x.text[l])}</span></button>`).join('')}</div>` : '')
      + `<article class="mu-case">${badge(c)}<h3>${esc(c.text[l])}</h3><p class="mu-small">${SORTS[c.sort][l === 'es' ? 3 : 2]}</p><p class="mu-strength is-${c.strength}">${strength[c.strength]}</p>
      <h4>${tr('What supports it', 'Qué la respalda')}</h4><p>${esc(c.evidence[l])}</p><h4>${tr('What limits it, or speaks against it', 'Qué la limita o la contradice')}</h4><p>${esc(c.other[l])}</p>${list(c.src)}
      <p class="mu-row"><button type="button" class="btn" data-save="${n}" aria-pressed="${kept}">${kept ? tr('Saved in your workspace ✓', 'Guardada en tu espacio ✓') : tr('Save to my workspace', 'Guardar en mi espacio')}</button><a class="btn" href="${theia(c)}">${tr('Ask Theia', 'Preguntar a Theia')}</a></p></article>`;
  }
  const own = line => line.src.length ? `<ul class="mu-src">${line.src.map(src).join('')}</ul>` : `<p class="mu-small">${tr('Our own words: a question or a comment, not a finding.', 'Palabras nuestras: una pregunta o un comentario, no un hallazgo.')}</p>`;
  const picture = f => `<b class="mu-is is-${f.kind}">${kinds[f.kind]}</b> ${esc(f.alt)} <span class="mu-small">${f.credit}${f.src?.length ? '. ' + tr('Drawn from: ', 'Basado en: ') + f.src.map(k => `<a href="${esc(film.sources[k].url)}" target="_blank" rel="noopener">${esc(film.sources[k].publisher)}</a>`).join(', ') : ''}</span>${f.guess ? `<br><span class="mu-guess"><b>${tr('What we had to imagine:', 'Lo que tuvimos que imaginar:')}</b> ${esc(f.guess)}</span>` : ''}`;
  const choice = () => `<div class="mu-about-what" role="group" aria-label="${tr('Show', 'Mostrar')}">${[['claims', tr('Claims', 'Afirmaciones')], ['sources', tr('Sources', 'Fuentes')]].map(([k, t]) => `<button type="button" data-about="${k}" aria-pressed="${about === k}">${t}</button>`).join('')}</div>`;
  function sources() {  // everything one scene rests on: each sentence, each picture
    const d = scene.data, once = []; for (const s of d.shots) { const f = facts(s); if (!once.some(x => x.alt === f.alt)) once.push(f); }
    box.querySelector('.mu-lens-body').innerHTML = `${choice()}<section><h2>${esc(d.title[l])}</h2><h4>${tr('What is said, and where it comes from', 'Lo que se dice y de dónde viene')}</h4><ol class="mu-said">${d.lines.map((x, n) => `<li data-line="${n}"><button type="button" class="mu-link" data-go="${esc(d.id)}.${n}">${esc(x[l])}</button>${own(x)}</li>`).join('')}</ol></section>
      <section><h4>${tr('What is shown', 'Lo que se muestra')}</h4><ul class="mu-shown">${once.map(f => `<li>${picture(f)}</li>`).join('')}</ul></section><section><h4>${tr('Go deeper', 'Para profundizar')}</h4><p>${esc(d.deeper[l])}</p>${d.deeperSrc.length ? `<ul class="mu-src">${d.deeperSrc.map(src).join('')}</ul>` : ''}</section>`; seen = '';
  }
  function draw() {
    if (about === 'sources') return sources();
    const d = scene.data, shown = film.objects.filter(o => o.scene === d.id), top = box.scrollTop;
    box.querySelector('.mu-lens-body').innerHTML = `${choice()}<section><h2>${esc(d.title[l])}</h2>${d.when ? `<p class="mu-small">${esc(d.when.text[l])}${film.regions?.[d.region] ? ' · ' + esc(film.regions[d.region][l]) : ''}</p>` : ''}${claims()}</section>
      <section class="mu-lens-now"><h4>${tr('The sentence being spoken', 'La frase que se oye')}</h4><p data-said></p></section><section><h4>${tr('The picture on the screen', 'La imagen en pantalla')}</h4><p data-shown></p></section>
      ${shown.length ? `<section><h4>${tr('Look closer', 'Mirar de cerca')}</h4><ul class="mu-lens-things">${shown.map(o => { const p = film.pictures[o.img]; return `<li><button type="button" data-object="${esc(o.id)}"${o.sensitive ? ' class="is-sensitive"' : ''}><img src="${base + p.files[p.files.length - 1][0]}" alt="" loading="lazy"><span>${esc(o.title[l])}</span></button></li>`; }).join('')}</ul></section>` : ''}
      <section><h4>${tr('Go on in the archive', 'Seguir en el archivo')}</h4><ul class="mu-src">${d.related.map(r => `<li><a href="${base + esc(r[0])}">${esc(r[l === 'es' ? 2 : 1])}</a></li>`).join('')}<li><a href="${base}index.html">${tr('The Evidence Vault', 'La Bóveda de pruebas')}</a></li><li><a href="${base}workspace.html#investigations">${tr('What you saved, in the Research Workspace', 'Lo que guardaste, en el Espacio de investigación')}</a></li></ul></section>`;
    box.scrollTop = top; seen = '';
  }
  function follow(m, claim, shot) {  // called for every picture; writes only what changed
    if (box.hidden) return; const fresh = scene?.id !== m.scene.id, n = Math.floor(m.at);
    if (fresh) { scene = m.scene; picked = null; spoken = claim; draw(); box.scrollTop = 0; } else if (claim !== spoken) { spoken = claim; if (!picked && about === 'claims') draw(); }
    const key = n + ' ' + (shot ? shot.at + shot.type : ''); if (key === seen) return; seen = key;
    if (about === 'sources') { box.querySelectorAll('[data-line]').forEach(x => { const on = +x.dataset.line === n; x.classList.toggle('is-said', on); if (on) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }); return; }
    const line = scene.data.lines[Math.min(n, scene.data.lines.length - 1)], f = shot && facts(shot);
    box.querySelector('[data-said]').innerHTML = `“${esc(line[l])}” <span class="mu-small">${line.src.length ? tr('Source: ', 'Fuente: ') + line.src.map(k => `<a href="${esc(film.sources[k].url)}" target="_blank" rel="noopener">${esc(film.sources[k].publisher)}</a>`).join(', ') : tr('Our own words: a question or a comment, not a finding.', 'Palabras nuestras: una pregunta o un comentario, no un hallazgo.')}</span>`;
    if (f) box.querySelector('[data-shown]').innerHTML = picture(f);
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-claim],[data-save],[data-about]'); if (!b) return; if (b.dataset.about) { about = b.dataset.about; draw(); box.scrollTop = 0; box.querySelector(`[data-about=${about}]`).focus(); return box.dispatchEvent(new CustomEvent('mu-redraw', { bubbles: true })); } const own = scene.data.claims;
    if (b.dataset.claim) { picked = own[+b.dataset.claim]; draw(); box.querySelector(`[data-claim="${b.dataset.claim}"]`)?.focus(); } else { save(scene.id, +b.dataset.save, own[+b.dataset.save]); draw(); box.querySelector('[data-save]')?.focus(); }
    box.dispatchEvent(new CustomEvent('mu-redraw', { bubbles: true }));
  });
  return { follow, get about() { return about; }, turn(to) { if (about === to) return; about = to; if (scene) draw(); }, pick(id, n) { about = 'claims'; const s = film.scenes.find(x => x.id === id); if (s && scene?.id === id) { picked = s.claims[n]; draw(); } }, get claim() { return picked; } };
}
