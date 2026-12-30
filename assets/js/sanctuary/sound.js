// Quiet sounds, made here from filtered noise and sine waves. No recordings are used and nothing plays until the visitor asks.
// Three ways lead to the one volume, so that each kind can be made quieter or left out: the place around, the bells and other things, and the familiar.
let ctx, out, now = null, volume = .5, mute = false, loud = {}, way = {};
const wake = () => { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); for (const k of ['place', 'things', 'familiar']) { way[k] = ctx.createGain(); way[k].gain.value = (loud[k] ?? 1) ** 2; way[k].connect(out); } } if (ctx.state !== 'running') ctx.resume().catch(() => {}); level(volume, mute); };
export const lend = () => { wake(); return { ctx, out: way.familiar }; };  // For the voice of a familiar (company.js)
export function level(v, m) { volume = v; mute = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : v * v, ctx.currentTime, .12); }

export function shares(v) { loud = { ...v }; if (ctx) for (const k in way) way[k].gain.setTargetAtTime((loud[k] ?? 1) ** 2, ctx.currentTime, .12); }

function hiss(kind) {  // Eight seconds of noise, joined at the ends so that the loop cannot be heard
  const n = ctx.sampleRate * 8, over = ctx.sampleRate / 2 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const raw = new Float32Array(n + over), d = b.getChannelData(c); let low = 0; for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { low = (low + w * .02) / 1.02; raw[i] = low * 3.2; } else raw[i] = w; }
    for (let i = 0; i < n; i++) d[i] = i < over ? raw[i] * Math.sqrt(i / over) + raw[n + i] * Math.sqrt(1 - i / over) : raw[i]; }
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
const filter = (type, f, q = .7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };

const MAKE = {
  wind(to, parts) { for (const [f, q, v, s] of [[320, .9, .5, .07], [620, 1.6, .16, .11]]) { const h = hiss('brown'), p = filter('bandpass', f, q), g = gain(v), o = ctx.createOscillator(), m = gain(v * .55), o2 = ctx.createOscillator(), m2 = gain(f * .35); chain(h, p, g, to); o.frequency.value = s; o2.frequency.value = s * .63; chain(o, m, g.gain); chain(o2, m2, p.frequency); for (const x of [h, o, o2]) { x.start(); parts.push(x); } } },
  rain(to, parts) { for (const [t, f, v] of [['highpass', 1400, .05], ['bandpass', 500, .05]]) { const h = hiss('white'); chain(h, filter(t, f, .4), filter('lowpass', 7000), gain(v), to); h.start(); parts.push(h); } },
  fire(to, parts, timers) { const h = hiss('brown'); chain(h, filter('lowpass', 260), gain(.5), to); h.start(); parts.push(h);
    const pop = () => { const t = ctx.currentTime, s = hissBit(), g = gain(0); chain(s, filter('bandpass', 900 + Math.random() * 3200, 3), g, to); g.gain.setValueAtTime(.05 + Math.random() ** 3 * .3, t); g.gain.exponentialRampToValueAtTime(.0004, t + .02 + Math.random() * .05); s.start(t, Math.random() * .8, .1); timers.next = setTimeout(pop, 60 + Math.random() ** 2 * 900); }; pop(); },
  stream(to, parts) { for (const [f, q, v, s] of [[420, .8, .34, .13], [950, 1.4, .13, .31], [2100, 2.2, .045, .47]]) { const h = hiss('brown'), p = filter('bandpass', f, q), g = gain(v), o = ctx.createOscillator(), m = gain(f * .22), o2 = ctx.createOscillator(), m2 = gain(v * .3); chain(h, p, g, to); o.frequency.value = s * 3.1; o2.frequency.value = s; chain(o, m, p.frequency); chain(o2, m2, g.gain); for (const x of [h, o, o2]) { x.start(); parts.push(x); } } },
  birds(to, parts, timers) {  // Short whistles that slide up or down, now and then, each time a little different. They copy no kind of bird.
    const call = () => { const t0 = ctx.currentTime + .05, low = 2300 + Math.random() * 1900, n = 1 + Math.random() * 4 | 0, p = ctx.createStereoPanner(), far = gain(.25 + Math.random() * .75); p.pan.value = Math.random() * 1.6 - .8; chain(far, p, to);
      for (let i = 0; i < n; i++) { const t = t0 + i * (.13 + Math.random() * .09), d = .06 + Math.random() * .09, o = ctx.createOscillator(), g = gain(0); o.frequency.setValueAtTime(low * (.9 + Math.random() * .25), t); o.frequency.exponentialRampToValueAtTime(low * (.95 + Math.random() * .5), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); chain(o, g, far); o.start(t); o.stop(t + d + .02); }
      timers.next = setTimeout(call, 900 + Math.random() ** 2 * 7000); }; call(); },
  night(to, parts) { const h = hiss('brown'); chain(h, filter('lowpass', 420), gain(.14), to); h.start(); parts.push(h);
    for (const [f, rate, v, pan] of [[4150, 14, .012, -.6], [4480, 11.5, .009, .55], [3890, 16, .006, .1]]) { const o = ctx.createOscillator(), g = gain(0), trill = ctx.createOscillator(), tg = gain(v), slow = ctx.createOscillator(), sg = gain(1), call = gain(0), p = ctx.createStereoPanner(); o.frequency.value = f; trill.frequency.value = rate; slow.frequency.value = .21 + rate / 90; p.pan.value = pan; chain(o, g, call, p, to); chain(trill, tg, g.gain); chain(slow, sg, call.gain); for (const x of [o, trill, slow]) { x.start(); parts.push(x); } } }
};
let bit; function hissBit() { if (!bit) { bit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = bit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(); s.buffer = bit; return s; }

const start = (kind, v, slow = .9) => { const n = { kind, gain: gain(0), parts: [], timers: {} }; n.gain.connect(way.place); MAKE[kind](n.gain, n.parts, n.timers); n.gain.gain.setTargetAtTime(v, ctx.currentTime, slow); return n; };
const stop = n => { n.gain.gain.setTargetAtTime(0, ctx.currentTime, .5); setTimeout(() => { clearTimeout(n.timers.next); n.parts.forEach(p => { try { p.stop(); } catch (e) {} }); n.gain.disconnect(); }, 2500); };
export function play(kind, mix) {  // 'none' stops. 'mix' plays several at once, each as loud as mix says, and is called again whenever one of them changes.
  if (kind === 'none' && !ctx || now?.kind === kind && kind !== 'mix') return;
  const want = kind === 'mix' ? Object.entries(mix || {}).filter(([k, v]) => MAKE[k] && v > 0) : MAKE[kind] ? [[kind, 1]] : []; if (!want.length && !now) return;
  wake(); const old = now?.all || new Map(), all = new Map();
  for (const [k, v] of want) { const n = kind === 'mix' && now?.kind === 'mix' && old.get(k); if (n) { old.delete(k); n.gain.gain.setTargetAtTime(v * v, ctx.currentTime, .15); } all.set(k, n || start(k, kind === 'mix' ? v * v : 1)); }
  old.forEach(stop); now = all.size ? { kind, all } : null;
}
export function bell() { wake(); const t = ctx.currentTime + .02; for (const [r, v, d] of [[.5, .16, 5], [1, .3, 4.2], [1.19, .13, 3], [1.5, .1, 2.4], [2, .16, 2], [2.52, .06, 1.2], [3.01, .05, .8], [4.17, .03, .5]]) { const o = ctx.createOscillator(), g = gain(0); o.frequency.value = 784 * r * (1 + (Math.random() - .5) * .002); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .55, t + .004); g.gain.exponentialRampToValueAtTime(.0002, t + d); chain(o, g, way.things); o.start(t); o.stop(t + d); } }
// A metal bowl that is struck: low, and long in dying away, with two notes so close together that they beat.
export function gong() { wake(); const t = ctx.currentTime + .02; for (const [r, v, d] of [[1, .3, 9], [1.006, .22, 8.6], [2.76, .13, 5.5], [2.775, .08, 5], [5.18, .05, 2.6], [8.2, .02, 1.2]]) { const o = ctx.createOscillator(), g = gain(0); o.frequency.value = 196 * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .6, t + .012); g.gain.exponentialRampToValueAtTime(.0002, t + d); chain(o, g, way.things); o.start(t); o.stop(t + d); } }
// Twigs over a floor, three times, and stone turning on stone. Both are filtered noise, like the weather.
export function sweep() { wake(); const t = ctx.currentTime + .05; for (let i = 0; i < 3; i++) { const s = hissBit(), f = filter('bandpass', 2000, .8), g = gain(0), at = t + .55 + i * .62; chain(s, f, g, way.things); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.1, at + .16); g.gain.linearRampToValueAtTime(0, at + .46); f.frequency.setValueAtTime(1700, at); f.frequency.linearRampToValueAtTime(3600, at + .42); s.start(at, Math.random() * .4, .5); } }
export function grind() { wake(); const t = ctx.currentTime + .05, s = hissBit(), g = gain(0); s.loop = true; chain(s, filter('bandpass', 430, 1.2), g, way.things); g.gain.setValueAtTime(0, t); for (let i = 0; i < 4; i++) { g.gain.linearRampToValueAtTime(.17, t + .65 + i * .6); g.gain.linearRampToValueAtTime(.05, t + 1 + i * .6); } g.gain.linearRampToValueAtTime(0, t + 3.1); s.start(t); s.stop(t + 3.2); }
// A chime for meditation: the same way of making a bell, higher, softer and slower to speak.
export function chime() { wake(); const t = ctx.currentTime + .02; for (const [r, v, d] of [[1, .2, 6.5], [1.003, .1, 6], [2.01, .07, 4], [2.98, .03, 2.2], [4.1, .012, 1]]) { const o = ctx.createOscillator(), g = gain(0); o.frequency.value = 523 * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .5, t + .035); g.gain.exponentialRampToValueAtTime(.0002, t + d); chain(o, g, way.things); o.start(t); o.stop(t + d); } }
// A quiet tone for the breath: up while breathing in, down while breathing out. Nothing (null) lets it fade at once.
let air = null; export function breathe(way, long) {
  if (air) { const a = air; air = null; try { a.g.gain.cancelScheduledValues(ctx.currentTime); a.g.gain.setTargetAtTime(0, ctx.currentTime, .08); a.o.stop(ctx.currentTime + .5); } catch (e) {} } if (!way) return;
  wake(); const t = ctx.currentTime + .02, o = ctx.createOscillator(), g = gain(0), [from, to] = way === 'in' ? [165, 220] : [220, 165]; o.type = 'triangle'; o.frequency.setValueAtTime(from, t); o.frequency.linearRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + long * .45); g.gain.linearRampToValueAtTime(0, t + long * .97); chain(o, filter('lowpass', 420), g, way.things); o.start(t); o.stop(t + long); air = { o, g };
}
export const back = () => { if (now && ctx.state !== 'running') ctx.resume().catch(() => {}); };  // A phone stops the sound for a call or a locked screen, and does not start it again by itself
export const hush = () => { play('none'); };
export const state = () => ({ kind: now?.kind || 'none', all: [...now?.all.keys() || []], running: ctx?.state || 'off', ways: Object.fromEntries(Object.entries(way).map(([k, g]) => [k, g.gain.value])) });
