// The one clock. While the voice is on, the voice leads and the picture follows it. With the voice off, blocked or missing, the clock keeps time by itself.
export class Clock {
  constructor({ soundURL, onchange, onnotice }) {
    this.t = 0; this.playing = false; this.rate = 1; this.voice = true; this.volume = 1; this.waiting = false;
    this.soundURL = soundURL; this.onchange = onchange; this.onnotice = onnotice; this.scene = null; this.ready = new Map(); this.last = 0; this.held = 0; this.drift = 0;
    this.el = new Audio(); this.el.preload = 'auto'; this.el.preservesPitch = true;
    this.el.addEventListener('ended', () => this.tick(performance.now()));  // keeps the film going when the page is in the background
    this.el.addEventListener('error', () => { if (this.voice && this.scene && this.el.src) this.mute('missing'); });
  }
  use(timeline, time) { this.line = timeline; this.scene = null; this.stopPoint = null; this.seek(time); }
  get speaks() { return this.voice && !this.failed; }
  load(scene) {
    if (this.scene === scene) return;
    this.scene = scene; this.held = 0;
    if (this.speaks) { this.el.src = this.ready.get(this.key(scene)) || this.soundURL(scene); this.el.playbackRate = this.rate; this.el.volume = this.volume; }
  }
  key(scene) { return scene.id + scene.words; }
  prepare(scene) {  // fetch the next scene's sound, and let go of all but this one and the next
    if (!scene || !this.speaks || this.ready.has(this.key(scene))) return;
    this.ready.set(this.key(scene), '');
    fetch(this.soundURL(scene)).then(r => r.ok ? r.blob() : Promise.reject()).then(b => this.ready.set(this.key(scene), URL.createObjectURL(b))).catch(() => this.ready.delete(this.key(scene)));
    for (const [k, url] of this.ready) if (k !== this.key(scene) && !(this.scene && k === this.key(this.scene))) { if (url) URL.revokeObjectURL(url); this.ready.delete(k); }
  }
  seek(time) {
    this.t = Math.min(Math.max(0, time), this.line.total);
    const m = this.line.at(this.t); this.load(m.scene); this.last = performance.now(); this.held = 0;
    if (this.speaks) { this.setTime(m.local); if (this.playing && !this.waits) this.speak(); }
    this.onchange('seek');
  }
  setTime(s) {
    const el = this.el, go = () => { el.currentTime = Math.min(s, Math.max(0, (el.duration || s + 1) - .05)); };
    if (el.readyState >= 1) go();
    else { if (this.later) el.removeEventListener('loadedmetadata', this.later); this.later = () => { this.later = null; go(); }; el.addEventListener('loadedmetadata', this.later, { once: true }); }
  }
  speak() { const p = this.el.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') this.mute('blocked'); }); }
  wait(on) {  // the film holds its breath, picture and voice, and stays 'playing'
    if (!!this.waits === on) return; this.waits = on; this.last = performance.now(); if (!this.speaks || !this.playing) return;
    if (on) this.el.pause(); else this.speak();
  }
  mute(why) { this.failed = true; this.el.pause(); this.waiting = false; this.last = performance.now(); this.onnotice(why); }
  play() {
    if (this.t >= this.line.total - .05) this.seek(0);
    this.playing = true; this.last = performance.now(); this.held = 0;
    if (this.speaks) this.speak();
    this.onchange('play');
  }
  pause() { this.playing = false; this.waiting = false; this.el.pause(); this.onchange('pause'); }
  setRate(r) { this.rate = r; this.el.playbackRate = r; this.el.defaultPlaybackRate = r; }
  setVolume(v) { this.volume = v; this.el.volume = v; }
  setVoice(on) {
    this.voice = on; this.failed = false;
    if (!on) { this.el.pause(); this.waiting = false; }
    else { const s = this.scene; this.scene = null; this.load(s); this.seek(this.t); }
    this.last = performance.now();
  }
  tick(now) {
    if (!this.playing) return this.t;
    if (this.waits) { this.last = now; return this.t; }
    const dt = Math.min(.25, Math.max(0, (now - this.last) / 1000)); this.last = now;
    const s = this.scene, el = this.el;
    if (this.speaks && !el.ended) {
      if (el.readyState < 3 || el.seeking || el.paused) {  // still loading: hold the picture too, and carry on without the voice after eight seconds
        this.waiting = true; this.held += dt; if (this.held > 8) this.mute('slow');
        return this.t;
      }
      this.waiting = false; this.held = 0;
      const voice = s.start + el.currentTime, next = this.t + dt * this.rate; this.drift = next - voice;
      this.t = Math.abs(this.drift) > .15 ? voice : next - this.drift * .12;
    } else if (this.speaks) this.t = s.end;
    else this.t += dt * this.rate;
    if (this.t >= s.end - .02) {
      const i = this.line.scenes.indexOf(s), after = this.line.scenes[i + 1];
      if (!after) { this.t = this.line.total; this.playing = false; el.pause(); this.onchange('end'); }
      else if (this.stopEach) { this.t = s.end - .03; this.playing = false; el.pause(); this.onchange('scene-end'); }
      else { this.t = after.start; this.load(after); if (this.speaks) { this.setTime(0); this.speak(); } this.onchange('scene'); }
    }
    return this.t;
  }
}
