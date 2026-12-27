// The drawings of the film "Galileo and the moving Earth" (data/museum/galileo.json). How they are made: diagrams.js. Orbits are circles here; the real ones are slightly flattened.
import { E, line, rise, GOLD, INK, DIM } from './diagrams.js';
import { clamp } from './timeline.js';

const BLUE = '#7fa6cf', RUST = '#d98a5b', SEA = '#4d7ea8', TAU = Math.PI * 2, polar = (x, y, r, a) => [x + r * Math.cos(a), y - r * Math.sin(a)], P = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
let made = 0;  // the same drawing can be on the page twice, so each clip has a name of its own
const dot = (r, fill, more = {}) => E('circle', { r, fill, ...more }), at = (el, [x, y]) => { el.setAttribute('cx', x.toFixed(1)); el.setAttribute('cy', y.toFixed(1)); }, ring = (x, y, r, stroke = DIM, more = {}) => E('circle', { cx: x, cy: y, r, fill: 'none', stroke, 'stroke-width': 2, ...more });
const earth = (x, y, r) => E('g', { transform: `translate(${x} ${y})` }, dot(r, SEA), E('path', { d: `M${-r * .5} ${-r * .5} q${r * .5} ${-r * .3} ${r * .7} ${r * .1} q${-r * .1} ${r * .5} ${-r * .5} ${r * .5} z M${-r * .1} ${r * .3} q${r * .5} ${-r * .1} ${r * .5} ${r * .2} q${-r * .2} ${r * .3} ${-r * .4} ${r * .2} z`, fill: '#8aa77a' }));
const phase = (x, y, r, lit) => { const k = 1 - 2 * lit; return E('g', {}, E('circle', { cx: x, cy: y, r, fill: '#1c2430', stroke: '#3d4756', 'stroke-width': 1.5 }), E('path', { d: `M${x} ${y - r} A${r} ${r} 0 0 1 ${x} ${y + r} A${Math.abs(k) * r} ${r} 0 0 ${k > 0 ? 0 : 1} ${x} ${y - r} Z`, fill: '#f3e2b8' })); };  // the lit side to the right, as Venus shows itself in the evening

// Mars from July 1610 to February 1611, right ascension and declination in degrees, worked out by the Observatory's engine every eight days
const MARS = [[10.2,1.2],[14.7,2.9],[18.9,4.5],[23,6],[26.7,7.3],[30,8.5],[32.9,9.4],[35.1,10.1],[36.7,10.7],[37.4,11],[37.2,11.1],[36.1,10.9],[34.2,10.6],[31.7,10.2],[28.9,9.7],[26.4,9.3],[24.5,9.1],[23.3,9.2],[22.9,9.5],[23.4,10],[24.5,10.8],[26.4,11.7],[28.7,12.8],[31.5,13.9],[34.7,15.1],[38.2,16.4],[42,17.6],[46.1,18.8],[50.3,20]];
// The moons of Jupiter at about 17 hours at Greenwich, in arcminutes east of the planet, from the same engine: Io, Europa, Ganymede, Callisto. And what Galileo wrote down: how many he saw to the east and to the west.
const NIGHTS = [[7, [2.2, 2.3, -5.4, 9.1], 2, 1], [8, [-1.9, -3.2, -4.8, 10], 0, 3], [10, [-.5, 3.6, 3.9, 7.6], 2, 0], [11, [-.5, -.4, 5.7, 4.7], 2, 0], [12, [1.3, -3.4, 3.4, 1.2], 2, 1], [13, [-1.9, 1.7, -1.4, -2.5], 1, 3]];

export const DRAWINGS = {
  'night-turns'(s, tr) {
    [[430, tr('The sky turns', 'Gira el cielo')], [1170, tr('The Earth turns', 'Gira la Tierra')]].forEach(([x, name], side) => {
      const stars = E('g'); for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 235 + (i * 37 % 70); const [u, v] = polar(0, 0, r, a); stars.append(E('circle', { cx: u, cy: v, r: 1.6 + i % 4, fill: INK })); }
      const sky = E('g', { transform: `translate(${x} 420)` }, stars), ball = earth(0, 0, 92), globe = E('g', { transform: `translate(${x} 420)` }, ball, E('circle', { cx: 0, cy: -96, r: 7, fill: GOLD }));
      s.add(sky, t => { stars.setAttribute('transform', `rotate(${side ? 0 : -t * 22})`); return 1; }); s.add(globe, t => { globe.setAttribute('transform', `translate(${x} 420) rotate(${side ? t * 22 : 0})`); return 1; });
      s.words(x, 760, 640, name, null, 'is-big');
    });
    s.words(800, 838, 1300, tr('From the ground the two look the same', 'Desde el suelo, las dos se ven igual'), at => rise(at, 1), 'is-small');
  },
  'mars-path'(s, tr) {
    const X = ([ra]) => 1420 - (ra - 8) * 36, Y = ([, d]) => 760 - (d - 0) * 30, pts = MARS.map(m => [X(m), Y(m)]), path = line(P(pts), RUST, 6), ball = dot(15, '#ffb27a'); s.add(path, t => { const L = path.length_ ||= path.getTotalLength(), q = clamp((t - .9) / 1.9); path.style.strokeDasharray = L; path.style.strokeDashoffset = L * (1 - q); const p = path.getPointAtLength(L * q); at(ball, [p.x, p.y]); return 1; }); s.add(ball);
    s.words(300, 90, 700, tr('Mars among the stars, July 1610 to February 1611', 'Marte entre las estrellas, de julio de 1610 a febrero de 1611'), null, 'is-left');
  },
  epicycle(s, tr) {
    const C = [800, 440], D = 222, R = 146, T = t => t / 1.881 * TAU + .4, mars = t => { const c = polar(...C, D, T(t)); return [c, polar(...c, R, t * TAU + 2.4)]; };
    const trail = []; for (let i = 0; i <= 420; i++) trail.push(mars(i / 420 * 2.3)[1]);
    s.add(ring(...C, D, BLUE, { 'stroke-dasharray': '3 9' }), t => rise(t, 2.1)); const small = ring(0, 0, R, GOLD), mid = dot(5, GOLD), ball = dot(17, RUST), trace = line('', RUST, 4, { opacity: .75 });
    s.add(trace); s.add(small, t => { const p = 2.3 * clamp((t - 2.2) / 2.3), [c, m] = mars(p); at(small, c); at(mid, c); at(ball, m); trace.setAttribute('d', P(trail.slice(0, Math.max(1, Math.round(p / 2.3 * 420))))); return rise(t, 2.3); }); s.add(mid, t => rise(t, 2.3)); s.add(ball); s.add(earth(...C, 30));
    s.words(270, 130, 420, tr('The large circle carries the small one', 'El círculo grande lleva al pequeño'), t => rise(t, 2.5), 'is-gold'); s.words(1340, 130, 420, tr('The small circle carries Mars', 'El círculo pequeño lleva a Marte'), t => rise(t, 2.7), 'is-gold');
    s.words(270, 640, 420, tr('Mars makes a loop each time it comes near', 'Marte hace un lazo cada vez que se acerca'), t => rise(t, 3.3)); s.words(1330, 700, 460, tr('Ptolemy’s idea, simplified', 'La idea de Ptolomeo, simplificada'), null, 'is-small');
  },
  overtaking(s, tr) {
    const S = [330, 440], days = t => -78 + 156 * clamp((t - 1.05) / 1.75), pos = d => { const e = polar(...S, 98, d / 365.25 * TAU), m = polar(...S, 149.3, d / 686.98 * TAU), X = 1330 + d * 1.6, k = (X - e[0]) / (m[0] - e[0]); return [e, m, [X, e[1] + (m[1] - e[1]) * k]]; };
    s.add(ring(...S, 98, BLUE)); s.add(ring(...S, 149.3, RUST, { opacity: .7 })); s.add(E('circle', { cx: S[0], cy: S[1], r: 24, fill: '#ffd98a' })); for (let i = 0; i < 40; i++) s.add(E('circle', { cx: 1080 + i * 211 % 470, cy: 120 + i * 337 % 640, r: 1.5 + i % 3, fill: '#8fa0b5' }));
    const sight = line('', GOLD, 2.5, { 'stroke-dasharray': '10 9' }), E1 = dot(17, SEA), M1 = dot(13, RUST), seen = dot(12, '#ffb27a'), trace = line('', RUST, 4);
    s.add(trace); s.add(sight, t => { const d = days(t), [e, m, f] = pos(d); at(E1, e); at(M1, m); at(seen, f); sight.setAttribute('d', P([e, f])); const o = []; for (let k = -78; k <= d; k += 1.5) o.push(pos(k)[2]); if (o.length > 1) trace.setAttribute('d', P(o)); return 1; }); s.add(E1); s.add(M1); s.add(seen);
    s.words(S[0], 470, 120, tr('Sun', 'Sol'), null, 'is-small'); s.words(1330, 720, 480, tr('Where Mars seems to stand', 'Dónde parece estar Marte'), null, 'is-small'); s.words(340, 660, 560, tr('Earth, the inner circle, overtakes Mars', 'La Tierra, en el círculo interior, adelanta a Marte'), t => rise(t, 1.4), 'is-gold');
  },
  'moon-light'(s, tr) {
    const M = []; for (let x = 0; x <= 1600; x += 16) { let y = 705; for (const [at, tall, wide] of [[240, 170, 95], [600, 230, 130], [1010, 285, 150], [1405, 200, 120]]) y = Math.min(y, 705 - tall * Math.max(0, 1 - Math.abs(x - at) / wide) ** .9 - 9 * Math.sin(x * .09 + tall)); M.push([x, y]); } const ground = M.map(p => p.join(' ')).join(' L');
    s.add(E('path', { d: `M0 900 L${ground} L1600 900 Z`, fill: '#2a2f39' })); const lit = E('path', { d: `M0 900 L${ground} L1600 900 Z`, fill: '#e9e1cd' }), id = 'ga-sun-' + ++made, cut = E('clipPath', { id }, E('path', {})); s.svg.append(cut); lit.setAttribute('clip-path', `url(#${id})`);
    s.add(lit, t => { const h = 440 + 235 * clamp((t - 3) / .95); cut.firstChild.setAttribute('d', `M0 0 L1600 0 L1600 ${h - 70} L0 ${h + 90} Z`); return 1; }); for (let i = 0; i < 5; i++) s.add(line(`M30 ${200 + i * 62} L330 ${170 + i * 62}`, GOLD, 3), () => .8);
    s.words(60, 90, 600, tr('Sunrise on the Moon', 'Amanece en la Luna'), null, 'is-left is-gold'); s.words(1100, 190, 760, tr('The peaks are lit first. The valleys wait', 'Primero se iluminan las cumbres. Los valles esperan'), t => rise(t, 3.4)); s.words(1500, 840, 200, tr('Not to scale', 'Sin escala'), null, 'is-small');
  },
  notes(s, tr) {
    const A = 500, B = 1110, K = 25; s.words(A, 66, 640, tr('What he wrote', 'Lo que escribió'), null, 'is-gold'); s.words(B, 66, 640, tr('The sky as we calculate it', 'El cielo según nuestro cálculo'), null, 'is-gold');
    for (const x of [A, B]) { s.words(x - 255, 124, 160, tr('east', 'este'), null, 'is-small'); s.words(x + 255, 124, 160, tr('west', 'oeste'), null, 'is-small'); }
    NIGHTS.forEach(([day, real, e, w], n) => { const y = 212 + n * 100, from = n * .13, on = t => rise(t, from, .1); s.words(105, y - 22, 200, tr('January ' + day, day + ' de enero'), on, 'is-small');
      const g = E('g', {}, ring(A, y, 17, INK, { 'stroke-width': 3 }), dot(17, '#e8c79a', { cx: B, cy: y })); const star = (x, c = INK) => g.append(line(`M${x - 9} ${y} h18 M${x} ${y - 9} v18 M${x - 6} ${y - 6} l12 12 M${x + 6} ${y - 6} l-12 12`, c, 2.5)); for (let i = 0; i < e; i++) star(A - 75 - i * 70); for (let i = 0; i < w; i++) star(A + 75 + i * 70);
      real.forEach(x => g.append(dot(6, INK, { cx: B - x * K, cy: y }))); s.add(g, on); });
    s.words(A, 818, 660, tr('Number and side from his notes. Spacing is ours', 'Número y lado, según sus notas. La separación es nuestra'), null, 'is-small'); s.words(B, 818, 620, tr('Distances to scale, planet enlarged', 'Distancias a escala, planeta ampliado'), null, 'is-small');
  },
  'venus-phases'(s, tr) {
    [[190, 10.8, .92, tr('August 1610', 'agosto de 1610')], [440, 13.8, .78, tr('October', 'octubre')], [710, 21.2, .58, tr('December', 'diciembre')], [1010, 30, .41, tr('January 1611', 'enero de 1611')], [1370, 47.6, .17, tr('February', 'febrero')]].forEach(([x, size, lit, name], i) => { const on = t => rise(t, .1 + i * .18, .16); s.add(phase(x, 420, size * 3.7, lit), on); s.words(x, 640, 300, name, on); });
    s.words(800, 780, 1300, tr('Venus on the first evening of each month, calculated, all to one scale', 'Venus la primera tarde de cada mes, según el cálculo, a la misma escala'), null, 'is-small');
  },
  systems(s, tr) {
    const Y = 390; [[285, tr('Ptolemy', 'Ptolomeo'), tr('Venus could never look full', 'Venus nunca podría verse llena'), 1], [800, tr('Tycho Brahe', 'Tycho Brahe'), tr('Fits what he saw', 'Encaja con lo que vio'), 2], [1315, tr('Copernicus', 'Copérnico'), tr('Fits what he saw', 'Encaja con lo que vio'), 1]].forEach(([x, name, said, from], k) => {
      const g = E('g'), sun = dot(20, '#ffd98a'), ven = dot(9, '#f3e2b8'), ear = dot(13, SEA), big = ring(x, Y, 160), small = ring(x, Y, k ? 72 : 46, GOLD); g.append(big, small); if (k === 0) g.append(line(`M${x} ${Y} L${x} ${Y - 160}`, DIM, 1.5, { 'stroke-dasharray': '4 7' })); const axis = k ? null : g.lastChild; g.append(sun, ear, ven);
      s.add(g, t => { const a = t * .75 + 1.2, v = t * 2.1; if (k === 2) { at(sun, [x, Y]); at(ear, polar(x, Y, 160, a)); at(ven, polar(x, Y, 72, v)); } else { const S = polar(x, Y, 160, a); at(ear, [x, Y]); at(sun, S); const c = k ? S : polar(x, Y, 88, a); at(small, c); at(ven, polar(...c, k ? 72 : 46, v)); axis?.setAttribute('d', P([[x, Y], S])); } return k === 1 ? .2 + .8 * rise(t, 2) : 1; });
      s.words(x, 142, 460, name, t => k === 1 ? .2 + .8 * rise(t, 2) : 1, 'is-big'); s.words(x, 670, 440, said, t => rise(t, k === 1 ? 2.5 : k ? 2.7 : 1.3), k ? 'is-gold' : '');
    });
    s.words(800, 800, 1400, tr('Blue: Earth. Yellow: Sun. White: Venus. Only the parts that matter here, not to scale', 'Azul: la Tierra. Amarillo: el Sol. Blanco: Venus. Solo las partes que importan aquí, sin escala'), null, 'is-small is-spare');
  },
  signed(s, tr) {
    for (let i = 0; i < 10; i++) { const x = 260 + i * 120, y = 420, yes = i < 7; s.add(E('g', {}, E('circle', { cx: x, cy: y, r: 44, fill: yes ? '#8c2f2b' : 'none', stroke: yes ? '#b5524c' : DIM, 'stroke-width': 3, ...(yes ? {} : { 'stroke-dasharray': '7 8' }) }), ...(yes ? [E('path', { d: `M${x} ${y - 22} v44 M${x - 15} ${y - 8} h30`, stroke: '#e0a19a', 'stroke-width': 5 })] : [])), t => rise(t, 3 + i * .05)); }
    s.words(620, 520, 760, tr('Seven cardinals signed', 'Siete cardenales firmaron'), t => rise(t, 3.45), 'is-big'); s.words(1220, 520, 380, tr('Three did not', 'Tres no'), t => rise(t, 3.6), 'is-big'); s.words(800, 230, 1200, tr('The sentence of June 22, 1633', 'La sentencia del 22 de junio de 1633'), t => rise(t, 2.95), 'is-gold'); s.words(800, 690, 1200, tr('Their reasons are not recorded in it', 'La sentencia no dice por qué'), t => rise(t, 3.7), 'is-small');
  },
  proofs(s, tr) {
    const low = E('g', { transform: 'translate(0 50)' }); s.svg.append(low); const one = (from, ...kids) => { const g = E('g', {}, ...kids); return [g, t => .16 + .84 * rise(t, from)]; };
    const star = dot(9, INK), loop = E('ellipse', { cx: 285, cy: 360, rx: 120, ry: 62, fill: 'none', stroke: GOLD, 'stroke-width': 2, 'stroke-dasharray': '5 8' }); const [g1, f1] = one(1, loop, star); s.add(g1, t => { const a = t * 3; at(star, [285 + 120 * Math.cos(a), 360 - 62 * Math.sin(a)]); return f1(t); }, low);
    const near = [800, 330], sight = line('', GOLD, 2.5, { 'stroke-dasharray': '9 8' }), ear = dot(12, SEA), far = [710, 750, 800, 850, 890].map(x => dot(4, '#8fa0b5', { cx: x, cy: 190 })); const [g2, f2] = one(2, E('ellipse', { cx: 800, cy: 540, rx: 120, ry: 34, fill: 'none', stroke: DIM, 'stroke-width': 2 }), dot(16, '#ffd98a', { cx: 800, cy: 540 }), ...far, sight, dot(10, INK, { cx: near[0], cy: near[1] }), ear); s.add(g2, t => { const a = t * 2.4, e = [800 + 120 * Math.cos(a), 540 - 34 * Math.sin(a)]; at(ear, e); sight.setAttribute('d', P([e, [e[0] + (near[0] - e[0]) * (e[1] - 190) / (e[1] - near[1]), 190]])); return f2(t); }, low);
    const floor = E('g'), rod = line('', INK, 3), bob = dot(20, GOLD); for (let i = 0; i < 12; i++) { const [x, y] = polar(0, 0, 120, i / 12 * TAU); floor.append(line(`M0 0 L${x} ${y}`, '#4b5667', 2)); } floor.append(ring(0, 0, 120, DIM)); const tilt = E('g', { transform: 'translate(1315 540) scale(1 .34)' }, floor); const [g3, f3] = one(3, tilt, rod, bob); s.add(g3, t => { floor.setAttribute('transform', `rotate(${t * 26})`); const x = 1315 + 92 * Math.sin(t * 11); at(bob, [x, 512 - Math.cos((x - 1315) / 92) * 4]); rod.setAttribute('d', P([[1315, 170], [x, 512]])); return f3(t); }, low);
    [[285, '1729', 'James Bradley', tr('Stars trace a small loop each year', 'Las estrellas trazan cada año un pequeño lazo'), 1], [800, '1838', 'Friedrich Bessel', tr('A near star shifts against far ones', 'Una estrella cercana se desplaza ante las lejanas'), 2], [1315, '1851', 'Léon Foucault', tr('The floor turns under a pendulum', 'El suelo gira bajo un péndulo'), 3]].forEach(([x, y, who, what, from]) => { const f = t => .16 + .84 * rise(t, from); s.words(x, 128, 400, y, f, 'is-big is-gold'); s.words(x, 676, 440, who, f); s.words(x, 730, 420, what, f, 'is-small is-spare'); });
    s.words(800, 838, 1300, tr('Movements greatly enlarged', 'Movimientos muy ampliados'), null, 'is-small is-spare');
  },
};
