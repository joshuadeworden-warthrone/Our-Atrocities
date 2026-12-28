// The eight experiments of the Sky Laboratory, without any page: what comes out when the sliders stand at certain values. scripts/check_sky.mjs runs this too, so the numbers in the texts and the tasks are tested against the code that draws them.
// These are models, simple on purpose. What each leaves out stands on the page under "What this leaves out".
const rad = Math.PI / 180, TAU = Math.PI * 2, wrap = (a, n = 360) => (a % n + n) % n, near = a => wrap(a + 180) - 180, sin = d => Math.sin(d * rad), cos = d => Math.cos(d * rad), asin = x => Math.asin(Math.max(-1, Math.min(1, x))) / rad;
export const MONTH = 29.530589, YEAR = 365.2422, TILT = 23.44;

// ---- 1. Phases. day: since new moon; hour: of the day, for somebody on the equator when day and night are equal
export function moon({ day, hour }) {
  const angle = day / MONTH * 360, turned = near((hour - 12) * 15 - angle), sun = near((hour - 12) * 15);  // turned: how far the moon is past its highest point
  return { angle, lit: (1 - cos(angle)) / 2 * 100, grows: wrap(angle) < 180, turned, height: asin(cos(turned)), sun, sunHeight: asin(cos(sun)) };
}

// ---- 2. Seasons. day: 0 is 1 January; tilt and lat in degrees
export const NEAREST = 3, OVAL = .0167, FAR = 149.6, SUNLIGHT = 1361;  // the day nearest to the sun, how lopsided the orbit is, millions of km, watts on a square meter at that middle distance
function around(day) { const M = (day - NEAREST) / 365.25 * TAU; let E = M; for (let i = 0; i < 8; i++) E = M + OVAL * Math.sin(E); return { along: wrap(283 + 2 * Math.atan2(Math.sqrt(1 + OVAL) * Math.sin(E / 2), Math.sqrt(1 - OVAL) * Math.cos(E / 2)) / rad), far: FAR * (1 - OVAL * Math.cos(E)) }; }  // along: the sun's place, from the spring point
export function seasons({ day, tilt, lat }) {
  const { along, far } = around(day), dec = asin(sin(tilt) * sin(along)), edge = Math.max(-1, Math.min(1, -Math.tan(lat * rad) * Math.tan(dec * rad))), half = Math.acos(edge);  // half: from noon to sunset
  return { along, far, dec, hours: half / Math.PI * 24, noon: 90 - Math.abs(lat - dec), light: Math.max(0, SUNLIGHT / Math.PI * (FAR / far) ** 2 * (half * sin(lat) * sin(dec) + cos(lat) * cos(dec) * Math.sin(half))) };
}

// ---- 3. Eclipses. day in one of 19 model years; tilt of the moon's path
export const HITS = { new: 1.5, full: .95 }, NODES = 6798.4;  // how near to the sun's path the moon must pass, in degrees, for its half-shadow to touch the earth, or to enter the earth's dark shadow. NODES: days in which the crossing points go around
const cross = t => 60 - t / NODES * 360, high = (t, tilt, full) => asin(sin(tilt) * sin(t / YEAR * 360 + t / MONTH * 360 - cross(t)));
export function meetings({ tilt, year }) {  // every new and full moon of the year
  const from = (year - 1) * YEAR, out = []; for (let k = Math.ceil(from / MONTH * 2); k * MONTH / 2 < from + YEAR; k++) { const t = k * MONTH / 2, kind = k % 2 ? 'full' : 'new', up = high(t, tilt); out.push({ day: t - from, kind, up, hit: Math.abs(up) < HITS[kind] }); } return out;
}
export function eclipses(set) {
  const t = (set.year - 1) * YEAR + set.day, all = meetings(set), next = all.reduce((a, b) => Math.abs(b.day - set.day) < Math.abs(a.day - set.day) ? b : a), away = near(t / MONTH * 360);  // away: how far the moon is from the sun's direction
  return { all, next, gap: set.day - next.day, away, up: high(t, set.tilt), count: all.filter(m => m.hit).length, on: next.hit && Math.abs(set.day - next.day) < .4 ? next.kind : '' };
}
export const least = tilt => Math.min(...Array.from({ length: 19 }, (_, i) => eclipses({ day: 0, tilt, year: i + 1 }).count));

// ---- 4. Loops. An outer planet seen from an earth that moves or stands still. size: its distance from the sun, the earth's is 1
export function loops({ day, size, choice }) {
  const still = choice === 'still', n = size ** -1.5, every = still ? Infinity : 365.25 / (1 - n), meet = 1 / (1 / 365.25 - n / 365.25) / 2, at = t => {  // meet: the day on which the moving earth overtakes it
    const e = still ? 0 : (t - meet) / 365.25 * TAU, p = (t - meet) * n / 365.25 * TAU, E = [Math.cos(e), Math.sin(e)], P = [size * Math.cos(p), size * Math.sin(p)]; return { E, P, seen: Math.atan2(P[1] - E[1], P[0] - E[0]) / rad };
  };
  const now = at(day), rate = near(at(day + .5).seen - at(day - .5).seen), half = Math.acos((Math.sqrt(size) + 1) / (size * (n + 1)));  // where the line of sight stops turning
  return { ...now, at, rate, every, back: still ? 0 : 2 * half / (1 - n) / TAU * 365.25, backward: rate < 0 };
}

// ---- 5. Gravity. A push to the side at the earth's distance: speed in km a second, mass in suns, time in years
export const KMS = 4.740571, STAR = .00465047;  // km a second in one AU a year; the sun's radius in AU
export function gravity({ speed, mass, time }) {
  const mu = 4 * Math.PI ** 2 * mass, round = Math.sqrt(mu) * KMS, v = speed / KMS, q = v * v / mu, open = q >= 2 - 1e-6, ecc = Math.abs(q - 1), a = 1 / (2 - (Math.abs(q - 2) < 1e-6 ? 2 + 1e-6 : q)), falls = q < 1, low = falls ? a * (1 - ecc) : 1, star = STAR * mass ** .8, years = open ? Infinity : Math.sqrt(a ** 3 / mass), crash = low < star;
  const at = t => {  // where it is, by Kepler's equation
    let x, y; if (open) { const M = Math.sqrt(mu / (-a) ** 3) * t; let lo = 0, hi = 60; for (let i = 0; i < 80; i++) { const H = (lo + hi) / 2; if (ecc * Math.sinh(H) - H < M) lo = H; else hi = H; } x = -a * (ecc - Math.cosh(lo)); y = -a * Math.sqrt(ecc * ecc - 1) * Math.sinh(lo); }
    else { const M = wrap(t / years * TAU + (falls ? Math.PI : 0), TAU); let lo = 0, hi = TAU; for (let i = 0; i < 60; i++) { const E = (lo + hi) / 2; if (E - ecc * Math.sin(E) < M) lo = E; else hi = E; } x = a * (Math.cos(lo) - ecc); y = a * Math.sqrt(1 - ecc * ecc) * Math.sin(lo); if (falls) { x = -x; y = -y; } } return [x, y];
  };
  const t = crash ? Math.min(time, years / 2) : time, p = at(t), r = Math.hypot(...p); return { round, leave: round * Math.SQRT2, ecc, a, years, open, falls, crash, gone: crash && time >= years / 2, low, high: open ? Infinity : a * (1 + ecc), star, at, p, r, t, now: Math.sqrt(Math.max(0, mu * (2 / Math.max(r, star) - 1 / a))) * KMS };
}

// ---- 6. Telescope. wide: the front lens, long: its focal length, eye: focal length of the eyepiece, all in millimeters
export const AIR = 1, EYE = 100, THINGS = { jupiter: 45, saturn: 42, double: 2 };  // arcseconds: the blur of the air; the finest thing that an eye sees with ease; the width of what is looked at
export function telescope({ wide, long, eye }) { const times = long / eye, lens = 2.1e5 * 5.5e-4 / wide, fine = Math.max(lens, AIR); return { times, lens, fine, needs: EYE / times, seen: Math.max(fine, EYE / times), light: (wide / 7) ** 2 }; }  // light: against an eye whose opening is 7 mm

// ---- 7. Lines. The strongest lines of each gas in air, in nanometers, from the NIST Handbook of Basic Atomic Spectroscopic Data
export const GAS = { H: [410.17, 434.05, 486.13, 656.28], He: [402.62, 447.15, 471.31, 492.19, 501.57, 587.56, 667.82], Na: [589, 589.59], Ca: [393.37, 396.85, 422.67], Hg: [404.66, 435.83, 546.07, 576.96, 579.07], Ne: [540.06, 585.25, 588.19, 607.43, 614.31, 621.73, 626.65, 633.44, 638.3, 640.22, 650.65, 659.9, 692.95] };
export const LIGHTS = { lamp: { gas: ['Hg', 'Na'], speed: 0, dark: false }, sun: { gas: ['H', 'Na', 'Ca'], speed: 0, dark: true }, galaxy: { gas: ['H', 'Ca'], speed: 9000, dark: true } };
export function lines({ speed, choice, on }) {
  const light = LIGHTS[choice], shift = 1 + speed / 299792.458, right = 1 + light.speed / 299792.458, asks = light.gas.flatMap(g => GAS[g].map(l => l * right)), has = on.flatMap(g => GAS[g].map(l => ({ gas: g, at: l * shift }))), fits = a => b => Math.abs(a - b) < .45;
  const met = asks.filter(a => has.some(h => fits(a)(h.at))).length, extra = has.filter(h => !asks.some(fits(h.at))).length; return { light, shift, asks: asks.map(at => ({ at, met: has.some(h => fits(at)(h.at)) })), has: has.map(h => ({ ...h, met: asks.some(fits(h.at)) })), met, all: asks.length, extra, solved: met === asks.length && !extra };
}

// ---- 8. Sundial. A level dial whose hour lines are drawn for its latitude and a pointer along the earth's axis. lean: the pointer's angle
export function late(day) { const { along } = around(day), even = 283 + (day - NEAREST) / 365.25 * 360; return 4 * near(even - Math.atan2(cos(TILT) * sin(along), cos(along)) / rad); }  // minutes by which the sun runs ahead of an even clock: the uneven orbit and the tilt together
export function sundial({ lean, lat, day, hour }) {
  const H = (hour - 12) * 15, { dec } = seasons({ day, tilt: TILT, lat }), s = [-cos(dec) * sin(H), sin(dec) * cos(lat) - cos(dec) * cos(H) * sin(lat), sin(dec) * sin(lat) + cos(dec) * cos(H) * cos(lat)], up = s[2] > .02;  // east, north, up
  const k = sin(lean) / Math.max(.02, s[2]), tip = [-s[0] * k, cos(lean) - s[1] * k], angle = Math.atan2(tip[0], tip[1]) / rad, read = Math.atan2(sin(angle) / sin(lat), cos(angle)) / rad, off = near(read - H) * 4;
  return { up, tip, angle, height: asin(s[2]), says: hour + off / 60, off, clock: late(day), line: h => { const a = (h - 12) * 15; return Math.atan2(sin(a) * sin(lat), cos(a)) / rad; } };
}

export const RUN = { moon, seasons, eclipses, loops, gravity, telescope, lines, sundial };
// Whether a task is done: s is how the visitor set things, r what came out
export const DONE = {
  moon: [(s, r) => r.lit > 99, (s, r) => Math.abs(r.lit - 50) < 7 && s.hour >= 18 && s.hour <= 23 && r.height > 5, (s, r) => s.hour >= 9 && s.hour <= 15 && r.height > 30 && r.lit > 8],
  seasons: [(s, r) => s.day <= 8, s => s.tilt <= .3, (s, r) => Math.abs(s.tilt - 23.4) < .6 && r.hours >= 23.999],
  eclipses: [(s, r) => Math.abs(s.tilt - 5.1) < .15 && !!r.on, s => s.tilt <= .1, (s, r) => r.count === 0],
  loops: [(s, r) => Math.abs(s.size - 1.52) < .06 && r.backward, s => s.choice === 'still', (s, r) => s.choice === 'moves' && r.back > 122],
  gravity: [(s, r) => Math.abs(s.mass - 1) < .02 && r.ecc < .012, (s, r) => Math.abs(s.mass - 1) < .02 && r.open && s.speed < 43, (s, r) => Math.abs(s.mass - 2) < .06 && r.ecc < .02],
  telescope: [(s, r) => Math.abs(r.times - 20) <= 1, (s, r) => r.times > 150 && s.wide < 30, (s, r) => s.choice === 'double' && r.seen < 1.8],
  lines: ['lamp', 'sun', 'galaxy'].map(id => (s, r) => s.choice === id && r.solved),
  sundial: [(s, r) => s.lean === 90 && r.up && Math.abs(r.off) > 30, (s, r) => Math.abs(s.lat - 33.5) < .3 && Math.abs(s.lean - s.lat) < .3, (s, r) => Math.abs(s.lean - s.lat) < .3 && Math.abs(r.clock) > 16],
};
