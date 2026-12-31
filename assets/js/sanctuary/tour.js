// Being shown around: a short walk around the circle for someone new, and one line of help the first time someone stands at a station. Nobody has to take it, and it can be taken again from Settings.
// The room stays as it is and nothing is used, set down or saved, apart from which stations have had their line. Fetched when it is needed, so its words are here in both languages.
import { lang } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;
const STEPS = [
  ['middle', 'You stand in the middle', 'Estás en el centro', 'Four stations stand around you, and each looks toward you. Drag, or use the arrow keys, to turn. The round compass takes you to a station and shows which way you look.', 'Cuatro estaciones te rodean, y cada una mira hacia ti. Arrastra, o usa las flechas, para girar. La brújula redonda te lleva a una estación y muestra hacia dónde miras.', 'Four stations stand around you. The buttons with their names take you to each one.', 'Cuatro estaciones te rodean. Los botones con sus nombres te llevan a cada una.'],
  ['altar', 'The main altar', 'El altar principal', 'Set out candles, flowers, a stone or a name, and light what you like. Guided practices take place here too. Whatever you arrange stays as you left it.', 'Pon velas, flores, una piedra o un nombre, y enciende lo que quieras. Las prácticas guiadas también tienen lugar aquí. Lo que dispongas queda como lo dejaste.'],
  ['desk', 'The Grimoire', 'El Grimorio', 'Read and write here. The desk holds your journal, a book you fill and bind yourself, lessons, three old books of magic, and an encyclopedia of objects and symbols with its sources.', 'Aquí se lee y se escribe. En la mesa están tu diario, un libro que llenas y encuadernas tú, lecciones, tres libros antiguos de magia y una enciclopedia de objetos y símbolos con sus fuentes.'],
  ['studio', 'The Ritual Studio', 'El Estudio de rituales', 'Write a practice of your own, step by step. The Apothecary beside it tells what a herb or a stone has meant to people. What you gather lies on a tray, which you can send to the altar.', 'Escribe una práctica propia, paso a paso. La botica de al lado cuenta qué ha significado una hierba o una piedra para la gente. Lo que reúnes queda en una bandeja que puedes enviar al altar.'],
  ['signs', 'Divination', 'Adivinación', 'Tarot, runes, the I Ching and other ways that people have asked questions. The draw is honest chance. Nothing here can tell the future, and nothing here claims to.', 'Tarot, runas, el I Ching y otras formas en que la gente ha hecho preguntas. Lo que sale es puro azar. Nada de lo que hay aquí puede adivinar el futuro, ni dice que pueda.'],
  ['middle', 'Where would you like to begin?', '¿Por dónde quieres empezar?', 'You can go to any of these at any time, or just look around.', 'Puedes ir a cualquiera de estas partes cuando quieras, o solo mirar.']
];
const HINT = {
  desk: ['The open book on the desk is yours to write in. To read, choose a lesson, an old book or the encyclopedia.', 'El libro abierto de la mesa es tuyo para escribir. Para leer, elige una lección, un libro antiguo o la enciclopedia.'],
  studio: ['Begin with an empty practice, or change a guided one. Nothing happens on the altar until you begin the practice.', 'Empieza con una práctica vacía o cambia una guiada. En el altar no pasa nada hasta que empieces la práctica.'],
  cards: ['Choose a way of asking. You can write your question or leave it out, and a reading is kept only when you keep it.', 'Elige una forma de preguntar. Puedes escribir tu pregunta o no, y una lectura se guarda solo si la guardas tú.']
};
const POST = { desk: 'desk', studio: 'studio', cards: 'signs' };

export function tour({ el, btn, app, state, flat, visit, draw, save, go, home }) {
  let at = null; const last = STEPS.length - 1, on = () => at !== null, heading = () => app.querySelector('.s-now h2')?.focus({ preventScroll: true });
  let own = false; function to(n) { at = n; own = true; visit(STEPS[n][0]); own = false; draw(); heading(); }  // Without 3D the middle is at the altar, and the words must not follow it there
  function stop() { at = null; draw(); home(); }
  const away = k => { at = null; draw(); go(k); };
  return { on, start: () => to(0), drop() { at = null; }, esc: () => on() && (stop(), true),
    // Someone took the compass, or selected a station in the picture: the words follow them.
    came(p) { if (own || !on() || STEPS[at][0] === p) return; at = p === 'middle' ? 0 : STEPS.findIndex(s => s[0] === p); },
    card() {
      if (!on()) return null; const [post, en, es, a, b, fa, fb] = STEPS[at], end = at === last, plain = flat() && fa;
      return el('section', { class: 's-now is-tour', 'aria-label': say('Being shown around', 'Un recorrido') }, el('header', {}, el('p', {}, end ? '' : `${at + 1} ${say('of', 'de')} ${last}`), btn(say('End', 'Terminar'), stop, { class: 's-link' })),
        flat() && post !== 'middle' ? el('img', { src: `assets/sanctuary/station-${post}.webp`, alt: '', width: 640, height: 480 }) : '', el('h2', { tabindex: -1 }, say(en, es)), el('p', { class: 's-say' }, plain ? say(fa, fb) : say(a, b)),
        end ? el('ul', { class: 's-three' }, [['learn', 'Learn', 'Aprender', 'Lessons, old books and the encyclopedia', 'Lecciones, libros antiguos y la enciclopedia'], ['practice', 'Practice', 'Practicar', 'Guided practices, step by step', 'Prácticas guiadas, paso a paso'], ['own', 'Make it yours', 'Hazlo tuyo', 'Your first altar, in three short steps', 'Tu primer altar, en tres pasos cortos']].map(([k, x, y, p, q]) => el('li', {}, btn([el('b', {}, say(x, y)), el('span', {}, say(p, q))], () => away(k), { 'data-way': k })))) : '',
        el('div', { class: 's-steps' }, at > 0 && btn(say('Back', 'Atrás'), () => to(at - 1), { class: 's-link' }), end ? btn(say('Just look around', 'Solo mirar'), stop, { class: 's-act s-next' }) : [btn(say('Stay here', 'Quedarme aquí'), () => { const p = post; at = null; draw(); p === 'middle' ? home() : go('stay', p); }), btn(say('Next', 'Siguiente'), () => to(at + 1), { class: 's-act s-next' })]));
    },
    // One line at the top of a station's list. It is gone for good once it was dismissed, or once someone comes back to the station.
    hint(k) { const S = state(), p = POST[k]; if (!p || S.hints.includes(p)) return null; return el('p', { class: 's-first' }, el('span', {}, say(...HINT[k])), btn(say('Got it', 'Entendido'), () => { S.hints.push(p); save(); draw(); app.querySelector('.s-panel h2')?.focus({ preventScroll: true }); }, { class: 's-link' })); }
  };
}
