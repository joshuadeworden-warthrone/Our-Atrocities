// One exhibition as one line of time. The voice, the camera, the captions, the maps and the drawings are all worked out from it, so they cannot drift apart.
//
// Two ways to name a moment:
//   time  seconds from the start of the chosen journey, in the chosen language
//   mark  { scene: 'shanidar', at: 3.5 }, halfway through the fourth line of a scene. A mark means the same moment in every language and journey,
//         so shots, notes, claims, bookmarks and links are all written as marks.
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

export class Timeline {
  constructor(film, timing, lang, journey) {
    const wanted = journey && journey.scenes, spoken = timing[lang];
    this.scenes = []; this.total = 0;
    film.scenes.forEach((data, n) => {
      if (wanted && !wanted.includes(data.id)) return;
      const t = spoken[data.id], stops = [0, ...t.lines.slice(1).map(l => l[0]), t.seconds];
      this.scenes.push({ id: data.id, n, data, start: this.total, seconds: t.seconds, end: this.total + t.seconds, stops, lines: t.lines, captions: t.captions, words: t.words });
      this.total += t.seconds;
    });
  }
  index(id) { return this.scenes.findIndex(s => s.id === id); }
  at(time) {  // which scene, how far into it, and where between its lines
    const t = clamp(time, 0, this.total);
    let i = this.scenes.findIndex(s => t < s.end); if (i < 0) i = this.scenes.length - 1;
    const scene = this.scenes[i], local = clamp(t - scene.start, 0, scene.seconds);
    return { i, scene, local, at: this.lineAt(scene, local) };
  }
  lineAt(scene, local) {
    const s = scene.stops; let k = 0;
    while (k < s.length - 2 && local >= s[k + 1]) k++;
    return k + clamp((local - s[k]) / (s[k + 1] - s[k]));
  }
  local(scene, at) {  // the other way round: a place between lines, as seconds into its scene
    const s = scene.stops, k = clamp(Math.floor(at), 0, s.length - 2);
    return s[k] + clamp(at - k) * (s[k + 1] - s[k]);
  }
  mark(time) { const m = this.at(time); return { scene: m.scene.id, at: Math.round(m.at * 1000) / 1000 }; }
  time(mark) {  // a scene this journey leaves out leads to the next one it keeps
    let i = this.index(mark.scene);
    if (i < 0) return null;
    const s = this.scenes[i]; return s.start + this.local(s, mark.at || 0);
  }
  caption(scene, local) { return scene.captions.find(c => local >= c[0] - .05 && local < c[1] + .3) || null; }
}

export const clockText = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
