// The signs of the ways of asking other than the tarot: our oracle cards, the runes, the lines of the I Ching and the figures of geomancy, with the arithmetic that belongs to them.
// Nothing here is chance: what came is given, and this file draws it. Names go in as text.
import { star, leaf, ring, rays, make, line, full, word, sheet } from './art.js';

// One plain thing for each oracle card, in the order of data/sanctuary-divination.json: [line, filled red, filled gold], drawn around the point 50, 80.
const waves = (y, n = 3) => Array.from({ length: n }, (_, i) => `M20 ${y + i * 9}Q27.5 ${y - 5 + i * 9} 35 ${y + i * 9}T50 ${y + i * 9}T65 ${y + i * 9}T80 ${y + i * 9}`).join('');
const THING = [
  [`M24 104Q24 122 50 122Q76 122 80 98Q66 102 58 98H34Q24 98 24 104ZM42 122L38 132H62L58 122M24 104Q12 98 16 110Q20 116 27 112${rays(76, 74, 17, 24, 9, -100, 200)}`, 'M24 104Q24 122 50 122Q76 122 80 98Q66 102 58 98H34Q24 98 24 104Z', 'M77 97Q68 86 76 66Q86 84 77 97Z'],
  [`M12 92Q50 44 88 92M12 104Q50 60 88 104M12 92V112M88 92V112M26 77V90M38 68V78M50 65V72M62 68V78M74 77V90${waves(120, 2)}`, 'M12 92Q50 44 88 92V104Q50 60 12 104Z', ''],
  ['M28 96H72V130H28ZM24 90H76V96H24ZM28 107H72M28 118H72M42 96V107M58 96V107M35 107V118M50 107V118M65 107V118M42 118V130M58 118V130M32 90V52M68 90V52M24 56L50 38L76 56M32 60H68M50 60V74M44 74H56L54 86H46Z', 'M24 56L50 38L76 56Z', 'M44 74H56L54 86H46Z'],
  [`M26 134V52Q26 34 50 34Q74 34 74 52V134ZM20 134H80M34 134V56Q34 44 50 42V128L34 134${ring(46, 90, 2)}`, 'M34 134V56Q34 44 50 42V128Z', 'M50 42Q66 44 66 56V134H50Z'],
  ['M14 82H86M50 82V62M50 98C38 98 36 112 50 118C64 112 62 98 50 98ZM50 118Q48 126 52 134M50 98V82M22 90h4M34 94h3M70 92h4M78 100h3M26 108h3M72 116h4', 'M50 98C38 98 36 112 50 118C64 112 62 98 50 98Z', leaf(50, 64, 20, -48) + leaf(50, 64, 20, 48)],
  ['M20 118Q22 100 50 100Q78 100 82 118Q78 130 50 130Q22 130 20 118ZM30 90Q32 76 52 76Q70 76 72 90Q68 100 50 100Q34 100 30 90ZM38 66Q40 54 50 54Q62 54 62 66Q60 76 50 76Q40 76 38 66Z', 'M30 90Q32 76 52 76Q70 76 72 90Q68 100 50 100Q34 100 30 90Z', ''],
  ['M44 40C70 54 30 72 48 90S26 116 22 134M56 40C84 56 46 72 64 90S80 118 78 134M50 58Q56 64 52 70M54 84Q60 92 54 102M44 112Q52 118 46 128M60 114Q66 122 62 130M14 60L22 46L30 60M74 62L82 46L90 62', 'M14 60L22 46L30 60ZM74 62L82 46L90 62Z', ''],
  [`${ring(50, 54, 14)}${ring(50, 54, 6)}M47 68V130H53V68M53 112H68V118H62V124H68V130H53M44 72H56`, '', 'M53 112H68V118H62V124H68V130H53Z'],
  ['M16 104Q16 72 50 72Q84 72 84 104Q84 116 50 116Q16 116 16 104ZM50 76V106M32 90Q50 96 68 90M22 126H78', 'M50 76Q56 90 50 106Q44 90 50 76ZM32 90Q50 86 68 90Q50 97 32 90Z', ''],
  ['M32 52H68V60H32ZM32 112H68V120H32ZM37 60V112M63 60V112M37 68H63M37 75H63M37 82H63M37 89H63M37 96H63M37 104H63M63 104C84 108 86 124 66 130S30 128 22 138', 'M37 62H63V110H37Z', ''],
  [`M18 104H82Q76 122 62 122H36Q22 122 18 104ZM48 104V40M48 44Q74 66 72 96H48M44 50Q26 72 24 96H44Z${waves(130, 2)}`, 'M48 44Q74 66 72 96H48Z', ''],
  ['M50 46C34 48 34 70 32 88Q30 102 22 110H78Q70 102 68 88C66 70 66 48 50 46ZM22 110V116H78V110M50 46V38M44 38a6 6 0 1 1 12 0M46 116a5 5 0 1 0 10 6M12 74Q6 90 12 104M88 74Q94 90 88 104', 'M22 110H78V116H22Z', ring(52, 122, 5)],
  [`M50 40C70 40 74 58 74 74S68 108 50 108S26 92 26 74S30 40 50 40ZM50 46C65 46 68 60 68 74S63 102 50 102S32 88 32 74S35 46 50 46ZM50 108V126M34 134Q36 126 50 126T66 134ZM40 82L56 58M46 90L62 66`, 'M34 134Q36 126 50 126T66 134Z', ''],
  [`M8 90Q28 66 50 82Q72 62 92 86M36 134C30 118 64 114 54 100Q48 92 56 83M66 134C62 118 78 112 62 99Q55 92 60 81M14 134Q10 112 8 90M92 86V134${rays(76, 52, 10, 15, 10)}`, 'M36 134C30 118 64 114 54 100Q48 92 56 83L60 81Q55 92 62 99C78 112 62 118 66 134Z', ring(76, 52, 7)],
  [`M46 104Q48 84 44 72M54 104Q52 84 58 70M50 84V56M14 104H86M46 104Q34 110 26 126M54 104Q66 110 74 126M50 104V132M40 108Q38 120 40 130M60 108Q62 120 60 130`, '', [[50, 46, 0], [36, 56, -40], [64, 56, 40], [28, 70, -75], [72, 70, 75], [42, 44, -18], [58, 44, 18], [32, 62, -60], [68, 62, 60], [50, 62, 0], [42, 66, -30], [58, 66, 30]].map(([x, y, a]) => leaf(x, y, 15, a)).join('')],
  ['M18 92H82Q78 122 50 122Q22 122 18 92ZM14 92Q30 86 50 90T86 92M22 100Q50 110 78 100M26 108Q50 118 74 108M12 100L24 96M88 100L76 96M30 118L24 128M70 118L76 128', '', [[36, 82, -10], [50, 78, 0], [64, 82, 10]].map(([x, y]) => `M${x} ${y - 13}C${x + 11} ${y - 12} ${x + 11} ${y + 8} ${x} ${y + 9}C${x - 11} ${y + 8} ${x - 11} ${y - 12} ${x} ${y - 13}Z`).join('')],
  ['M50 134V46M36 132Q40 96 28 66M64 132Q60 96 72 66M38 112H62M38 118H62', 'M37 110H63V120H37Z', [[50, 74, 0], [30, 88, -14], [70, 88, 14]].map(([x, y, a]) => [0, 9, 18, 27].map(d => leaf(x + a * d / 60, y - d, 12, a - 34) + leaf(x + a * d / 60, y - d, 12, a + 34)).join('') + leaf(x + a * .55, y - 32, 13, a)).join('')],
  ['M34 134L46 40M58 134L66 40M35.500 122H59M37 110H60M38.500 98H61M40 86H62M41.500 74H63M43 62H64M44.500 50H65M78 30V134M78 46H90M78 66H90M78 86H90M78 106H90M78 126H90M84 46V66M84 86V106M12 134H92', '', ''],
  [`M24 44H76V120H24ZM28 48H72V116H28ZM50 48V116M28 82H72M18 120H82V126H18`, '', `${star(62, 64, 9, 4)}${star(38, 60, 3, 4)}${star(36, 100, 3, 4)}${star(60, 98, 2.500, 4)}`],
  ['M16 80H84Q82 118 50 118Q18 118 16 80ZM16 80Q50 92 84 80Q50 68 16 80ZM38 118V126H62V118', 'M16 80Q50 92 84 80Q50 68 16 80Z', ''],
  [`${rays(50, 78, 26, 38, 8, 22.5)}`, '', `${star(50, 78, 28, 8, .4)}${[[20, 46], [80, 46], [20, 112], [80, 112]].map(([x, y]) => star(x, y, 5, 4)).join('')}`],
  ['M14 124Q30 112 50 116T86 124M22 132Q50 122 78 132M30 114Q34 104 44 104Q58 100 68 112M50 92C40 80 56 72 48 58M60 88C54 78 66 70 60 60M40 90C34 82 42 76 38 68', 'M30 114Q34 104 44 104Q58 100 68 112Q50 106 30 114Z', star(50, 108, 7, 8, .6)],
  [`M16 58H84V114H16ZM16 58L50 90L84 58M16 114L42 83M84 114L58 83`, ring(50, 90, 9), star(50, 90, 5, 5)],
  [`M10 112C24 98 32 118 46 106S70 96 90 104M10 124C26 112 36 130 50 119S76 110 90 117M14 134H88${waves(62, 4)}`, '', `${ring(74, 44, 8)}`]
];
export function oracle(i, name) {
  const [l, red, gold] = THING[i]; return sheet(make('rect', { width: 100, height: 172, fill: '#0f1414' }), line('M5 5H95V167H5Z', { 'stroke-width': .8 }), line('M5 20L20 5M80 5L95 20M95 152L80 167M20 167L5 152', { 'stroke-width': .5 }), ...[red && full(red, '#7a2024'), gold && full(gold, '#d9b979')].filter(Boolean), line(l), word(158, Math.min(8.4, 130 / name.length), name));
}

// The runes as strokes in a space 40 wide and 60 high, so that they look the same with every font
const RUNE = ['M10 58V2M10 22L30 8M10 36L30 22', 'M8 58V4L32 20V58', 'M12 58V2M12 16L30 30L12 44', 'M10 58V2M10 3L30 17M10 19L30 33', 'M10 58V2L30 16L10 30L30 58', 'M30 12L10 30L30 48', 'M6 8L34 52M34 8L6 52', 'M10 58V2L30 16L10 30', 'M8 58V2M32 58V2M8 22L32 38', 'M20 58V2M8 22L32 38', 'M20 58V2', 'M22 6L8 20L22 34M18 26L32 40L18 54',
  'M20 58V2L32 14M20 58L8 46', 'M32 6L20 16L8 2V58L20 44L32 54', 'M20 58V2M20 26L6 8M20 26L34 8', 'M28 2L10 20L30 38L12 58', 'M20 58V2M6 18L20 2L34 18', 'M10 58V2L30 16L10 30L30 44L10 58', 'M8 58V2L20 16L32 2V58', 'M8 58V2L32 26M32 58V2L8 26', 'M12 58V2L30 18', 'M20 12L34 30L20 48L6 30Z', 'M6 50V10L34 50V10Z', 'M8 58L30 24L20 8L10 24L32 58'];
const STONE = ['M50 8C78 6 92 30 90 62S76 118 48 116S8 92 10 58S24 10 50 8Z', 'M46 9C76 4 90 26 91 58S80 114 52 117S12 100 9 66S18 14 46 9Z', 'M54 8C80 10 93 36 89 66S68 119 44 115S6 86 11 54S30 6 54 8Z'];
const stone = (i, ...kids) => make('svg', { viewBox: '0 0 100 124', 'aria-hidden': 'true', focusable: 'false' }, make('path', { d: STONE[i % 3], fill: '#6f675c' }), make('path', { d: STONE[i % 3], fill: '#8c8376', transform: 'translate(4 3) scale(.92 .93)' }), make('path', { d: STONE[i % 3], fill: '#a0968700', stroke: '#c2b8a6', 'stroke-width': .8, opacity: .6, transform: 'translate(4 3) scale(.92 .93)' }), ...kids);
export const rune = i => stone(i, make('path', { d: RUNE[i], transform: 'translate(24 25) scale(1.24)', fill: 'none', stroke: '#3a0c10', 'stroke-width': 5.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), make('path', { d: RUNE[i], transform: 'translate(24 25) scale(1.24)', fill: 'none', stroke: '#8e2226', 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
export const blank = i => stone(i);  // A stone that lies face down

/* ---------- The I Ching ---------- */
export const whole = v => v % 2 === 1;  // 7 and 9 are whole lines, 6 and 8 broken ones
export const lines = got => got.map(v => +whole(v)).join('');  // As in data/sanctuary-iching.json, from the bottom up
export const turned = got => got.map(v => v === 6 ? 7 : v === 9 ? 8 : v);  // What the changing lines become
export function hexagram(got) {  // The lines so far, from the bottom up. A line still to come is a thin mark.
  const kids = [];
  for (let i = 0; i < 6; i++) { const y = 101 - i * 18, v = got[i];
    if (!v) { kids.push(line(`M10 ${y + 5}H110`, { 'stroke-width': .8, opacity: .35, 'stroke-dasharray': '2 5' })); continue; }
    const fill = v === 6 || v === 9 ? '#d9b979' : '#ecdfc6'; for (const [x, w] of whole(v) ? [[10, 100]] : [[10, 43], [67, 43]]) kids.push(make('rect', { x, y, width: w, height: 10, rx: 1.2, fill }));
    if (v === 9) kids.push(make('circle', { cx: 60, cy: y + 5, r: 3.4, fill: '#1c090b' })); if (v === 6) kids.push(make('path', { d: `M57 ${y + 2}l6 6m0-6l-6 6`, stroke: '#d9b979', 'stroke-width': 1.6, fill: 'none' })); }
  return make('svg', { viewBox: '0 0 120 122', 'aria-hidden': 'true', focusable: 'false' }, ...kids);
}
export function coins(v) {  // Three coins that add up to v: heads count 3, tails 2
  return Array.from({ length: 3 }, (_, i) => { const heads = i < v - 6; return make('svg', { viewBox: '0 0 60 60', 'aria-hidden': 'true', focusable: 'false' }, make('path', { d: `${ring(30, 30, 27)}M22 22H38V38H22Z`, 'fill-rule': 'evenodd', fill: heads ? '#c9a05c' : '#8a6a3c' }), line(`${ring(30, 30, 23)}M20 20H40V40H20Z${heads ? rays(30, 30, 16, 21, 8) : ''}`, { stroke: '#3b2814', 'stroke-width': 1.4 })); });
}

/* ---------- Geomancy ---------- */
const add = (a, b) => a.map((n, i) => (n + b[i]) % 2 ? 1 : 2);
export function chart(got) {  // Fifteen figures from sixteen counts: four Mothers, four Daughters, four Nieces, two Witnesses and the Judge. Each is four rows of one or two points, from the top.
  const m = [0, 1, 2, 3].map(i => got.slice(i * 4, i * 4 + 4).map(n => n % 2 ? 1 : 2)), d = [0, 1, 2, 3].map(j => m.map(f => f[j])), e = [...m, ...d];
  for (let i = 0; i < 14; i += 2) e.push(add(e[i], e[i + 1])); return e;
}
export const figure = rows => make('svg', { viewBox: '0 0 40 72', 'aria-hidden': 'true', focusable: 'false' }, ...[...rows].flatMap((n, i) => (+n === 1 ? [20] : [9, 31]).map(x => make('circle', { cx: x, cy: 9 + i * 18, r: 4.6, fill: '#ecd9b0' }))));
export { line, make, ring };
