// The 78 cards and the only place where chance enters, for the tarot and for every other way of asking. No other file may choose, change or put back anything that was drawn.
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

// The other ways of asking. Each rule here is explained to the visitor, in "fair" in data/sanctuary-divination.json.
export function mix(n, source = crypto) {  // The numbers 0 to n-1 in an order that is as likely as any other
  const all = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = below(i + 1, source); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}
// One line of the I Ching: 6 and 9 change, 7 and 8 stay. Three coins, each 2 or 3; or the known chances of counting yarrow stalks, 1, 5, 7 and 3 in 16.
export const line = (way, source = crypto) => way === 'yarrow' ? [6, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9][below(16, source)] : 6 + below(2, source) + below(2, source) + below(2, source);
export const dots = (source = crypto) => 9 + below(8, source);  // How many dots are in one line of a geomantic chart: 9 to 16, so odd and even are equally likely
