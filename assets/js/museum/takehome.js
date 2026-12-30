// Things to take away from a film: its words, its subtitles, its sources and a sheet for a class. Each file is written here, in the visitor's language, when it is asked for. Nothing is fetched or sent.
import { Timeline, clockText } from './timeline.js';
import { SORTS } from './lens.js';

const stampText = s => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23);
// The transcript holds everything a viewer would hear and see: each picture is described where it appears.
export function takehome({ film, timing, lang, tr, esc, page, facts, kinds }) {
  const l = lang(), line = new Timeline(film, timing, l, null), title = film.title[l], S = film.sources, order = Object.keys(S), num = k => order.indexOf(k) + 1, sort = c => SORTS[c.sort][l === 'es' ? 1 : 0];
  const cite = k => { const s = S[k]; return `${s.author ? s.author.replace(/\.$/, '') + '. ' : ''}${s.title}. ${s.publisher}${s.year ? ', ' + s.year : ''}. ${s.url}`; };
  const top = `${title}\nOur Atrocities, ${tr('The Virtual Museum', 'El Museo Virtual')}\n${page}\n${tr('Sources checked', 'Fuentes comprobadas')}: ${film.checked}\n`, bibliography = order.map((k, n) => `[${n + 1}] ${cite(k)}`).join('\n');
  const script = d => { const once = new Set(), seen = n => d.shots.filter(s => Math.ceil(s.at) === n).map(facts).filter(f => !once.has(f.alt) && once.add(f.alt)).map(f => `(${tr('On the screen', 'En pantalla')}: ${kinds[f.kind]}. ${f.alt})`); return d.lines.flatMap((x, n) => [...seen(n), x[l] + (x.src.length ? ' [' + x.src.map(num).join(', ') + ']' : '')]).concat(seen(d.lines.length)).join('\n'); };
  return {
    transcript: () => ['transcript.txt', 'text/plain', `${top}\n${tr('A number in brackets is the source of that line. A line without one is our own question or comment. What is on the screen stands in parentheses.', 'Un número entre corchetes es la fuente de esa línea. Una línea sin número es una pregunta o un comentario nuestro. Entre paréntesis se dice qué se ve.')}\n\n`
      + line.scenes.map(s => `${clockText(s.start)}  ${s.data.title[l]}${s.data.when ? ' (' + s.data.when.text[l] + ')' : ''}\n${script(s.data)}\n`).join('\n') + `\n${tr('Sources', 'Fuentes')}\n${bibliography}\n`],
    subtitles: () => ['subtitles.vtt', 'text/vtt', `WEBVTT\nLanguage: ${l}\n\n` + line.scenes.flatMap(s => s.captions.map(([a, b, text]) => `${stampText(s.start + a)} --> ${stampText(s.start + b)}\n${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}\n`)).join('\n')],
    sources: () => ['sources.txt', 'text/plain', `${top}\n${bibliography}\n`],
    ris: () => ['sources.ris', 'application/x-research-info-systems', order.map(k => { const s = S[k]; return ['TY  - ' + (s.kind === 'Peer-reviewed study' ? 'JOUR' : 'ELEC'), s.author && 'AU  - ' + s.author, 'TI  - ' + s.title, (s.kind === 'Peer-reviewed study' ? 'JO  - ' : 'PB  - ') + s.publisher, s.year && 'PY  - ' + s.year, 'UR  - ' + s.url, 'ER  - '].filter(Boolean).join('\r\n'); }).join('\r\n\r\n') + '\r\n'],
    sheet: () => {  // claims from the film, out of order but always in the same order, for a class to sort; the answers are on a page of their own
      const claims = film.scenes.flatMap(s => s.claims.map(c => ({ c, s }))).map((x, n) => [(n * 7919 + 13) % 101, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), kinds = Object.keys(SORTS), w = l === 'es' ? 1 : 0;
      return ['class-sheet.html', 'text/html', `<!doctype html><html lang="${l}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>body{font:16px/1.5 Georgia,serif;max-width:760px;margin:32px auto;padding:0 20px;color:#111;background:#fff}h1{font-size:26px;line-height:1.2}h2{font-size:20px;margin-top:28px}li{margin:0 0 14px;break-inside:avoid}.pick{display:block;font:14px/1.6 system-ui,sans-serif}.pick span{margin-right:16px;white-space:nowrap}.why{display:block;border-bottom:1px solid #888;height:28px}.answers{break-before:page}small{color:#444}@media print{body{margin:0;max-width:none}}</style>
<h1>${esc(title)}</h1><p>${tr('Name', 'Nombre')}: ____________________________ ${tr('Date', 'Fecha')}: ______________</p><p><b>${esc(film.question[l])}</b></p>
<h2>${tr('What kind of statement is it?', '¿Qué tipo de afirmación es?')}</h2><ul>${kinds.map(k => `<li><b>${SORTS[k][w]}.</b> ${SORTS[k][w + 2]}</li>`).join('')}</ul><p>${tr('Mark one for each claim. Then write one piece of evidence from the film that made you choose it.', 'Marca una para cada afirmación. Después escribe una prueba de la película que te hizo elegirla.')}</p>
<ol>${claims.map(({ c }) => `<li>${esc(c.text[l])}<span class="pick">${kinds.map(k => `<span>☐ ${SORTS[k][w]}</span>`).join('')}</span><span class="why"></span></li>`).join('')}</ol>
<h2>${tr('Talk about it', 'Para conversar')}</h2><ul>${film.guide.discuss.map(t => `<li>${esc(t[l])}</li>`).join('')}</ul>
<div class="answers"><h2>${tr('For the teacher: what the film says, and why', 'Para el profesorado: qué dice la película y por qué')}</h2><p>${tr('A student who chooses another answer and gives a good reason from the evidence has done the work well.', 'Quien elija otra respuesta y dé una buena razón basada en las pruebas ha hecho bien el trabajo.')}</p><ol>${claims.map(({ c, s }) => `<li><b>${esc(sort(c))}.</b> ${esc(c.evidence[l])} ${esc(c.other[l])} <small>${esc(s.title[l])}, ${clockText(line.time({ scene: s.id, at: c.line }))}. ${tr('Sources', 'Fuentes')}: ${c.src.map(num).join(', ')}</small></li>`).join('')}</ol><h2>${tr('Sources', 'Fuentes')}</h2><ol>${order.map(k => `<li>${esc(cite(k))}</li>`).join('')}</ol><p><small>${esc(page)}</small></p></div></html>`];
    },
  };
}
export function hand([name, type, text], id) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })), download: `${id}-${name}` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
