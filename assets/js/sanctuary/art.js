// The Gold line deck and the back of every card, drawn by code. Signs only: no people, no faces, no letters that belong to a faith.
// All shapes are written here, and a card's name goes in as text.
const NS = 'http://www.w3.org/2000/svg', R = n => (n * Math.PI) / 180, f = n => +n.toFixed(2);
const at = (x, y, r, a) => `${f(x + r * Math.sin(R(a)))} ${f(y - r * Math.cos(R(a)))}`;
const ring = (x, y, r) => `M${f(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const rays = (x, y, a, b, n, from = 0, sweep = 360) => Array.from({ length: n }, (_, i) => { const t = from + i * sweep / (sweep === 360 ? n : n - 1); return `M${at(x, y, a, t)}L${at(x, y, b, t)}`; }).join('');
const star = (x, y, r, n, inner = .42) => 'M' + Array.from({ length: n * 2 }, (_, i) => at(x, y, i % 2 ? r * inner : r, i * 180 / n)).join('L') + 'Z';
const leaf = (x, y, r, a) => { const [p, q] = [at(x, y, r * .62, a - 32), at(x, y, r * .62, a + 32)], e = at(x, y, r, a); return `M${x} ${y}Q${p} ${e}Q${q} ${x} ${y}Z`; };

// Each sign is [line, filled red, filled gold], drawn around the point 50, 80.
const TRUMP = [
  [`M14 128L46 118L52 126L49 138L54 146M22 121L62 60M62 60q14-4 17 8q-3 14-17 12q-11-3 0-20Z${ring(26, 44, 8)}${rays(26, 44, 12, 17, 12)}`, 'M62 60q14-4 17 8q-3 14-17 12q-11-3 0-20Z', ''],
  ['M50 128V62M50 42c-7-10-22-9-22 0s15 10 22 0s22-10 22 0s-15 9-22 0ZM30 128H70M36 116h6M58 116h6', '', `${star(50, 57, 6, 4)}`],
  ['M24 128V48M34 128V48M66 128V48M76 128V48M20 48H38M62 48H80M20 128H38M62 128H80M38 58Q50 68 62 58M38 66Q50 76 62 66', 'M38 58Q50 68 62 58V104Q50 96 38 104Z', 'M58 34a14 14 0 1 1-16 0a11 11 0 0 0 16 0Z'],
  [`M50 132V70M34 132Q36 100 30 82M66 132Q64 100 70 82`, '', [[50, 66], [30, 80], [70, 80]].map(([x, y]) => [0, 9, 18, 27].map(d => leaf(x, y - d + 14, 12, -38) + leaf(x, y - d + 14, 12, 38)).join('') + leaf(x, y - 12, 13, 0)).join('')],
  ['M30 130V74H70V130ZM30 90H70M22 130H78M50 74V54M50 54C34 34 14 48 22 62c5 8 15 3 12-4M50 54C66 34 86 48 78 62c-5 8-15 3-12-4', 'M40 100H60V130H40Z', `${star(50, 50, 7, 4)}`],
  [`M32 124L64 60M68 124L36 60${ring(67, 53, 9)}${ring(33, 53, 9)}M36 116l-9-5M41 106l-7-4M64 116l9-5M59 106l7-4`, '', `${star(50, 40, 6, 4)}`],
  [`${ring(39, 92, 21)}${ring(61, 92, 21)}${rays(50, 46, 11, 17, 12)}`, 'M50 74.100a21 21 0 0 1 0 35.800a21 21 0 0 1 0-35.800Z', ring(50, 46, 7)],
  [`${ring(33, 116, 15)}${ring(67, 116, 15)}${rays(33, 116, 3, 15, 8)}${rays(67, 116, 3, 15, 8)}M26 92H74V74H26ZM30 74V50M70 74V50M24 50Q50 30 76 50Z`, 'M26 74H74V92H26Z', `${star(50, 83, 6, 8)}${star(50, 60, 6, 5)}`],
  [`${ring(50, 90, 16)}${Array.from({ length: 16 }, (_, i) => `M${at(50, 90, 18, i * 22.5)}Q${at(50, 90, 27, i * 22.5 + 16)} ${at(50, 90, i % 2 ? 31 : 38, i * 22.5 + 4)}`).join('')}M50 43c-5-7-16-7-16 0s11 7 16 0s16-7 16 0s-11 7-16 0Z`, ring(50, 90, 12), `${star(50, 90, 8, 4)}`],
  ['M50 34V46M42 46H58M36 62L42 46M64 62L58 46M36 62H64V112H36ZM32 112H68V120H32ZM44 34a6 6 0 1 1 12 0', '', `${star(50, 87, 15, 6)}`],
  [`${ring(50, 82, 34)}${ring(50, 82, 26)}${ring(50, 82, 7)}${rays(50, 82, 7, 26, 8)}${rays(50, 82, 34, 39, 8, 22.5)}`, ring(50, 82, 7), ''],
  ['M50 38V126M34 126H66M22 56H78M22 56L12 92M22 56L32 92M78 56L68 92M78 56L88 92', 'M12 92H32Q30 103 22 103T12 92ZM68 92H88Q86 103 78 103T68 92Z', 'M50 34L55 44L50 54L45 44Z'],
  [`M18 38H82M26 38V132M74 38V132M50 38V62M50 62L62 80H38ZM50 80V98${ring(50, 108, 9)}`, 'M50 62L62 80H38Z', rays(50, 108, 13, 18, 12).replace(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/g, (_, a, b, c, d) => ring(+c, +d, 1.1))],
  [`M16 126H84M20 126V74H32V126M68 126V74H80V126M18 74H34M66 74H82M36 126a14 14 0 0 1 28 0M12 134H88M24 142H76${rays(50, 126, 18, 26, 7, -72, 144)}`, 'M36 126a14 14 0 0 1 28 0Z', 'M50 40q14 18 0 36q-14-18 0-36Z'],
  ['M18 58H42Q42 76 30 78Q18 76 18 58ZM30 78V92M22 92H38M58 92H82Q82 110 70 112Q58 110 58 92ZM70 112V126M62 126H78M38 66C60 66 54 84 68 92M36 70C54 72 50 86 63 92', '', 'M18 58H42Q41 64 39 67Q30 62 19 66Z'],
  [`M50 60C36 58 28 48 30 34C38 46 44 46 50 46C56 46 62 46 70 34C72 48 64 58 50 60Z${[0, 1, 2].map(i => `M${34 + i * 4} ${78 + i * 16}a9 7 0 1 0 ${24 - i * 0} 0a9 7 0 1 0 -24 0Z`).join('')}`, 'M50 60C36 58 28 48 30 34C38 46 44 46 50 46C56 46 62 46 70 34C72 48 64 58 50 60Z', ''],
  ['M34 132V74H66V132ZM28 132H72M34 74L31 66H69L66 74M46 96a4 4 0 0 1 8 0V106H46ZM40 58L52 42L66 50L62 60ZM22 104l-5 5M80 98l5 6M20 84l-6 2', '', 'M82 30L60 62L68 64L52 92L78 60L69 58Z'],
  [`${rays(50, 66, 24, 30, 8, 22.5)}M20 122Q35 114 50 122T80 122M26 132Q38 125 50 132T74 132`, '', `${star(50, 66, 22, 8, .4)}${[[22, 42], [78, 42], [18, 74], [82, 74], [30, 98], [70, 98]].map(([x, y]) => star(x, y, 4, 4)).join('')}`],
  ['M16 126L30 126V92H20V126M84 126H70V92H80V126M50 134C44 122 58 114 50 104M34 88v5M44 94v5M56 94v5M66 88v5', '', 'M60 34a24 24 0 1 0 6 38a20 20 0 1 1-6-38Z'],
  [`${ring(50, 80, 18)}${Array.from({ length: 12 }, (_, i) => i % 2 ? `M${at(50, 80, 21, i * 30)}L${at(50, 80, 37, i * 30)}` : `M${at(50, 80, 21, i * 30 - 7)}L${at(50, 80, 39, i * 30)}L${at(50, 80, 21, i * 30 + 7)}`).join('')}`, '', ring(50, 80, 13)],
  ['M24 44.500L60.500 81.500Q70 92 64 108L90 82Q74 88 63.500 78.500L26.500 42ZM21 46L28 39M34 54.500V94L42 88L50 94V71', 'M34 54.500V94L42 88L50 94V71Z', 'M64 108L90 82Q88 102 64 108Z'],
  [`M50 40C74 40 80 60 80 82S74 124 50 124S20 104 20 82S26 40 50 40Z`, 'M44 124L50 118L56 124L50 130ZM44 40L50 34L56 40L50 46Z', Array.from({ length: 22 }, (_, i) => { const a = i * 360 / 22 + 8, x = 50 + 30 * Math.sin(R(a)), y = 82 - 42 * Math.cos(R(a)); return leaf(f(x), f(y), 9, a + 70); }).join('') + star(50, 82, 14, 4)]
];
// One sign of each suit, about 20 wide and 28 high around 0, 0
const SUIT = {
  w: ['M0 14V-13M0 4C-5 3-6-1-6-3C-2-3 0 0 0 4M0-3C5-4 6-8 6-10C2-10 0-7 0-3M-3 14H3', 'M0-13C-3-16-2-19 0-21C2-19 3-16 0-13Z'],
  c: ['M-9-11H9Q9 2 0 4Q-9 2-9-11ZM0 4V12M-6 13H6', 'M-9-11H9Q8.500-6 7-3Q0-7-7-3Q-8.500-6-9-11Z'],
  s: ['M0 16V9M-7 8H7M-2 8V-13L0-18L2-13V8', 'M0 19L-2 16H2Z'],
  p: [ring(0, 0, 10) + ring(0, 0, 7.5), star(0, 0, 6, 4, .36)]
};
const SPOTS = { 1: [[50, 82, 2.5]], 2: [[50, 56], [50, 112]], 3: [[50, 48], [50, 84], [50, 120]], 4: [[32, 58], [68, 58], [32, 110], [68, 110]] };
SPOTS[5] = [...SPOTS[4], [50, 84]]; SPOTS[6] = [34, 66].flatMap(x => [48, 84, 120].map(y => [x, y])); SPOTS[7] = [...[30, 70].flatMap(x => [48, 84, 120].map(y => [x, y, .86])), [50, 66, .86]]; SPOTS[8] = [32, 68].flatMap(x => [44, 70.5, 97, 123.5].map(y => [x, y, .8]));
SPOTS[9] = [28, 50, 72].flatMap(x => [48, 84, 120].map(y => [x, y, .84])); SPOTS[10] = [...[26, 74].flatMap(x => [44, 70.5, 97, 123.5].map(y => [x, y, .78])), [50, 57, .78], [50, 110, .78]];
const COURT = {  // Page, knight, queen, king: a feather, a horseshoe, a round crown, a pointed crown
  11: 'M38 56Q44 32 66 30Q66 48 42 54M38 58L58 38', 12: 'M38 56C28 34 40 26 50 26S72 34 62 56L56 54C62 40 58 33 50 33S38 40 44 54Z', 13: `M32 54H68V48H32ZM32 48Q30 34 36 32Q40 42 43 42Q46 28 50 28Q54 28 57 42Q60 42 64 32Q70 34 68 48`, 14: 'M30 54H70V48H30ZM30 48L26 28L40 40L50 24L60 40L74 28L70 48'
};
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

const make = (tag, props, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; };
const line = (d, more = {}) => make('path', { d, fill: 'none', stroke: '#d9b979', 'stroke-width': 1.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more }), full = (d, c) => make('path', { d, fill: c });
const word = (y, size, text) => { const e = make('text', { x: 50, y, 'text-anchor': 'middle', 'font-size': size, fill: '#ecd9b0', 'font-family': '"Source Serif 4",Georgia,serif' }); e.textContent = text; return e; };
const sheet = (...kids) => make('svg', { viewBox: '0 0 100 172', 'aria-hidden': 'true', focusable: 'false' }, ...kids);

export { star, leaf, ring, rays, make, line, full, word, sheet };  // Also used by signs.js

export function face(id, name) {
  const suit = id[0], n = +id.slice(1), g = [make('rect', { width: 100, height: 172, fill: '#12100f' }), line('M5 5H95V167H5Z', { 'stroke-width': .8 }), line('M7.500 7.500H92.500V164.500H7.500Z', { 'stroke-width': .35 })];
  if (suit === 'm') { const [l, red, gold] = TRUMP[n]; if (red) g.push(full(red, '#8e2226')); if (gold) g.push(full(gold, '#d9b979')); g.push(line(l), word(22, 9, ROMAN[n])); }
  else {
    const [l, gold] = SUIT[suit], put = (x, y, k0) => { const k = n > 2 && n < 11 && (suit === 'w' || suit === 's') ? k0 * .8 : k0; return make('g', { transform: `translate(${x} ${y}) scale(${k})` }, full(gold, suit === 'c' ? '#8e2226' : '#d9b979'), line(l, { 'stroke-width': f(1.05 / k) })); };
    if (n > 10) g.push(full(COURT[n] + (n === 11 ? 'Z' : ''), n === 12 ? '#12100f' : '#8e2226'), line(COURT[n]), put(50, 98, 1.9)); else { for (const [x, y, k = 1] of SPOTS[n]) g.push(put(x, y, k)); if (n > 1) g.push(word(22, 9, ROMAN[n])); }
  }
  g.push(word(158, Math.min(8.4, 150 / name.length), name)); return sheet(...g);
}
// The back carries the golden eye of this site. Every line on it has a partner on the other side of the middle, so the card looks the same both ways up and gives nothing away.
export function back() {
  const net = [], X = 50, Y = 86, lid = (w, h) => `M${X - w} ${Y}Q${X} ${Y - h} ${X + w} ${Y}Q${X} ${Y + h} ${X - w} ${Y}Z`; for (let i = -8; i <= 18; i++) net.push(`M${i * 10 - 96} 172L${i * 10 + 76} 0M${i * 10 - 96} 0L${i * 10 + 76} 172`);
  const both = d => [d, make('g', { transform: `rotate(180 ${X} ${Y})` }, d.cloneNode(true))], beam = rays(X, Y, 34, 47, 9, -56, 112) + rays(X, Y, 34, 41, 8, -49, 98);
  return sheet(make('rect', { width: 100, height: 172, fill: '#4d1115' }), line(net.join(''), { 'stroke-width': .35, opacity: .5 }), make('path', { d: 'M0 0H100V172H0ZM8 8V164H92V8Z', fill: '#3a0c10', 'fill-rule': 'evenodd' }), line('M5 5H95V167H5ZM8 8H92V164H8Z', { 'stroke-width': .7 }),
    ...both(full(leaf(16, 16, 11, 135) + leaf(84, 16, 11, 225), '#d9b979')), make('ellipse', { cx: X, cy: Y, rx: 40.5, ry: 52, fill: '#2c080b', stroke: '#d9b979', 'stroke-width': .9 }), line(lid(38, 57), { 'stroke-width': .4, opacity: .7 }),
    ...both(line(beam, { 'stroke-width': .7 })), full(lid(36, 44), '#d9b979'), full(lid(30.5, 34), '#170507'), full(ring(X, Y, 16), '#d9b979'), full(ring(X, Y, 14.2), '#5c1318'), line(rays(X, Y, 8, 13.2, 24), { 'stroke-width': .55 }), full(ring(X, Y, 7), '#120405'), full(star(X, Y, 6, 8, .4), '#ecd9b0'));
}
