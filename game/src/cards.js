// Kentongan Clash card catalogue: every card the night watch can play.
// A card is told apart by colour AND shape (its suit glyph), never by text alone:
//   strike = red triangle, guard = blue shield, trick = gold star, heal = green cross.
// `text` is what the card does in plain words; the numbers beside it are what the
// engine actually applies, so the printed card and the rules can never drift apart.

export const SUITS = {
  strike: { glyph: '▲', colour: '#e5484d', dark: '#8f1d22', label: 'STRIKE' },
  guard:  { glyph: '⛨', colour: '#3e8ef7', dark: '#1c4f96', label: 'GUARD' },
  trick:  { glyph: '★', colour: '#f5b301', dark: '#96690a', label: 'TRICK' },
  heal:   { glyph: '✚', colour: '#46c26a', dark: '#1f7a3d', label: 'REST' },
};

export const CARDS = {
  pukul: {
    id: 'pukul', name: 'Pukul Kentongan', sub: 'Beat the kentongan', suit: 'strike', cost: 1,
    damage: 4, alarm: 1, icon: 'kentongan',
    text: 'Deal 4 damage.\nAlarm +1.',
  },
  beruntun: {
    id: 'beruntun', name: 'Kentongan Beruntun', sub: 'Rapid-fire beats', suit: 'strike', cost: 2,
    hits: [3, 3, 3], alarm: 2, icon: 'kentongan3',
    text: 'Hit 3x for 3.\nAlarm +2.',
  },
  teriak: {
    id: 'teriak', name: 'Teriak Maling!', sub: 'Shout "thief!"', suit: 'strike', cost: 2,
    shout: true, icon: 'shout',
    text: 'Damage 4+Alarm.\n8+: DOUBLE!\nAlarm resets.',
  },
  obor: {
    id: 'obor', name: 'Obor Kampung', sub: 'Village torch', suit: 'strike', cost: 2,
    damage: 6, burn: 2, icon: 'torch',
    text: 'Deal 6 damage.\nBurn 2, twice.',
  },
  sarung: {
    id: 'sarung', name: 'Sarung Pelindung', sub: 'Sarong shield', suit: 'guard', cost: 1,
    block: 7, icon: 'sarong',
    text: 'Gain 7 Block.',
  },
  pos: {
    id: 'pos', name: 'Pos Ronda Siaga', sub: 'Guard post ready', suit: 'guard', cost: 2,
    block: 11, alarm: 1, icon: 'post',
    text: 'Gain 11 Block.\nAlarm +1.',
  },
  senter: {
    id: 'senter', name: 'Senter Sorot', sub: 'Flashlight beam', suit: 'trick', cost: 1,
    damage: 2, reveal: true, icon: 'torchlight',
    text: 'Deal 2 damage.\nReveal its hand.',
  },
  kopi: {
    id: 'kopi', name: 'Kopi Tubruk', sub: 'Strong black coffee', suit: 'trick', cost: 0,
    energy: 1, draw: 1, icon: 'coffee',
    text: '+1 Semangat.\nDraw 1 card.',
  },
  lari: {
    id: 'lari', name: 'Lari Keliling', sub: 'Run the rounds', suit: 'trick', cost: 1,
    draw: 2, alarm: 1, icon: 'run',
    text: 'Draw 2 cards.\nAlarm +1.',
  },
  nasi: {
    id: 'nasi', name: 'Nasi Bungkus', sub: 'Wrapped rice parcel', suit: 'heal', cost: 1,
    heal: 6, icon: 'rice',
    text: 'Heal 6 HP.',
  },
};

// The watch deck: 24 cards, built so the alarm combo (beat, beat, shout) comes
// together often enough to plan around, with guard and rest to survive the wait.
export const DECK_RECIPE = [
  ['pukul', 5], ['beruntun', 2], ['teriak', 3], ['obor', 2],
  ['sarung', 4], ['pos', 2], ['senter', 2], ['kopi', 2], ['lari', 1], ['nasi', 1],
];

// What the Bayangan Malam (the Night Shadow) can do on its turn. Its intent is
// telegraphed above its head, so every enemy turn can be read and countered.
export const ENEMY_MOVES = {
  cakar:  { id: 'cakar',  name: 'Cakar Bayangan', sub: 'Shadow claw',  kind: 'attack', value: 7,  glyph: '▲', colour: '#e5484d' },
  lompat: { id: 'lompat', name: 'Lompatan Gelap', sub: 'Dark pounce',  kind: 'attack', value: 11, glyph: '▲', colour: '#ff7a45', heavy: true },
  kabut:  { id: 'kabut',  name: 'Kabut Pekat',    sub: 'Thick fog',    kind: 'block',  value: 8,  glyph: '⛨', colour: '#9db8e8' },
  bisik:  { id: 'bisik',  name: 'Bisik Lelah',    sub: 'Tired whisper', kind: 'drain', value: 1,  glyph: '★', colour: '#f5b301' },
  pulih:  { id: 'pulih',  name: 'Menyerap Gelap', sub: 'Drink the dark', kind: 'heal', value: 5,  glyph: '✚', colour: '#46c26a' },
};

export function buildDeck(random) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i++) deck.push(id);
  }
  shuffle(deck, random);
  return deck;
}

export function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// One-line summary of a card's numbers, used by the log and the dossier outline.
export function cardSummary(card) {
  const bits = [`cost ${card.cost}`];
  if (card.damage) bits.push(`${card.damage} dmg`);
  if (card.hits) bits.push(`${card.hits.length}x${card.hits[0]} dmg`);
  if (card.block) bits.push(`${card.block} block`);
  if (card.alarm) bits.push(`alarm +${card.alarm}`);
  if (card.heal) bits.push(`heal ${card.heal}`);
  if (card.draw) bits.push(`draw ${card.draw}`);
  return bits.join(', ');
}
