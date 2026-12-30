// One object, close up: move, zoom and turn the photograph, and read what is marked on it. Everything the pointer does can be done with the buttons and the keyboard.
import { clamp } from './timeline.js';

export function viewer({ film, base, lang, tr, esc, open }) {
  const box = document.createElement('dialog'); box.className = 'mu-viewer'; box.setAttribute('aria-labelledby', 'mu-view-h'); document.body.append(box);
  let x = 0, y = 0, z = 1, turn = 0, W = 1, H = 1, fit = 1, pic, img, spots, table, item;
  const kinds = { object: tr('Photograph of the original object', 'Fotografía del objeto original'), site: tr('Photograph of the place', 'Fotografía del lugar'), replica: tr('Photograph of a replica', 'Fotografía de una réplica') };
  const lay = () => {
    const w = pic[1] * fit * z, h = pic[2] * fit * z, flip = turn % 180, a = flip ? h : w, b = flip ? w : h;
    x = clamp(x, -Math.max(0, (a - W) / 2 + 40), Math.max(0, (a - W) / 2 + 40)); y = clamp(y, -Math.max(0, (b - H) / 2 + 40), Math.max(0, (b - H) / 2 + 40));
    img.style.cssText = `width:${w}px;height:${h}px;transform:translate(${W / 2 + x - w / 2}px,${H / 2 + y - h / 2}px) rotate(${turn}deg)`;
    const r = turn * Math.PI / 180, c = Math.round(Math.cos(r)), s = Math.round(Math.sin(r));
    spots.forEach(({ d, s: p }) => { const u = (p.x - .5) * w, v = (p.y - .5) * h; d.style.transform = `translate(${W / 2 + x + u * c - v * s}px,${H / 2 + y + u * s + v * c}px)`; });
    box.querySelector('[data-zoom]').textContent = Math.round(z * 100) + '%'; ruled(w);
  };
  // A bar of a round length, for objects whose picture has been measured (item.scale: centimeters across the whole picture)
  const ruled = w => { const r = box.querySelector('.mu-measure'); if (!r) return; const px = w / item.scale, cm = [20, 10, 5, 2, 1, .5, .2, .1].find(c => c * px <= Math.min(180, W * .4)) || .1; r.style.width = cm * px + 'px'; r.textContent = cm >= 1 ? cm + ' cm' : cm * 10 + ' mm'; };
  const most = () => Math.max(6, 3 / fit), zoom = (k, px = W / 2, py = H / 2) => { const n = clamp(z * k, 1, most()), f = n / z; x = (x - (px - W / 2)) * f + (px - W / 2); y = (y - (py - H / 2)) * f + (py - H / 2); z = n; lay(); };
  const measure = () => { W = table.clientWidth; H = table.clientHeight; const flip = turn % 180; fit = Math.min(W / (flip ? pic[2] : pic[1]), H / (flip ? pic[1] : pic[2])) * .94; lay(); };
  const show = id => {
    item = film.objects.find(o => o.id === id); if (!item) return false;
    const p = film.pictures[item.img], l = lang(), i = film.objects.indexOf(item), next = film.objects[(i + 1) % film.objects.length], prev = film.objects[(i + film.objects.length - 1) % film.objects.length];
    const names = { age: tr('Age', 'Antigüedad'), made: tr('Made of', 'Material'), size: tr('Size', 'Tamaño'), found: tr('Found', 'Hallazgo'), now: tr('Now', 'Hoy') };
    const past = { found: tr('How it was found', 'Cómo se encontró'), kept: tr('What happened to it since', 'Qué le ha pasado desde entonces') }, scene = film.scenes.find(s => s.id === item.scene);
    pic = p.files[0]; x = y = turn = 0; z = 1;
    box.innerHTML = `<div class="mu-table" tabindex="0" role="group" aria-label="${tr('Picture. Arrow keys move it, plus and minus change its size, R turns it', 'Imagen. Las flechas la mueven, más y menos cambian su tamaño, R la gira')}"><img alt="${esc(p.alt[l])}" draggable="false" src="${base + pic[0]}">${item.spots.map((s, n) => `<button type="button" class="mu-spot" data-spot="${n}" aria-label="${esc(s.text[l])}"><span>${n + 1}</span></button>`).join('')}${item.scale ? '<span class="mu-measure"></span>' : ''}</div>
      <div class="mu-tools"><button type="button" data-do="out" aria-label="${tr('Smaller', 'Más pequeña')}">−</button><span data-zoom role="status"></span><button type="button" data-do="in" aria-label="${tr('Larger', 'Más grande')}">+</button><button type="button" data-do="turn">${tr('Turn', 'Girar')}</button><button type="button" data-do="reset">${tr('Whole picture', 'Imagen completa')}</button>${item.spots.length ? `<button type="button" data-do="notes" aria-pressed="true">${tr('Notes', 'Notas')}</button>` : ''}</div>
      <div class="mu-about"><p class="mu-kind">${kinds[p.kind]}</p><h2 id="mu-view-h">${esc(item.title[l])}</h2>${item.sensitive ? `<p class="mu-careful">${tr('This is a picture of human remains.', 'Esta es una imagen de restos humanos.')}</p>` : ''}
        <dl>${item.facts.map(f => `<div><dt>${names[f.k]}</dt><dd>${esc(f.v[l])}</dd></div>`).join('')}</dl><p>${esc(item.text[l])}</p>
        ${item.spots.length ? `<h3>${tr('On the picture', 'En la imagen')}</h3><ol>${item.spots.map((s, n) => `<li><button type="button" class="mu-link" data-spot="${n}">${esc(s.text[l])}</button></li>`).join('')}</ol>` : ''}
        ${(item.history || []).map(h => `<h3>${past[h.k]}</h3><p>${esc(h.v[l])} <span class="mu-small">${h.src.map(k => `<a href="${esc(film.sources[k].url)}" target="_blank" rel="noopener">${esc(film.sources[k].publisher)}</a>`).join(', ')}</span></p>`).join('')}
        ${item.history?.some(h => h.k === 'found') ? '' : `<h3>${past.found}</h3><p class="mu-small">${tr('We have not yet confirmed the story of its discovery in a source we trust, so we do not tell it.', 'Aún no hemos confirmado la historia de su hallazgo en una fuente fiable, así que no la contamos.')}</p>`}
        <h3>${tr('In the film', 'En la película')}</h3><p>${esc(scene.purpose[l])}</p>${scene.claims.length ? `<ul>${scene.claims.map((c, n) => `<li><button type="button" class="mu-link" data-claim-of="${n}">${esc(c.text[l])}</button></li>`).join('')}</ul>` : ''}
        <h3>${tr('Sources', 'Fuentes')}</h3><ul>${item.src.map(k => film.sources[k]).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>, ${esc(s.publisher)}</li>`).join('')}</ul>
        <p class="mu-credit">${tr('Photograph', 'Fotografía')}: <a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.credit)}</a>, ${esc(p.license)}</p>
        <p class="mu-row"><button type="button" class="btn" data-do="film">${tr('See it in the film', 'Verlo en la película')}</button></p>
        <p class="mu-row"><button type="button" class="mu-link" data-do="prev">← ${esc(prev.title[l])}</button><button type="button" class="mu-link" data-do="next">${esc(next.title[l])} →</button></p></div>
      <button type="button" class="mu-close" data-do="close" aria-label="${tr('Close', 'Cerrar')}">×</button>`;
    table = box.querySelector('.mu-table'); img = table.querySelector('img'); spots = [...table.querySelectorAll('.mu-spot')].map((d, n) => ({ d, s: item.spots[n] }));
    if (!box.open) box.showModal(); measure(); table.focus({ preventScroll: true });
    const held = new Map();
    table.addEventListener('dblclick', e => { if (e.target.closest('.mu-spot')) return; const r = table.getBoundingClientRect(); z > 1.05 ? act.reset() : zoom(3, e.clientX - r.left, e.clientY - r.top); });
    table.addEventListener('wheel', e => { e.preventDefault(); const r = table.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    table.addEventListener('pointerdown', e => { if (e.target.closest('.mu-spot')) return; table.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); });
    table.addEventListener('pointermove', e => {
      const was = held.get(e.pointerId); if (!was) return; const other = [...held].find(([k]) => k !== e.pointerId)?.[1], r = table.getBoundingClientRect();
      if (other) { const a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(e.clientX - other[0], e.clientY - other[1]); if (a > 5) zoom(b / a, (e.clientX + other[0]) / 2 - r.left, (e.clientY + other[1]) / 2 - r.top); }
      else { x += e.clientX - was[0]; y += e.clientY - was[1]; lay(); }
      held.set(e.pointerId, [e.clientX, e.clientY]);
    });
    for (const k of ['pointerup', 'pointercancel']) table.addEventListener(k, e => held.delete(e.pointerId));
    return true;
  };
  const act = { notes: () => { const b = box.querySelector('[data-do=notes]'), on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); spots.forEach(s => { s.d.hidden = !on; }); }, in: () => zoom(1.4), out: () => zoom(1 / 1.4), turn: () => { turn = (turn + 90) % 360; x = y = 0; measure(); }, reset: () => { x = y = turn = 0; z = 1; measure(); }, close: () => box.close(), film: () => { box.close(); open.film(item); },
    next: () => { const o = film.objects; open.object(o[(o.indexOf(item) + 1) % o.length].id); }, prev: () => { const o = film.objects; open.object(o[(o.indexOf(item) + o.length - 1) % o.length].id); } };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do) return act[b.dataset.do]();
    if (b.dataset.claimOf) { const o = item; box.close(); return open.claim(o.scene, +b.dataset.claimOf); }
    if (b.dataset.spot) { const n = +b.dataset.spot, s = item.spots[n]; turn = 0; measure(); z = Math.min(most(), 2.2); x = -(s.x - .5) * pic[1] * fit * z; y = -(s.y - .5) * pic[2] * fit * z; lay(); box.querySelectorAll('[data-spot]').forEach(d => d.classList.toggle('is-on', +d.dataset.spot === n)); }
  });
  box.addEventListener('keydown', e => {
    if (!e.target.closest('.mu-table')) return; const go = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (go) { x += go[0]; y += go[1]; lay(); } else if (e.key === '+' || e.key === '=') act.in(); else if (e.key === '-') act.out(); else if (e.key === '0') act.reset(); else if (e.key.toLowerCase() === 'r') act.turn(); else return; e.preventDefault();
  });
  box.addEventListener('close', () => { box.innerHTML = ''; open.closed(); });
  addEventListener('resize', () => { if (box.open) measure(); });
  return { show, get open() { return box.open; }, close: () => box.close() };
}
