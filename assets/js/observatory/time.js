// Time, as the sky needs it. A moment is a number: days since noon at Greenwich on 1 January 2000, counted by the turning earth (UT). Dates before the year 1 are written as astronomers do: year 0 is 1 BCE.
export const J2000 = 2451545, DAY = 864e5, CENTURY = 36525;
export const fromMs = ms => ms / DAY - 10957.5, toMs = d => (d + 10957.5) * DAY;
export const now = () => fromMs(Date.now());

// The calendar people used: Julian until 4 October 1582, Gregorian from the next day, 15 October. Before the Julian calendar began, in 45 BCE, its rules are carried back, as historians of astronomy do.
const GREGORIAN = -152384.5;  // 15 October 1582, 0h
export function calendar(d) {
  const z = Math.floor(d + .5) + J2000, f = d + .5 - Math.floor(d + .5); let a = z;
  if (d >= GREGORIAN) { const g = Math.floor((z - 1867216.25) / 36524.25); a = z + 1 + g - Math.floor(g / 4); }
  const b = a + 1524, c = Math.floor((b - 122.1) / 365.25), e = Math.floor((b - Math.floor(365.25 * c)) / 30.6001), month = e < 14 ? e - 1 : e - 13;
  let s = Math.round(f * 86400); if (s === 86400) s = 86399;
  return { year: month > 2 ? c - 4716 : c - 4715, month, day: b - Math.floor(365.25 * c) - Math.floor(30.6001 * e), hour: Math.floor(s / 3600), minute: Math.floor(s / 60) % 60, second: s % 60, julian: d < GREGORIAN };
}
export function moment(year, month = 1, day = 1, hour = 0, minute = 0, second = 0) {
  const greg = year > 1582 || year === 1582 && (month > 10 || month === 10 && day >= 15); let y = year, m = month; if (m <= 2) { y--; m += 12; }
  const a = Math.floor(y / 100), b = greg ? 2 - a + Math.floor(a / 4) : 0;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 - J2000 + (hour + minute / 60 + second / 3600) / 24;
}
export const yearOf = d => 2000 + d / 365.2425;

// How far the turning earth has fallen behind an even clock, in seconds. Espenak and Meeus, Five Millennium Canon of Solar Eclipses (NASA, 2006), with today's measured value since 2005.
const poly = (x, ...c) => c.reduceRight((s, k) => s * x + k, 0);
export function deltaT(year) {
  const y = year, long = -20 + 32 * ((y - 1820) / 100) ** 2;
  if (y < -500 || y >= 2150) return long;
  if (y < 500) return poly(y / 100, 10583.6, -1014.41, 33.78311, -5.952053, -.1798452, .022174192, .0090316521);
  if (y < 1600) return poly((y - 1000) / 100, 1574.2, -556.01, 71.23472, .319781, -.8503463, -.005050998, .0083572073);
  if (y < 1700) return poly(y - 1600, 120, -.9808, -.01532, 1 / 7129);
  if (y < 1800) return poly(y - 1700, 8.83, .1603, -.0059285, .00013336, -1 / 1174000);
  if (y < 1860) return poly(y - 1800, 13.72, -.332447, .0068612, .0041116, -.00037436, .0000121272, -.0000001699, .000000000875);
  if (y < 1900) return poly(y - 1860, 7.62, .5737, -.251754, .01680668, -.0004473624, 1 / 233174);
  if (y < 1920) return poly(y - 1900, -2.79, 1.494119, -.0598939, .0061966, -.000197);
  if (y < 1941) return poly(y - 1920, 21.2, .84493, -.0761, .0020936);
  if (y < 1961) return poly(y - 1950, 29.07, .407, -1 / 233, 1 / 2547);
  if (y < 1986) return poly(y - 1975, 45.45, 1.067, -1 / 260, -1 / 718);
  if (y < 2005) return poly(y - 2000, 63.86, .3345, -.060374, .0017275, .000651814, .00002373599);
  if (y < 2027) return 64.7 + (y - 2005) * .2;  // 64.7 s in 2005, 69.1 s in 2027 (IERS), nearly even since 2017
  return 69.1 + 259.4 * ((y - 2027) / 123) ** 1.4;  // a guess that meets the long curve in 2150
}
// How unsure that number is, in seconds (one standard error): F. Espenak, NASA, "Uncertainty in Delta T", https://eclipse.gsfc.nasa.gov/LEcat5/uncertainty.html
const UNSURE = [[-3000, 8978], [-2500, 6094], [-2000, 3732], [-1500, 1900], [-1000, 636], [-500, 431], [0, 265], [500, 139], [1000, 54], [1200, 31], [1700, 5], [1800, 1], [1900, .1], [2027, .1], [2500, 612], [3000, 1885]];
export function unsure(year) {
  if (year <= UNSURE[0][0]) return UNSURE[0][1];
  for (let i = 1; i < UNSURE.length; i++) if (year <= UNSURE[i][0]) { const [a, p] = UNSURE[i - 1], [b, q] = UNSURE[i]; return Math.exp(Math.log(p) + (Math.log(q) - Math.log(p)) * (year - a) / (b - a)); }
  return UNSURE.at(-1)[1];
}
export const even = d => d + deltaT(yearOf(d)) / 86400;  // the same moment on an even clock (TT), in days since 2000
