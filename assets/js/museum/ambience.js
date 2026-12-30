// The quiet under the voice: a slow chord and a breath of wind, made in the browser from the film's own data. No recording, no download, no composer's rights.
// It is atmosphere and not evidence: nobody knows what music these people had, and the page says so. Each chapter names its tone: { notes: [Hz, ...], air: 0 to 1 }.
// It has its own switch and volume, falls silent whenever the film pauses, and does nothing where the browser has no Web Audio.
export class Ambience {
  constructor() { this.on = true; this.level = .5; this.chapter = null; this.beds = []; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
    const Context = window.AudioContext || window.webkitAudioContext; if (!Context) return false;
    try { this.ctx = new Context(); } catch { return false; }
    this.master = this.ctx.createGain(); this.master.gain.value = 0; this.master.connect(this.ctx.destination); return true;
  }
  play(chapter) { this.going = true; if (!this.on || !this.start()) return; this.set(chapter); this.fade(.11 * this.level, 2.5); }
  rest() { this.going = false; if (!this.ctx) return; this.fade(0, .8); clearTimeout(this.sleep); this.sleep = setTimeout(() => { if (!this.going) this.ctx.suspend().catch(() => {}); }, 1200); }
  fade(to, seconds) { const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + seconds); }
  turn(on) { this.on = on; if (!on) { const was = this.going; this.rest(); this.going = was; } else if (this.going) this.play(this.wanted); }
  loud(v) { this.level = v; if (this.ctx && this.going && this.on) this.fade(.11 * v, .3); }
  set(chapter) {
    this.wanted = chapter; if (!this.ctx || this.chapter === chapter?.id || !chapter?.tone) return; this.chapter = chapter.id;
    for (const b of this.beds.splice(0)) b.stop(); this.beds.push(bed(this.ctx, this.master, chapter.tone));
  }
}
export function bed(ctx, out, tone) {  // one chapter's sound; it comes in over four seconds and leaves over four
  const t = ctx.currentTime, gain = ctx.createGain(), dark = ctx.createBiquadFilter(), made = []; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 4); dark.type = 'lowpass'; dark.frequency.value = 620; dark.connect(gain); gain.connect(out);
  const run = n => { n.start(); made.push(n); return n; };
  tone.notes.forEach((hz, i) => {
    const swell = ctx.createGain(), slow = ctx.createOscillator(), depth = ctx.createGain(); swell.gain.value = .5 / tone.notes.length; depth.gain.value = .32 / tone.notes.length; slow.frequency.value = .031 + i * .013; slow.connect(depth); depth.connect(swell.gain); swell.connect(dark); run(slow);
    for (const off of [-2.5, 2.5]) { const o = ctx.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = hz; o.detune.value = off; o.connect(swell); run(o); }
  });
  if (tone.air) {
    const long = ctx.sampleRate * 6, noise = ctx.createBuffer(1, long, ctx.sampleRate), d = noise.getChannelData(0); let seed = 3, low = 0; for (let i = 0; i < long; i++) { seed = seed * 16807 % 2147483647; low = low * .985 + (seed / 1073741823.5 - 1) * .015; d[i] = low * 5 * Math.min(1, i / 9600, (long - i) / 9600); }
    const wind = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(), sway = ctx.createOscillator(), by = ctx.createGain(); wind.buffer = noise; wind.loop = true; band.type = 'bandpass'; band.frequency.value = 380; band.Q.value = .6; g.gain.value = tone.air * .5; sway.frequency.value = .047; by.gain.value = 170; sway.connect(by); by.connect(band.frequency); wind.connect(band); band.connect(g); g.connect(gain); run(wind); run(sway);
  }
  return { stop() { const n = ctx.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(0, n + 4); made.forEach(m => m.stop(n + 4.1)); setTimeout(() => gain.disconnect(), 4500); } };
}
