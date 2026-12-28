// The light of the day: four moments, and every shade between them. A place that the visitor leaves alone keeps the light it was built with.
// Colors only. No time of day is given a meaning.
import * as T from 'three';
export const HOUR = { dawn: 6.6, day: 13, dusk: 19.2, night: 0 };
export const FIXED = ['sky', 'newgrange', 'hall'];  // The first is a real night sky, the second a real sunrise in December, the third has only its fire.
// at: the hour. sun and fill: the color of the light and how much stronger or weaker than the place's own. top, low, glow: the sky.
const K = [
  { at: 0, sun: 0xa6bbea, sk: .5, fill: 0x5468a0, ground: 0x1a1d28, fk: .8, top: 0x050914, low: 0x1b2740, glow: 0x24324c },
  { at: 5, sun: 0xa6bbea, sk: .5, fill: 0x5468a0, ground: 0x1a1d28, fk: .8, top: 0x050914, low: 0x1b2740, glow: 0x24324c },
  { at: 6.6, sun: 0xffbd98, sk: .85, fill: 0x9a9fc4, ground: 0x4c3a36, fk: 1.15, top: 0x43587f, low: 0xc9938a, glow: 0x9a5638 },
  { at: 9.5, sun: 0xfff0da, sk: 1.25, fill: 0xc9d6e6, ground: 0x6a6054, fk: 1.6, top: 0x5483b8, low: 0xb4c8d6, glow: 0x4c4230 },
  { at: 16.5, sun: 0xfff0da, sk: 1.25, fill: 0xc9d6e6, ground: 0x6a6054, fk: 1.6, top: 0x5483b8, low: 0xb4c8d6, glow: 0x4c4230 },
  { at: 19.2, sun: 0xff9c60, sk: .9, fill: 0x8878a0, ground: 0x44302a, fk: 1.05, top: 0x2b3054, low: 0xb8694c, glow: 0xa24a22 },
  { at: 21.5, sun: 0xa6bbea, sk: .5, fill: 0x5468a0, ground: 0x1a1d28, fk: .8, top: 0x050914, low: 0x1b2740, glow: 0x24324c },
  { at: 24, sun: 0xa6bbea, sk: .5, fill: 0x5468a0, ground: 0x1a1d28, fk: .8, top: 0x050914, low: 0x1b2740, glow: 0x24324c }];
export function shade(h) {  // The light at any hour, between the two moments nearest to it
  const i = K.findIndex(k => k.at > h) - 1, a = K[i < 0 ? K.length - 2 : i], b = K[i < 0 ? K.length - 1 : i + 1], f = T.MathUtils.smoothstep(h, a.at, b.at), out = {};
  for (const k of ['sun', 'fill', 'ground', 'top', 'low', 'glow']) out[k] = new T.Color(a[k]).lerp(new T.Color(b[k]), f); for (const k of ['sk', 'fk']) out[k] = a[k] + (b[k] - a[k]) * f; return out;
}
export const clock = (d = new Date()) => d.getHours() + d.getMinutes() / 60;
