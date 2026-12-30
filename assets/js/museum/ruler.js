// Deep time on one line: where a scene lies between our species' beginnings and today. Each step to the left is ten times longer ago, because on an even scale all of writing would be a hair's breadth. The marks say so.
const FAR = 300000, NEAR = 1000, place = y => (1 - Math.log(Math.max(NEAR, Math.min(FAR, y)) / NEAR) / Math.log(FAR / NEAR)) * 100;
// A film about written history brings an even scale of its own instead: "ruler": { from, to, now, marks }, from and to in years ago and the marks as years of our calendar.
function even(when, lang, others, { from, to, now, marks }) {
  const at = y => (1 - (Math.max(to, Math.min(from, y)) - to) / (from - to)) * 100, a = at(when.from), b = at(when.to);
  return `<span class="mu-ruler"><em>${when.text[lang]}</em><span class="mu-years">${others.map(o => `<i class="is-other" style="left:${at(o.from).toFixed(2)}%"></i>`).join('')}<i class="is-span" style="left:${Math.min(a, 99.2).toFixed(2)}%;width:${Math.max(.8, b - a).toFixed(2)}%"></i></span><span class="mu-marks-of">${marks.map(y => `<small style="left:${at(now - y).toFixed(1)}%">${y}</small>`).join('')}</span></span>`;
}
export function ruler(when, lang, others = [], own = null) {
  if (when && own) return even(when, lang, others, own);
  if (!when) return ''; const n = y => y.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', { useGrouping: 'always' }), a = place(when.from), b = place(when.to);
  return `<span class="mu-ruler"><em>${when.text[lang]}</em><span class="mu-years">${others.map(o => `<i class="is-other" style="left:${place(o.from).toFixed(2)}%"></i>`).join('')}<i class="is-span" style="left:${a.toFixed(2)}%;width:${Math.max(.8, b - a).toFixed(2)}%"></i></span><span class="mu-marks-of">${[300000, 50000, 10000, 1000].map(y => `<small style="left:${place(y).toFixed(1)}%">${n(y)}</small>`).join('')}</span><small class="mu-scale">${lang === 'es' ? 'años atrás; cada paso a la izquierda es mucho más largo' : 'years ago; each step to the left is far longer'}</small></span>`;
}
