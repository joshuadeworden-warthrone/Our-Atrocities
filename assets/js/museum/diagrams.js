// The drawings. Each is made for a frame of 1600 x 900 and drawn from one number: where the film is between the lines of its scene (`at`, 2.5 = halfway through the third line).
// A film can bring drawings of its own: its data names a file, `"drawn": "galileo"` for drawings-galileo.js, which exports DRAWINGS made with the helpers below.
// Shapes are SVG. Words are HTML laid over it, so they wrap and stay readable on a phone. Every drawing is described in words in data/museum/<exhibition>.json.
import { clamp } from './timeline.js';

export const NS = 'http://www.w3.org/2000/svg', GOLD = '#d1ae75', INK = '#f3f0e9', DIM = '#8f9aa8', EARTH = '#5b4736';
export const E = (tag, attrs = {}, ...kids) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); el.append(...kids); return el; };
export const line = (d, stroke = INK, width = 3, more = {}) => E('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more });
export const rise = (at, from, span = .14) => clamp((at - from) / span), between = (at, from, to, span = .14) => Math.min(rise(at, from, span), clamp((to - at) / span));

function sheet() {
  const el = document.createElement('div'), svg = E('svg', { viewBox: '0 0 1600 900', 'aria-hidden': 'true' }); el.className = 'mu-drawing'; el.append(svg);
  const parts = [];
  return {
    el, svg,
    add(node, fn, into = svg) { into.append(node); if (fn) parts.push([node, fn]); return node; },
    words(x, y, width, text, fn, cls = '') {  // x, y: top middle, or top left with is-left. width in frame units
      const d = document.createElement('div'); d.className = 'mu-words ' + cls; d.textContent = text; d.style.cssText = `left:${x / 16}%;top:${y / 9}%;width:${width / 16}%`; el.append(d); if (fn) parts.push([d, fn]); return d;
    },
    render(at) { for (const [node, fn] of parts) { const v = fn(at); if (typeof v === 'number') { node.style.opacity = v; node.style.visibility = v ? '' : 'hidden'; } } },
  };
}
const draw = (from, span) => (path => at => { path.length_ ||= path.getTotalLength(); path.style.strokeDasharray = path.length_; path.style.strokeDashoffset = path.length_ * (1 - rise(at, from, span)); return at > from ? 1 : 0; });
export const inked = (s, d, from, span, colour, width) => { const p = line(d, colour, width); return s.add(p, draw(from, span)(p)); };

// One outline around several thick strokes that run into each other: a figure or a hand. Plain on purpose, a sketch of a position and not a picture of a body.
const outline = (strokes, fill, width = 5) => { const layer = (colour, more) => strokes.map(([d, w]) => line(d, colour, w + more)); return E('g', {}, ...layer(INK, width * 2), ...layer(fill, 0)); };
const CURLED = [['M612 392 l1 0', 128], ['M668 470 C664 540 706 600 790 628', 118], ['M690 446 C700 470 706 490 716 520', 84], ['M800 630 C850 590 868 530 858 462', 62], ['M858 462 C900 500 926 560 936 634', 44], ['M936 640 l28 -16', 34], ['M716 470 C752 492 786 488 796 462', 34], ['M796 462 C776 436 742 414 712 404', 30]];
const ON_BACK = [['M478 440 l1 0', 116], ['M560 440 L820 440', 128], ['M590 392 C640 330 700 326 706 398', 34], ['M590 488 C640 552 700 556 706 484', 34], ['M828 412 L1010 330', 58], ['M1010 330 L1096 476', 44], ['M828 470 L1004 424', 58], ['M1004 424 L1064 578', 44]];
const HAND = [['M1000 640 L1000 690', 104], ['M1040 640 L1040 690', 104], ['M970 612 L952 476', 34], ['M1006 604 L1000 440', 35], ['M1043 606 L1052 456', 34], ['M1076 622 L1102 506', 29], ['M962 676 L886 594', 36], ['M1020 700 L1020 742', 84]];

const DRAWINGS = {
  timespan(s, tr) {
    const x = y => 1500 - y / 300000 * 1400, w = 5300;
    s.add(E('rect', { x: 100, y: 470, height: 26, rx: 3, fill: '#46525f' }), at => null).setAttribute('width', x(w) - 100);
    const bar = s.svg.lastChild; s.add(E('g'), at => { bar.setAttribute('width', Math.max(0, (x(w) - 100) * rise(at, 2, .4))); return 1; });
    s.add(E('rect', { x: x(w), y: 440, width: 1500 - x(w), height: 86, rx: 3, fill: GOLD }), at => rise(at, 2.5));
    s.add(line(`M${(x(w) + 1500) / 2} 430 V330`, GOLD, 3), at => rise(at, 2.5));
    s.words(100, 520, 700, tr('Our species, about 300,000 years', 'Nuestra especie, unos 300.000 años'), at => rise(at, 2.05), 'is-left');
    s.words(1150, 220, 700, tr('Writing, a little over 5,000 years', 'La escritura, poco más de 5.000 años'), at => rise(at, 2.55), 'is-right is-gold');
    s.words(700, 380, 1100, tr('Nobody wrote down what they believed', 'Nadie escribió en qué creía'), at => rise(at, 3.1), 'is-big');
    s.words(800, 790, 1400, tr('Drawn to scale', 'Dibujado a escala'), at => rise(at, 2.2), 'is-small');
  },
  ladder(s, tr) {
    const rungs = [[690, tr('How it was made', 'Cómo se hizo'), 1.02], [560, tr('How people fed themselves', 'Cómo se alimentaban'), 1.36], [430, tr('How society was organized', 'Cómo se organizaba la sociedad'), 1.68], [300, tr('What people believed', 'En qué creían'), 2.1]];
    const steps = E('g'); s.add(steps, at => 1 - rise(at, 3.92, .12));
    s.add(line('M330 800 V200 M1270 800 V200', '#51647a', 8), at => rise(at, .15, .4), steps);
    rungs.forEach(([y, text, from], i) => {
      s.add(line(`M330 ${y} H1270`, i === 3 ? GOLD : '#8a98a8', 7), at => Math.max(.12 * rise(at, .3, .4), rise(at, from)), steps);
      s.words(800, y - 74, 900, text, at => Math.min(rise(at, from), 1 - rise(at, 3.92, .12)), i === 3 ? 'is-gold' : '');
    });
    s.words(800, 120, 900, tr('Hardest to reach', 'Lo más difícil de alcanzar'), at => between(at, 2.3, 3.95), 'is-small');
    s.words(800, 815, 900, tr('Easiest', 'Lo más fácil'), at => between(at, 1.1, 3.95), 'is-small');
    s.add(line('M1330 700 C1400 560 1400 420 1330 310 M1330 310 l6 34 M1330 310 l32 16', GOLD, 5), at => rise(at, 3.45), steps);
    s.words(1475, 455, 230, tr('What people do leaves traces', 'Lo que la gente hace deja huellas'), at => between(at, 3.5, 3.95), 'is-small is-gold');
    [[290, tr('What was found', 'Lo que se encontró'), tr('The object, the place, the date', 'El objeto, el lugar, la fecha'), 4.3], [800, tr('What people did', 'Lo que la gente hizo'), tr('Worked out from the find', 'Se deduce del hallazgo'), 4.52], [1310, tr('What they may have believed', 'Lo que quizá creían'), tr('Argued, seldom proved', 'Se argumenta, pocas veces se prueba'), 4.72]].forEach(([x, a, b, from], i) => {
      s.add(E('rect', { x: x - 215, y: 300, width: 430, height: 370, rx: 10, fill: i === 2 ? 'none' : '#141d28', stroke: i === 2 ? GOLD : '#51647a', 'stroke-width': 3, 'stroke-dasharray': i === 2 ? '4 14' : 'none', 'stroke-linecap': 'round' }), at => rise(at, from));
      s.words(x, 345, 380, a, at => rise(at, from), i === 2 ? 'is-gold' : ''); s.words(x, 510, 370, b, at => rise(at, from + .05), 'is-small');
    });
  },
  'grave-panga'(s, tr) {
    const free = f => at => at > 50 ? 0 : f(at);  // the close of the film shows the drawing without its labels
    s.add(E('ellipse', { cx: 760, cy: 480, rx: 330, ry: 300, fill: '#2a2119' }), at => rise(at, 1));
    s.add(E('ellipse', { cx: 760, cy: 480, rx: 330, ry: 300, fill: 'none', stroke: EARTH, 'stroke-width': 5 }), at => rise(at, 1));
    s.add(E('ellipse', { cx: 760, cy: 480, rx: 330, ry: 300, fill: 'none', stroke: GOLD, 'stroke-width': 5 }), free(at => between(at, 2.05, 2.95)));
    s.add(E('ellipse', { cx: 612, cy: 400, rx: 112, ry: 88, fill: '#d1ae7518', stroke: GOLD, 'stroke-width': 4, 'stroke-dasharray': '3 13', 'stroke-linecap': 'round', transform: 'rotate(-10 612 400)' }), free(at => rise(at, 3.2)));
    s.add(outline(CURLED, '#4d4338'), at => rise(at, 1.2, .35));
    s.words(1130, 250, 400, tr('A pit, dug on purpose', 'Una fosa, cavada a propósito'), free(at => between(at, 2.1, 4)), 'is-left');
    s.words(1130, 370, 400, tr('Filled soon after with different earth', 'Rellenada poco después con otra tierra'), free(at => between(at, 2.55, 4)), 'is-left is-small');
    s.words(60, 330, 330, tr('Perhaps a pillow', 'Quizá una almohada'), free(at => rise(at, 3.3)), 'is-left is-gold'); s.add(line('M395 372 L505 392', GOLD, 3), free(at => rise(at, 3.3)));
    s.words(1130, 420, 420, tr('About 78,000 years ago', 'Hace unos 78.000 años'), free(at => rise(at, 4.1)), 'is-left is-big');
    s.words(760, 815, 1400, tr('Our sketch of the position. Not a measured plan', 'Nuestro esquema de la posición. No es un plano medido'), at => rise(at, 1.2), 'is-small');
  },
  'grave-qafzeh'(s, tr) {
    s.add(E('rect', { x: 340, y: 210, width: 920, height: 480, rx: 170, fill: '#2a2119', stroke: EARTH, 'stroke-width': 5 }), at => rise(at, 1));
    // Lying on the back, head to the left, hands brought up to the chest, knees bent to one side
    s.add(outline(ON_BACK, '#4d4338'), at => rise(at, 1.1, .3));
    const antler = 'M676 404 C700 340 760 300 850 262 M722 340 C716 296 730 262 756 236 M776 304 C782 262 806 236 838 220 M676 470 C708 536 770 578 862 612 M724 534 C722 580 738 612 766 636 M786 572 C796 614 820 636 852 652';
    const a = line(antler, GOLD, 13); s.add(a, draw(2, .4)(a));
    s.words(1270, 160, 320, tr('Two deer antlers, touching the hands', 'Dos astas de ciervo que tocan las manos'), at => rise(at, 2.3), 'is-left is-gold'); s.add(line('M1255 215 L880 262', GOLD, 3), at => rise(at, 2.3));
    s.words(40, 160, 330, tr('Twelve or thirteen years old', 'Doce o trece años'), at => rise(at, 1.3), 'is-left'); s.add(line('M250 250 L440 395', INK, 2), at => rise(at, 1.3));
    s.words(800, 740, 1300, tr('An offering? To whom?', '¿Una ofrenda? ¿Para quién?'), at => rise(at, 4.05), 'is-big');
    s.words(800, 835, 1400, tr('Our sketch of the position. Not a measured plan', 'Nuestro esquema de la posición. No es un plano medido'), at => rise(at, 1.2), 'is-small');
  },
  pollen(s, tr) {
    const flower = (x, y, r, c, petals) => E('g', { transform: `translate(${x} ${y})` }, line(`M0 0 C10 60 -8 120 4 190`, '#5f7a63', 6), ...Array.from({ length: petals }, (_, i) => E('ellipse', { cx: 0, cy: -r * .72, rx: r * .3, ry: r * .6, fill: c, opacity: .85, transform: `rotate(${i * 360 / petals})` })), E('circle', { r: r * .28, fill: '#e9dcc0' }));
    const C = ['#d1ae75', '#8fa9d6', '#c98a92'], grain = (x, y, c, r = 13) => E('circle', { cx: x, cy: y, r, fill: c, stroke: '#0a1018', 'stroke-width': 2 });
    s.add(line('M800 190 V720', '#35404d', 3), at => rise(at, 3));
    s.add(line('M80 610 H740 M860 610 H1520', EARTH, 6), at => rise(at, 3));
    s.add(flower(400, 400, 74, C[0], 8), at => rise(at, 3.05));
    s.add(E('g', {}, ...[[372, 668], [398, 656], [424, 670], [386, 692], [412, 692], [400, 675]].map(p => grain(...p, C[0]))), at => rise(at, 3.25));
    [[950, 440, 0, 6], [1130, 400, 1, 7], [1310, 440, 2, 5]].forEach(([x, y, c, n], i) => s.add(flower(x, y - (i === 1 ? 0 : 20), 56, C[c], n), at => rise(at, 3.4 + i * .05)));
    const way = line('M948 330 C1000 250 1080 250 1128 312 C1180 250 1260 260 1306 334 C1380 380 1452 470 1440 606', INK, 3, {}); s.add(way, draw(3.55, .5)(way));
    s.add(line('M1404 610 C1404 700 1330 700 1300 740 C1290 790 1410 800 1430 742 C1452 700 1476 680 1476 610', EARTH, 6), at => rise(at, 3.5));
    s.add(E('g', {}, ...[[1340, 742, 0], [1362, 730, 1], [1384, 744, 2], [1352, 764, 2], [1376, 766, 0], [1398, 762, 1]].map(([x, y, c]) => grain(x, y, C[c]))), at => rise(at, 4.02));
    const bee = E('g', {}, E('ellipse', { rx: 26, ry: 16, fill: GOLD }), line('M-6 -15 V15 M8 -13 V13', '#2a2119', 6), E('ellipse', { cx: -4, cy: -20, rx: 13, ry: 18, fill: '#ffffff88', transform: 'rotate(-20)' }), E('ellipse', { cx: 12, cy: -19, rx: 11, ry: 16, fill: '#ffffff66', transform: 'rotate(18)' }));
    s.add(bee, at => { way.length_ ||= way.getTotalLength(); const p = way.getPointAtLength(way.length_ * rise(at, 3.55, .5)); bee.setAttribute('transform', `translate(${p.x} ${p.y})`); return between(at, 3.5, 4.3); });
    s.words(400, 125, 640, tr('Whole flowers leave one kind of pollen together', 'Las flores enteras dejan junto un solo tipo de polen'), at => rise(at, 3.2));
    s.words(1190, 125, 640, tr('Bees mix the pollen of different plants', 'Las abejas mezclan polen de plantas distintas'), at => rise(at, 3.6), 'is-gold');
    s.words(800, 800, 1500, tr('At Shanidar, about 23 percent of the clumps were mixed', 'En Shanidar, cerca del 23 por ciento de los grumos eran mixtos'), at => rise(at, 4.1));
  },
  'scale-lion'(s, tr, ctx) {
    const unit = 20, base = 780, x = cm => base - cm * unit, pic = ctx.film.pictures['lion-man'], file = pic.files.find(f => f[1] === 960) || pic.files[0];
    // In the photograph the figure stands from 1.5 to 98.5 percent of the height
    const h = 31.1 * unit / .97, w = h * file[1] / file[2], img = E('image', { x: 560 - w / 2, y: base - h * .985, width: w, height: h, href: ctx.base + file[0] });
    s.add(E('rect', { x: 560 - w / 2, y: base - h * .985, width: w, height: h, fill: '#6f6f6f' })); s.add(img, at => 1);
    s.add(line(`M330 ${x(0)} V${x(31.1)}` + [0, 10, 20, 30].map(c => ` M330 ${x(c)} h-26`).join(''), GOLD, 4), at => rise(at, 2.02));
    [0, 10, 20, 30].forEach(c => s.words(205, x(c) - 24, 180, c + ' cm', at => rise(at, 2.05), 'is-small is-right'));
    // The hand is drawn 372 units tall, from the tip of the middle finger to the wrist, and stands for 19 cm
    const o = outline(HAND, '#10171f', 4), k = 19 * unit / 372; o.setAttribute('transform', `translate(${1010 - 1010 * k} ${base - 786 * k}) scale(${k})`); s.add(o, at => rise(at, 2.2));
    s.words(1010, 200, 560, tr('31.1 centimeters tall', '31,1 centímetros de alto'), at => rise(at, 2.05), 'is-big');
    s.words(1170, 580, 330, tr('An adult hand, about 19 cm', 'Una mano adulta, unos 19 cm'), at => rise(at, 2.25), 'is-small is-left');
    s.words(1010, 285, 560, tr('More than 400 hours of carving', 'Más de 400 horas de talla'), at => rise(at, 2.55), 'is-gold');
  },
  beads(s, tr, ctx) {
    const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 900; s.el.insertBefore(canvas, s.svg);
    const g = canvas.getContext('2d'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // Two fields, head to head, wider at the shoulders and narrowing away. The rows bend, as beads sewn around a body do.
    const field = (n, x0, dir) => Array.from({ length: n }, (_, i) => { const row = i % 46, u = Math.floor(i / 46) / (n / 46), v = (row + .5) / 46 * 2 - 1, half = 205 * Math.pow(Math.sin(Math.PI * Math.min(.5, .1 + u * 1.7)), .8) * (1 - .52 * Math.pow(u, 1.6)); return [x0 + dir * (u * 640 + 26 * v * v * (1 - u)) + (rnd() - .5) * 5, 420 + v * half + Math.sin(u * 9 + v) * 5 + (rnd() - .5) * 4, .3 + rnd() * .7]; });
    const left = field(5000, 770, -1), right = field(5400, 830, 1); let drawn = -1;
    s.add(E('g'), at => {
      const p = clamp((at - 1.02) / .72), n = Math.round(p * 5400); if (n === drawn) return 1;
      if (n < drawn || drawn < 0) { g.clearRect(0, 0, 1600, 900); drawn = 0; }
      for (const f of [left, right]) for (let i = drawn; i < Math.min(n, f.length); i++) { const [x, y, a] = f[i]; g.fillStyle = `rgba(243,232,208,${a})`; g.fillRect(x - 1.7, y - 1.7, 3.4, 3.4); }
      drawn = n; return 1;
    });
    const big = n => n.toLocaleString(tr('en-US', 'es-ES'), { useGrouping: 'always' });
    s.words(440, 700, 560, tr('about ', 'unas ') + big(5000), at => rise(at, 1.5), 'is-big'); s.words(1160, 700, 560, tr('about ', 'unas ') + big(5400), at => rise(at, 1.6), 'is-big');
    s.words(800, 805, 1300, tr('Every dot is one bead', 'Cada punto es una cuenta'), at => rise(at, 1.05), 'is-small');
  },
  'newgrange-section'(s, tr) {
    const X = m => 200 + m * 38, Y = m => 690 - m * 38;  // meters from the door, meters above the ground there
    s.add(E('path', { d: `M60 ${Y(0)} C120 ${Y(9)} 420 ${Y(12)} 800 ${Y(12)} C1200 ${Y(12)} 1440 ${Y(8)} 1560 ${Y(0)} Z`, fill: '#26301f', stroke: '#4b5a40', 'stroke-width': 3 }));
    s.add(E('path', { d: `M${X(-3.4)} ${Y(0)} L${X(-.4)} ${Y(0)} L${X(18.9)} ${Y(2)} L${X(24.1)} ${Y(2)} L${X(24.1)} ${Y(4)} C${X(23.6)} ${Y(6.4)} ${X(22.4)} ${Y(8)} ${X(21.9)} ${Y(8)} L${X(21.1)} ${Y(8)} C${X(20.4)} ${Y(7.6)} ${X(19.6)} ${Y(5.6)} ${X(18.9)} ${Y(4.4)} L${X(9)} ${Y(3.1)} L${X(1)} ${Y(2.95)} L${X(-.6)} ${Y(2.95)} L${X(-.6)} ${Y(3.6)} L${X(-3.4)} ${Y(3.6)} Z`, fill: '#0b1016', stroke: '#8a7a66', 'stroke-width': 4, 'stroke-linejoin': 'round' }));
    s.add(E('rect', { x: X(-.5), y: Y(2.15), width: 34, height: 40, fill: '#8a7a66' }));  // the lintel between the door and the opening
    const beam = E('path', { d: `M${X(-5.2)} ${Y(2.75)} L${X(23.4)} ${Y(2.02)} L${X(20.6)} ${Y(2.02)} L${X(-5.2)} ${Y(2.45)} Z`, fill: '#ffcf70', opacity: .85 }), cut = E('clipPath', { id: 'mu-beam' }, E('rect', { x: 0, y: 0, width: 0, height: 900 }));
    s.svg.append(cut); beam.setAttribute('clip-path', 'url(#mu-beam)'); s.add(beam, at => { cut.firstChild.setAttribute('width', 1600 * rise(at, 2.2, 1.2)); return rise(at, 2.2, .1); });
    s.words(330, 180, 460, tr('Opening above the door', 'Abertura sobre la puerta'), at => rise(at, 2.1), 'is-gold'); s.add(line(`M300 262 L${X(-.6)} ${Y(2.7)}`, GOLD, 3), at => rise(at, 2.1));
    s.words(X(9.5), 715, 600, tr('Passage, 19 meters', 'Pasadizo, 19 metros'), at => rise(at, 2.02)); s.words(X(21.5), 715, 360, tr('Chamber', 'Cámara'), at => rise(at, 2.02));
    s.words(800, 815, 1580, tr('Side view, from published measurements. Slopes simplified', 'Vista lateral, con medidas publicadas. Pendientes simplificadas'), at => rise(at, 2.02), 'is-small');
  },
  'gobekli-plan'(s, tr) {
    const M = 46, X = m => 640 + m * M, Y = m => 440 + m * M, stone = '#8a7a66';  // meters from the middle
    s.add(E('ellipse', { cx: X(0), cy: Y(0), rx: 7.5 * M, ry: 7 * M, fill: '#2a2119', stroke: EARTH, 'stroke-width': 32 }), at => rise(at, 2.5));
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, x = X(Math.sin(a) * 6.9), y = Y(Math.cos(a) * 6.4); s.add(E('rect', { x: x - 7, y: y - 28, width: 14, height: 56, fill: stone, stroke: '#0a1018', 'stroke-width': 2, transform: `rotate(${-a * 180 / Math.PI} ${x} ${y})` }), at => rise(at, 2.55 + i * .015)); }
    for (const k of [-1, 1]) s.add(E('rect', { x: X(k * 1.35) - 10, y: Y(-.65), width: 20, height: 1.3 * M, fill: GOLD }), at => rise(at, 2.7));
    s.add(E('circle', { cx: X(3.1), cy: Y(1.6), r: 11, fill: INK }), at => rise(at, 2.85));
    s.add(line(`M${X(-7)} ${Y(7.9)} H${X(7)} M${X(-7)} ${Y(7.65)} v23 M${X(7)} ${Y(7.65)} v23`, GOLD, 3), at => rise(at, 2.6));
    s.words(X(0), 815, 1100, tr('About 14 meters. The white dot is a person', 'Unos 14 metros. El punto blanco es una persona'), at => rise(at, 2.6), 'is-gold');
    s.words(1040, 150, 520, tr('Two pillars of 5.5 meters, with arms, hands and belts', 'Dos pilares de 5,5 metros, con brazos, manos y cinturones'), at => rise(at, 2.7), 'is-left is-gold');
    s.words(1040, 470, 520, tr('A ring of smaller pillars. Eleven have been found', 'Un círculo de pilares menores. Se han hallado once'), at => rise(at, 2.8), 'is-left');
  },
  theories(s, tr) {
    [[620, 350, tr('The mind', 'La mente'), tr('We sense someone there', 'Sentimos que hay alguien'), 1.05, 480, 235], [980, 350, tr('The group', 'El grupo'), tr('Rites build trust', 'Los ritos crean confianza'), 2.05, 1120, 235], [800, 610, tr('Order', 'El orden'), tr('Gods who watch', 'Dioses que vigilan'), 3.05, 800, 655]].forEach(([x, y, a, b, from, tx, ty]) => {
      s.add(E('circle', { cx: x, cy: y, r: 262, fill: '#d1ae750e', stroke: GOLD, 'stroke-width': 3 }), at => .25 + .75 * rise(at, from));
      s.words(tx, ty, 330, a, at => rise(at, from), 'is-big'); s.words(tx, ty + 92, 300, b, at => rise(at, from + .1), 'is-small');
    });
    s.words(800, 385, 230, tr('Is it true? Not answered here', '¿Es verdad? Aquí no se responde'), at => rise(at, 4.1), 'is-gold is-small');
  },
};

export function diagram(shot, ctx) {
  const s = sheet(), tr = (en, es) => ctx.lang() === 'es' ? es : en; (ctx.drawings?.[shot.name] || DRAWINGS[shot.name])(s, tr, ctx); s.el.classList.add('is-' + shot.name);
  return { el: s.el, ready: Promise.resolve(), render: m => s.render(m.at) };
}
