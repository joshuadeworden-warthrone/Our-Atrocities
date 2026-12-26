// The 78 cards and the only place where chance enters. No other file may choose, change or put back a card.
export const CARDS = ['m', 'w', 'c', 's', 'p'].flatMap(s => Array.from({ length: s === 'm' ? 22 : 14 }, (_, i) => s + String(s === 'm' ? i : i + 1).padStart(2, '0')));

// A whole number from 0 to n-1, each equally likely. The browser's secure random source gives 32 bits; the few values at the top
// that would make small numbers a little more likely are thrown away and drawn again.
export function below(n, source = crypto) {
  const top = Math.floor(2 ** 32 / n) * n, box = new Uint32Array(1);
  do source.getRandomValues(box); while (box[0] >= top);
  return box[0] % n;
}
// Fisher and Yates: every order of the 78 cards is equally likely. A card upside down carries an r, as in m00r.
export function shuffle(reversed, source = crypto) {
  const deck = [...CARDS];
  for (let i = deck.length - 1; i > 0; i--) { const j = below(i + 1, source); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck.map(c => reversed && below(2, source) ? c + 'r' : c);
}
export const card = code => ({ id: code.slice(0, 3), reversed: code.endsWith('r') });
export const whole = list => Array.isArray(list) && list.length === CARDS.length && list.every(c => typeof c === 'string' && /^[mwcsp]\d\dr?$/.test(c)) && new Set(list.map(c => c.slice(0, 3))).size === CARDS.length && list.every(c => CARDS.includes(c.slice(0, 3)));
