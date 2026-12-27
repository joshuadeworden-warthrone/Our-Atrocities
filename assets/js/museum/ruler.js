// Deep time on one line: where a scene lies between our species' beginnings and today. Each step to the left is ten times longer ago, because on an even scale all of writing would be a hair's breadth. The marks say so.
const FAR = 300000, NEAR = 1000, place = y => (1 - Math.log(Math.max(NEAR, Math.min(FAR, y)) / NEAR) / Math.log(FAR / NEAR)) * 100;
export function ruler(when, lang, others = []) {
  if (!when) return ''; const n = y => y.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', { useGrouping: 'always' }), a = place(when.from), b = place(when.to);
  return `<span class="mu-ruler"><em>${when.text[lang]}</em><span class="mu-years">${others.map(o => `<i class="is-other" style="left:${place(o.from).toFixed(2)}%"></i>`).join('')}<i class="is-span" style="left:${a.toFixed(2)}%;width:${Math.max(.8, b - a).toFixed(2)}%"></i></span><span class="mu-marks-of">${[300000, 50000, 10000, 1000].map(y => `<small style="left:${place(y).toFixed(1)}%">${n(y)}</small>`).join('')}</span><small class="mu-scale">${lang === 'es' ? 'años atrás; cada paso a la izquierda es mucho más largo' : 'years ago; each step to the left is far longer'}</small></span>`;
}
