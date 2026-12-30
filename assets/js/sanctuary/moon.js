// Where the moon and the sun stand, worked out on the visitor's device from its orbit. This file is astronomy only and says nothing about meaning.
// The largest terms of the series in Jean Meeus, Astronomical Algorithms (2nd ed.), chapters 25 and 47. New and full moons come out right to within a few minutes from 2000 to 2050.
const DAY = 864e5, rad = Math.PI / 180, MONTH = 29.530589;
// Longitude of the moon: size in degrees, then how often D, M, M' and F count
const TERMS = [[6.288774, 0, 0, 1, 0], [1.274027, 2, 0, -1, 0], [.658314, 2, 0, 0, 0], [.213618, 0, 0, 2, 0], [-.185116, 0, 1, 0, 0], [-.114332, 0, 0, 0, 2], [.058793, 2, 0, -2, 0], [.057066, 2, -1, -1, 0], [.053322, 2, 0, 1, 0], [.045758, 2, -1, 0, 0],
  [-.040923, 0, 1, -1, 0], [-.03472, 1, 0, 0, 0], [-.030383, 0, 1, 1, 0], [.015327, 2, 0, 0, -2], [-.012528, 0, 0, 1, 2], [.01098, 0, 0, 1, -2], [.010675, 4, 0, -1, 0], [.010034, 0, 0, 3, 0], [.008548, 4, 0, -2, 0], [-.007888, 2, 1, -1, 0], [-.006766, 2, 1, 0, 0], [-.005163, 1, 0, -1, 0], [.004987, 1, 1, 0, 0], [.004036, 2, -1, 1, 0]];

export function sun(ms) {  // Where the sun stands along its yearly path, in degrees from the spring equinox. The same series as in angle().
  const T = (ms / DAY + 2440587.5 + 72 / 86400 - 2451545) / 36525, M = 357.5291092 + 35999.0502909 * T;
  return ((280.46646 + 36000.76983 * T + (1.914602 - .004817 * T) * Math.sin(M * rad) + .019993 * Math.sin(2 * M * rad) + .000289 * Math.sin(3 * M * rad) - .00569) % 360 + 360) % 360;
}
export function angle(ms) {  // How far the moon is ahead of the sun, in degrees: 0 at new moon, 180 at full moon
  const T = (ms / DAY + 2440587.5 + 72 / 86400 - 2451545) / 36525;  // 72 seconds between clock time and the even time of the orbits
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T, E = 1 - .002516 * T;
  const moon = 218.3164477 + 481267.88123421 * T + TERMS.reduce((s, [a, d, m, n, f]) => s + a * (m ? E : 1) * Math.sin((d * D + m * M + n * N + f * F) * rad), 0);
  return ((moon - sun(ms)) % 360 + 360) % 360;
}
export function next(ms, goal) {  // The next moment after ms at which the angle is goal
  let at = ms + ((goal - angle(ms) + 360) % 360) / 360 * MONTH * DAY;
  for (let i = 0; i < 8; i++) at += ((goal - angle(at) + 540) % 360 - 180) / 360 * MONTH * DAY;
  return at > ms ? at : next(ms + 2 * DAY, goal);
}
export function moon(date = new Date()) {  // On the calendar day of a new or full moon, in the visitor's own time zone, the whole day has that name.
  const ms = +date, start = +new Date(date.getFullYear(), date.getMonth(), date.getDate()), end = +new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1), a = angle(ms);
  const today = [['new', 0], ['full', 180]].find(([, g]) => next(start - 1, g) < end), coming = [['new', next(end - 1, 0)], ['full', next(end - 1, 180)]].sort((x, y) => x[1] - y[1])[0];
  return { phase: today ? today[0] : a < 180 ? 'waxing' : 'waning', lit: Math.round((1 - Math.cos(a * rad)) * 50), next: { phase: coming[0], on: new Date(coming[1]) } };
}

// The moment of an equinox or solstice, to within about two minutes from 2000 to 2050 (the same book, chapter 27). k: 0 March, 1 June, 2 September, 3 December
const MEAN = [[2451623.80984, 365242.37404, .05169, -.00411, -.00057], [2451716.56767, 365241.62603, .00325, .00888, -.0003], [2451810.21715, 365242.01767, -.11575, .00337, .00078], [2451900.05952, 365242.74049, -.06223, -.00823, .00032]];
const PULL = [[485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112], [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906], [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226],
  [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328], [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848], [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074]];
export function season(year, k) {
  const y = (year - 2000) / 1000, day = MEAN[k].reduce((s, c, i) => s + c * y ** i, 0), T = (day - 2451545) / 36525, W = (35999.373 * T - 2.47) * rad;
  return (day + 1e-5 * PULL.reduce((s, [a, b, c]) => s + a * Math.cos((b + c * T) * rad), 0) / (1 + .0334 * Math.cos(W) + .0007 * Math.cos(2 * W)) - 2440587.5) * DAY - 72e3;
}
// The moment in that year when the sun reaches a point of its path that is counted from the equinox of the year 2000, as meteor showers are. The equinox itself moves by 1.4 degrees in a hundred years.
export function passes(year, point) {
  let ms = season(point > 280.5 ? year - 1 : year, 0) + point / 360 * 365.2422 * DAY; for (let i = 0; i < 6; i++) ms += ((point + .013969 * (year - 2000) - sun(ms)) % 360 + 540) % 360 * 1.014562 * DAY - 180 * 1.014562 * DAY; return ms;
}
