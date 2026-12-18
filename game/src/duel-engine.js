// duel-engine.js — the rules of Echo Ledger Duel, pure and DOM-free so the
// playtest bot can run whole duels headlessly.
//
// THE ONE RULE: every card you play leaves an ECHO. At the end of your next
// turn the echo strikes YOU for its cost — unless during that turn you play
// a card of the same suit, which silences the echo and refunds 1 ink.
// Big cards win fights and then bill you for them; suit sequencing is how
// you refuse to pay.

import { CARDS, cardById, echoOf, buildDeck } from './deck-cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSide(name, life, favouredSuit, rng) {
  return {
    name, life, maxLife: life, shield: 0, ink: 0,
    deck: buildDeck(favouredSuit, rng), hand: [], discard: [],
    echoes: [], // { cardId, suit, amount, fresh } — fresh echoes wait a turn
    silenced: 0, playedThisTurn: [],
  };
}

export function newDuel({ playerLife = 30, rival, playerSuit = 'spades', seed = 1 }) {
  const rng = makeRng(seed);
  const duel = {
    rng, turn: 1, active: 'player', over: null, log: [],
    rivalEchoKill: false, // rival finished by its own echo (Debt Collector feat)
    player: makeSide('You', playerLife, playerSuit, rng),
    rival: makeSide(rival.name, rival.life, rival.suit, rng),
    rivalInfo: rival,
  };
  drawCards(duel, duel.player, 5);
  drawCards(duel, duel.rival, 5);
  startTurn(duel, duel.player);
  logLine(duel, `${rival.name} opens the ledger. Your move.`);
  return duel;
}

export function logLine(duel, text) {
  duel.log.push(text);
  if (duel.log.length > 40) duel.log.shift();
}

export function drawCards(duel, side, n) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      side.deck = side.discard.splice(0);
      for (let k = side.deck.length - 1; k > 0; k--) {
        const j = Math.floor(duel.rng() * (k + 1));
        [side.deck[k], side.deck[j]] = [side.deck[j], side.deck[k]];
      }
      if (side.deck.length === 0) return;
      side.life -= 1; // the ledger charges 1 life to reshuffle: duels always end
      logLine(duel, `${side.name} reshuffles the ledger (-1 life).`);
    }
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
    else side.discard.push(side.deck.pop());
  }
}

function startTurn(duel, side) {
  side.ink = Math.min(6, side.ink + 3);
  side.playedThisTurn = [];
  for (const e of side.echoes) e.fresh = false;
}

function hurt(duel, side, amount, why) {
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  side.life -= amount - blocked;
  if (amount > 0) logLine(duel, `${side.name} takes ${amount - blocked}${blocked ? ` (${blocked} shielded)` : ''} — ${why}.`);
  checkOver(duel);
}

function checkOver(duel) {
  if (duel.over) return;
  if (duel.rival.life <= 0 && duel.player.life <= 0) duel.over = duel.player.life >= duel.rival.life ? 'player' : 'rival';
  else if (duel.rival.life <= 0) duel.over = 'player';
  else if (duel.player.life <= 0) duel.over = 'rival';
  if (duel.over) logLine(duel, duel.over === 'player' ? 'The ledger closes in your favour.' : 'The ledger closes against you.');
}

export function playableCards(side) {
  return side.hand.filter((id) => cardById(id).cost <= side.ink);
}

// Play hand[index] for `who` ('player' | 'rival'). Returns the card or null.
export function playCard(duel, who, index) {
  if (duel.over) return null;
  const side = duel[who];
  const foe = who === 'player' ? duel.rival : duel.player;
  const id = side.hand[index];
  if (!id) return null;
  const card = cardById(id);
  if (card.cost > side.ink) return null;
  side.hand.splice(index, 1);
  side.ink -= card.cost;
  side.playedThisTurn.push(card);
  side.discard.push(id);
  logLine(duel, `${side.name} plays ${card.name} (${card.power}${suitGlyph(card)}).`);

  // Cover rule: a same-suit play silences your oldest waiting echo.
  const waiting = side.echoes.findIndex((e) => !e.fresh && e.suit === card.suit);
  if (waiting >= 0) {
    const [gone] = side.echoes.splice(waiting, 1);
    side.silenced += 1;
    side.ink = Math.min(6, side.ink + 1);
    logLine(duel, `Echo of ${cardById(gone.cardId).name} silenced (+1 ink).`);
  }

  if (card.kind === 'strike') hurt(duel, foe, card.power, card.name);
  else if (card.kind === 'drain') { hurt(duel, foe, card.power, card.name); side.life = Math.min(side.maxLife, side.life + 2); }
  else if (card.kind === 'guard') { side.shield += card.power; logLine(duel, `${side.name} gains ${card.power} shield.`); }
  else if (card.kind === 'mend') { side.life = Math.min(side.maxLife, side.life + card.power); logLine(duel, `${side.name} heals ${card.power}.`); }
  else if (card.kind === 'draw') { hurt(duel, foe, card.power, card.name); drawCards(duel, side, 2); }
  else if (card.kind === 'break') { foe.shield = 0; hurt(duel, foe, card.power, card.name); }
  else if (card.kind === 'surge') { hurt(duel, foe, card.power, card.name); side.ink = Math.min(6, side.ink + 2); }

  // The echo this play leaves behind: it waits, then bills its owner.
  side.echoes.push({ cardId: id, suit: card.suit, amount: echoOf(card), fresh: true });
  checkOver(duel);
  return card;
}

const suitGlyph = (card) => ({ spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' })[card.suit];

// End `who`'s turn: waiting echoes strike their owner, then draw up.
export function endTurn(duel, who) {
  if (duel.over) return;
  const side = duel[who];
  const striking = side.echoes.filter((e) => !e.fresh);
  side.echoes = side.echoes.filter((e) => e.fresh);
  for (const e of striking) {
    hurt(duel, side, e.amount, `echo of ${cardById(e.cardId).name}`);
    // The echo itself dealt the finishing blow to its owner.
    if (who === 'rival' && duel.rival.life <= 0 && duel.player.life > 0)
      duel.rivalEchoKill = true;
    if (duel.over) return;
  }
  drawCards(duel, side, Math.max(0, 5 - side.hand.length));
  duel.active = who === 'player' ? 'rival' : 'player';
  if (duel.active === 'player') duel.turn += 1;
  startTurn(duel, duel[duel.active]);
}

// Rival brain: readable intent, greedily covers its own echoes first when
// it is clever (wit), otherwise plays the biggest card it can afford.
export function rivalTakeTurn(duel) {
  const side = duel.rival;
  let guard = 0;
  while (!duel.over && guard++ < 8) {
    const options = side.hand
      .map((id, index) => ({ card: cardById(id), index }))
      .filter((o) => o.card.cost <= side.ink);
    if (options.length === 0) break;
    const waitingSuits = side.echoes.filter((e) => !e.fresh).map((e) => e.suit);
    const score = ({ card }) => {
      let s = card.power - card.cost * 0.6;
      if (waitingSuits.includes(card.suit)) s += 3 * duel.rivalInfo.wit; // silence own echo
      if (card.kind === 'mend' && side.life > side.maxLife - 6) s -= 4;
      if (card.kind === 'guard' && side.shield > 6) s -= 3;
      if (duel.player.life <= card.power && (card.kind === 'strike' || card.kind === 'drain')) s += 10;
      return s + duel.rng() * (1.6 - duel.rivalInfo.wit);
    };
    options.sort((a, b) => score(b) - score(a));
    if (score(options[0]) < -1 && side.hand.length >= 5) break;
    if (!playCard(duel, 'rival', options[0].index)) break;
  }
  endTurn(duel, 'rival');
}

// What the rival threatens next, shown face-up so the player can counter it.
export function rivalIntent(duel) {
  const side = duel.rival;
  const affordable = side.hand.map(cardById).filter((c) => c.cost <= side.ink + 3);
  if (affordable.length === 0) return 'gathers ink';
  const best = affordable.sort((a, b) => b.power - a.power)[0];
  return `threatens ${best.name} ${best.power}${suitGlyph(best)}`;
}

export const totalEchoThreat = (side) =>
  side.echoes.filter((e) => !e.fresh).reduce((sum, e) => sum + e.amount, 0);

export { CARDS };
