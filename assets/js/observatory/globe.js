// The reckoning of the Celestial Globe: how a globe is set for a place, a day, an hour and a century, and what it then says. No drawing and no page here, so that scripts/check_sky.mjs can hold it against the sky.
// A globe has no air and no clock of its own: rising and setting are counted at the bare horizon, and hours by the sun, twelve when it stands highest.
import { axes, mul, rad, wrap, unit, place } from './frames.js';

// The 48 figures of Ptolemy. His ship, Argo, is three figures today: Car, Pup and Vel
export const OLD = 'And Aqr Aql Ara Ari Aur Boo Cnc CMa CMi Cap Cas Cen Cep Cet CrA CrB Crv Crt Cyg Del Dra Equ Eri Gem Her Hya Leo Lep Lib Lup Lyr Oph Ori Peg Per Psc PsA Sge Sgr Sco Ser Tau Tri UMa UMi Vir Car Pup Vel'.split(' ');
export const TWELVE = 'Aps Cha Dor Gru Hyi Ind Mus Pav Phe TrA Tuc Vol'.split(' ');  // published by Plancius, Blaeu, Houtman and Bayer around 1600
export const SHOWS = { old: id => OLD.includes(id), south: id => OLD.includes(id) || TWELVE.includes(id), all: () => true };

const near = a => wrap(a + 180, 360) - 180, asin = v => Math.asin(Math.max(-1, Math.min(1, v))) / rad, TILT = 23.44;
export const spread = year => (year - 2000) * 365.25;  // days from 2000, for the slow turn of the axis
export function sun(day) {  // where the sun stands on its yearly path; day 0 is January 1 of our calendar, whatever the century
  const n = 9861.5 + day, g = (357.528 + .9856003 * n) * rad, long = wrap(280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g), 360);
  return { long, ra: wrap(Math.atan2(Math.sin(long * rad) * Math.cos(TILT * rad), Math.cos(long * rad)) / rad, 360), dec: asin(Math.sin(long * rad) * Math.sin(TILT * rad)) };
}
export const turned = s => wrap(sun(s.day).ra + (s.hour - 12) * 15, 360);  // the right ascension on the meridian
export function stand(s) {  // from the sphere, with its pole and spring point of the day, to the stand: x east, y north, z up
  const t = turned(s) * rad, f = s.lat * rad, S = Math.sin(t), C = Math.cos(t), a = Math.sin(f), b = Math.cos(f); return [-S, C, 0, -a * C, -a * S, b, b * C, b * S, a];
}
export const century = year => axes(spread(year)).mean;  // from the axes of 2000 to those of the year
export const spot = v => { const u = unit(v); return { ra: wrap(Math.atan2(u[1], u[0]) / rad, 360), dec: asin(u[2]), long: wrap(Math.atan2(u[1] * Math.cos(TILT * rad) + u[2] * Math.sin(TILT * rad), u[0]) / rad, 360) }; };
export const at = (ra, dec) => place(ra * rad, dec * rad);

// What the horizon ring says about a spot on the globe: how long it stays up, when it rises, stands highest and sets
export function course(p, s) {
  const c = -Math.tan(s.lat * rad) * Math.tan(p.dec * rad), half = c <= -1 ? 180 : c >= 1 ? 0 : Math.acos(c) / rad, high = 90 - Math.abs(s.lat - p.dec), top = wrap(12 + near(p.ra - sun(s.day).ra) / 15, 24);
  const now = asin(mul(stand(s), at(p.ra, p.dec))[2]); return { now, high, top, hours: half / 7.5, rise: wrap(top - half / 15, 24), set: wrap(top + half / 15, 24), always: half === 180, never: half === 0 };
}
export const daylight = s => course(sun(s.day), s);

// The eye. It walks around the stand (az, up), or sits in the middle of the globe and looks out
export function eye(az, up) { const f = place((90 - az) * rad, up * rad), right = [-Math.sin((90 - az) * rad), Math.cos((90 - az) * rad), 0], top = [f[1] * right[2] - f[2] * right[1], f[2] * right[0] - f[0] * right[2], f[0] * right[1] - f[1] * right[0]]; return { f, right, top }; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const outside = (v, e) => [dot(v, e.right), dot(v, e.top), dot(v, e.f)];  // x to the right, y up, z toward the eye; the unit is the globe's radius
export function inside(v, e) { const z = dot(v, e.f), k = 1 / (1 + z); return z > -.75 ? [-dot(v, e.right) * k, dot(v, e.top) * k, z] : null; }  // from the middle, looking along f: left and right change places. That is the whole difference between a globe and the sky
