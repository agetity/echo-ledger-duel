// deck-cards.js — the 28 named cards of Echo Ledger Duel, four suits of seven.
// Every card prints three numbers a judge can read at thumbnail size:
// POWER (big centre value), COST in ink (top-left coin), and its ECHO —
// the damage it will deal to its own owner next turn unless silenced.

export const SUITS = {
  spades:   { glyph: '♠', label: 'Spades',   color: '#2b3a67', soft: '#dbe4ff', verb: 'Strike' },
  hearts:   { glyph: '♥', label: 'Hearts',   color: '#a4133c', soft: '#ffd9e2', verb: 'Mend'   },
  diamonds: { glyph: '♦', label: 'Diamonds', color: '#b3540a', soft: '#ffe3c2', verb: 'Guard'  },
  clubs:    { glyph: '♣', label: 'Clubs',    color: '#14663c', soft: '#cdeed8', verb: 'Trick'  },
};

// kind: strike = damage, drain = damage + heal, guard = shield, mend = heal,
//       draw = small damage + draw 2, break = damage + shatter enemy shield,
//       surge = small damage + gain ink.
export const CARDS = [
  // ---- Spades: honest violence, loud echoes ----
  { id: 'iron-sparrow',  name: 'Iron Sparrow',  suit: 'spades',   power: 3, cost: 1, kind: 'strike', text: 'Deal 3 damage.' },
  { id: 'grave-nail',    name: 'Grave Nail',    suit: 'spades',   power: 5, cost: 2, kind: 'strike', text: 'Deal 5 damage.' },
  { id: 'widow-knife',   name: 'Widow Knife',   suit: 'spades',   power: 4, cost: 2, kind: 'drain',  text: 'Deal 4, heal 2.' },
  { id: 'bell-toll',     name: 'Bell Toll',     suit: 'spades',   power: 6, cost: 3, kind: 'break',  text: 'Deal 6, shatter shield.' },
  { id: 'oathbreaker',   name: 'Oathbreaker',   suit: 'spades',   power: 8, cost: 3, kind: 'strike', text: 'Deal 8 damage.' },
  { id: 'paper-wasp',    name: 'Paper Wasp',    suit: 'spades',   power: 2, cost: 0, kind: 'strike', text: 'Deal 2 damage.' },
  { id: 'king-under',    name: 'King Under',    suit: 'spades',   power: 9, cost: 4, kind: 'strike', text: 'Deal 9 damage.' },
  // ---- Hearts: mend now, pay the echo later ----
  { id: 'warm-hands',    name: 'Warm Hands',    suit: 'hearts',   power: 4, cost: 1, kind: 'mend',   text: 'Heal 4 life.' },
  { id: 'second-breath', name: 'Second Breath', suit: 'hearts',   power: 6, cost: 2, kind: 'mend',   text: 'Heal 6 life.' },
  { id: 'cup-thief',     name: 'Cup Thief',     suit: 'hearts',   power: 3, cost: 2, kind: 'drain',  text: 'Deal 3, heal 2.' },
  { id: 'kind-lie',      name: 'Kind Lie',      suit: 'hearts',   power: 2, cost: 1, kind: 'draw',   text: 'Deal 2, draw 2.' },
  { id: 'red-promise',   name: 'Red Promise',   suit: 'hearts',   power: 5, cost: 2, kind: 'drain',  text: 'Deal 5, heal 2.' },
  { id: 'mother-rain',   name: 'Mother Rain',   suit: 'hearts',   power: 8, cost: 3, kind: 'mend',   text: 'Heal 8 life.' },
  { id: 'small-mercy',   name: 'Small Mercy',   suit: 'hearts',   power: 2, cost: 0, kind: 'mend',   text: 'Heal 2 life.' },
  // ---- Diamonds: shield walls that still echo ----
  { id: 'copper-door',   name: 'Copper Door',   suit: 'diamonds', power: 5, cost: 1, kind: 'guard',  text: 'Gain 5 shield.' },
  { id: 'salt-wall',     name: 'Salt Wall',     suit: 'diamonds', power: 7, cost: 2, kind: 'guard',  text: 'Gain 7 shield.' },
  { id: 'tax-collector', name: 'Tax Collector', suit: 'diamonds', power: 4, cost: 2, kind: 'drain',  text: 'Deal 4, heal 2.' },
  { id: 'glass-vault',   name: 'Glass Vault',   suit: 'diamonds', power: 3, cost: 1, kind: 'draw',   text: 'Deal 3, draw 2.' },
  { id: 'anvil-choir',   name: 'Anvil Choir',   suit: 'diamonds', power: 6, cost: 3, kind: 'break',  text: 'Deal 6, shatter shield.' },
  { id: 'penny-shield',  name: 'Penny Shield',  suit: 'diamonds', power: 3, cost: 0, kind: 'guard',  text: 'Gain 3 shield.' },
  { id: 'last-vault',    name: 'Last Vault',    suit: 'diamonds', power: 10, cost: 4, kind: 'guard', text: 'Gain 10 shield.' },
  // ---- Clubs: ink tricks and cheap mischief ----
  { id: 'green-ink',     name: 'Green Ink',     suit: 'clubs',    power: 2, cost: 0, kind: 'surge',  text: 'Deal 2, gain 2 ink.' },
  { id: 'fox-ledger',    name: 'Fox Ledger',    suit: 'clubs',    power: 3, cost: 1, kind: 'draw',   text: 'Deal 3, draw 2.' },
  { id: 'briar-joke',    name: 'Briar Joke',    suit: 'clubs',    power: 4, cost: 1, kind: 'strike', text: 'Deal 4 damage.' },
  { id: 'moss-pocket',   name: 'Moss Pocket',   suit: 'clubs',    power: 3, cost: 2, kind: 'drain',  text: 'Deal 3, heal 2.' },
  { id: 'crooked-deal',  name: 'Crooked Deal',  suit: 'clubs',    power: 5, cost: 2, kind: 'surge',  text: 'Deal 5, gain 2 ink.' },
  { id: 'old-gardener',  name: 'Old Gardener',  suit: 'clubs',    power: 6, cost: 3, kind: 'guard',  text: 'Gain 6 shield.' },
  { id: 'forest-debt',   name: 'Forest Debt',   suit: 'clubs',    power: 7, cost: 3, kind: 'strike', text: 'Deal 7 damage.' },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// The echo a card leaves behind: its ink cost, minimum 1 — even a free card
// whispers back for 1 unless you cover it with the same suit next turn.
export const echoOf = (card) => Math.max(1, card.cost);

// A duel deck: two copies of every card of the favoured suit, one of the rest.
export function buildDeck(favouredSuit, rng) {
  const deck = [];
  for (const card of CARDS) {
    deck.push(card.id);
    if (card.suit === favouredSuit) deck.push(card.id);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
