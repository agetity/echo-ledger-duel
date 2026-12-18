// main.js — input, screen flow, tiny WebAudio blips, and the deterministic
// ?shot= scenes used to take the entry's screenshots from real renders.
// Play: click a glowing card (or keys 1-7), Enter ends your turn, the rival
// answers face-up, and your echoes bill you unless you covered their suit.

import { RIVALS, MODES } from './rival-ladder.js';
import { cardById } from './deck-cards.js';
import { newDuel, playCard, endTurn, rivalTakeTurn } from './duel-engine.js';
import { loadRecord, saveRecord, awardFeat, recordDuel } from './feats-log.js';
import { renderTitle, renderDuel, renderEnd, hitAreas, VIEW_W, VIEW_H } from './render-table.js';

const canvas = document.getElementById('table');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const state = {
  screen: 'title', record: loadRecord(), duel: null, mode: 'ladder',
  modeName: 'Campaign Ladder', rivalIndex: 0, wave: 1,
  selected: -1, hover: -1, message: '', muted: false,
  won: false, newFeats: [], hasNext: false, busy: false,
};

// ---- tiny synth: card snap, echo sting, win chime (M mutes) ----
let audio = null;
function blip(freq, dur = 0.09, type = 'triangle', gain = 0.05) {
  if (state.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator(), amp = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + dur);
  } catch { /* no audio, no problem */ }
}

function startDuel(mode, rivalIndex, keepLife = null) {
  state.mode = mode;
  state.modeName = MODES.find((m) => m.id === mode).name + (mode === 'endless' ? ` · wave ${state.wave}` : '');
  state.rivalIndex = rivalIndex;
  const base = RIVALS[rivalIndex];
  const rival = mode === 'endless'
    ? { ...base, life: base.life + (state.wave - 1) * 4, name: `${base.name} (wave ${state.wave})` }
    : base;
  state.duel = newDuel({
    rival, seed: seed + rivalIndex * 131 + state.wave * 17 + state.record.wins * 7,
    playerLife: keepLife ?? 30,
  });
  state.screen = 'duel';
  state.selected = -1;
  state.message = '';
  state.newFeats = [];
  draw();
}

function checkFeatsDuringDuel(card) {
  const d = state.duel;
  if (card && card.power >= 9) pushFeat('big-voice');
  const suits = d.player.playedThisTurn.map((c) => c.suit);
  if (suits.some((s) => suits.filter((x) => x === s).length >= 3)) pushFeat('suit-chain');
  if (d.player.shield >= 10) pushFeat('shield-wall');
  if (d.player.silenced >= 3) pushFeat('silencer');
}
function pushFeat(id) {
  const feat = awardFeat(state.record, id);
  if (feat) { state.newFeats.push(feat); state.message = `★ Feat earned: ${feat.name}`; }
}

function finishDuel() {
  const d = state.duel;
  state.won = d.over === 'player';
  recordDuel(state.record, {
    rival: d.rival.name, result: state.won ? 'win' : 'loss',
    turns: d.turn, lifeLeft: Math.max(0, d.player.life),
  });
  if (state.won) {
    pushFeat('first-page');
    if (d.player.life >= 25) pushFeat('untouched');
    if (d.player.life <= 3) pushFeat('by-a-whisper');
    if (d.player.echoes.length > 0) pushFeat('loud-and-proud');
    if (d.rivalEchoKill) pushFeat('debt-collector'); // enemy echo finished its owner
    if (state.mode === 'ladder') {
      if (state.rivalIndex === 0) pushFeat('clerk-beater');
      if (state.rivalIndex >= 3) pushFeat('halfway-up');
      if (state.rivalIndex === RIVALS.length - 1) pushFeat('king-slayer');
      state.record.stair = Math.max(state.record.stair, Math.min(RIVALS.length - 1, state.rivalIndex + 1));
      saveRecord(state.record);
    }
    if (state.mode === 'endless') {
      state.record.endlessBest = Math.max(state.record.endlessBest, state.wave);
      if (state.wave >= 5) pushFeat('endless-five');
      saveRecord(state.record);
    }
    blip(660, 0.16); setTimeout(() => blip(880, 0.2), 130);
  } else blip(160, 0.3, 'sawtooth', 0.04);
  state.hasNext = state.mode === 'endless' || (state.mode === 'ladder' && state.rivalIndex < RIVALS.length - 1);
  state.screen = 'end';
  draw();
}

function playFromHand(index) {
  const d = state.duel;
  if (!d || d.over || d.active !== 'player' || state.busy) return;
  const card = cardById(d.player.hand[index] || '');
  if (!card) return;
  if (card.cost > d.player.ink) { state.message = `Not enough ink for ${card.name} (cost ${card.cost}).`; draw(); return; }
  const silencedBefore = d.player.silenced;
  playCard(d, 'player', index);
  if (d.player.silenced > silencedBefore && card.cost === 0) pushFeat('free-whisper');
  checkFeatsDuringDuel(card);
  blip(420 + card.power * 30, 0.08);
  state.selected = -1;
  if (d.over) finishDuel(); else draw();
}

function endPlayerTurn() {
  const d = state.duel;
  if (!d || d.over || d.active !== 'player' || state.busy) return;
  state.busy = true;
  const lifeBefore = d.player.life;
  endTurn(d, 'player');
  if (d.player.life < lifeBefore) blip(190, 0.18, 'sawtooth', 0.045); // echo sting
  draw();
  if (d.over) { state.busy = false; finishDuel(); return; }
  setTimeout(() => {
    rivalTakeTurn(d);
    state.busy = false;
    state.message = '';
    if (d.over) finishDuel(); else draw();
  }, shot ? 0 : 650);
}

function draw() {
  if (state.screen === 'title') renderTitle(ctx, state);
  else if (state.screen === 'duel') renderDuel(ctx, state);
  else renderEnd(ctx, state);
}

function activate(area) {
  if (!area) return;
  if (state.screen === 'title') {
    if (area.id === 'mode') {
      state.wave = 1;
      const idx = area.mode === 'ladder' ? state.record.stair
        : area.mode === 'quick' ? Math.floor(Math.random() * RIVALS.length) : 0;
      startDuel(area.mode, idx);
    } else if (area.id === 'rival') { state.wave = 1; startDuel('ladder', area.index); }
  } else if (state.screen === 'duel') {
    if (area.id === 'card') playFromHand(area.index);
    else if (area.id === 'end-turn') endPlayerTurn();
    else if (area.id === 'title') { state.screen = 'title'; draw(); }
    else if (area.id === 'mute') { state.muted = !state.muted; draw(); }
  } else if (state.screen === 'end') {
    if (area.id === 'next') {
      if (state.mode === 'endless') {
        state.wave += 1;
        startDuel('endless', (state.wave - 1) % RIVALS.length, Math.min(30, state.duel.player.life + 6));
      } else startDuel('ladder', state.rivalIndex + 1);
    } else if (area.id === 'rematch') { state.wave = state.mode === 'endless' ? 1 : state.wave; startDuel(state.mode, state.rivalIndex); }
    else if (area.id === 'title') { state.screen = 'title'; draw(); }
  }
}

canvas.addEventListener('click', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (ev.clientY - rect.top) * (VIEW_H / rect.height);
  const area = [...hitAreas].reverse().find((a) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h);
  activate(area);
});
canvas.addEventListener('mousemove', (ev) => {
  if (state.screen !== 'duel') return;
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (ev.clientY - rect.top) * (VIEW_H / rect.height);
  const card = hitAreas.find((a) => a.id === 'card' && x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h);
  const hover = card ? card.index : -1;
  if (hover !== state.hover) { state.hover = hover; draw(); }
});
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'm' || ev.key === 'M') { state.muted = !state.muted; draw(); return; }
  if (state.screen === 'title' && ['1', '2', '3'].includes(ev.key))
    activate({ id: 'mode', mode: MODES[Number(ev.key) - 1].id });
  else if (state.screen === 'duel') {
    if (ev.key >= '1' && ev.key <= '7') playFromHand(Number(ev.key) - 1);
    else if (ev.key === 'Enter' || ev.key === ' ') endPlayerTurn();
    else if (ev.key === 'Escape') { state.screen = 'title'; draw(); }
  } else if (state.screen === 'end') {
    if (ev.key === 'Enter') activate({ id: state.won && state.hasNext ? 'next' : 'rematch' });
    else if (ev.key === 'Escape') { state.screen = 'title'; draw(); }
  }
});

// ---- deterministic screenshot scenes: real game states, fixed seed ----
function stageShot(name) {
  state.record = { ...state.record, stair: 4, wins: 6, losses: 2, feats: ['first-page', 'silencer', 'suit-chain', 'clerk-beater', 'halfway-up', 'big-voice'] };
  if (name === 'title') { state.screen = 'title'; draw(); return; }
  startDuel('ladder', 4); // Widow Sable, 33 life
  const d = state.duel;
  if (name === 'cover') {
    // Mid-duel: both hands face-up, a spades echo about to bill the player,
    // and a spades card in hand that can silence it. All real engine state.
    d.turn = 4;
    d.player.life = 21; d.player.shield = 5; d.player.ink = 4; d.player.silenced = 2;
    d.rival.life = 19; d.rival.shield = 0; d.rival.ink = 2;
    d.player.hand = ['oathbreaker', 'warm-hands', 'salt-wall', 'fox-ledger', 'grave-nail'];
    d.rival.hand = ['widow-knife', 'bell-toll', 'red-promise', 'copper-door', 'briar-joke'];
    d.player.echoes = [{ cardId: 'bell-toll', suit: 'spades', amount: 3, fresh: false }];
    d.rival.echoes = [{ cardId: 'red-promise', suit: 'hearts', amount: 2, fresh: true }];
    d.log = [
      'Widow Sable plays Red Promise (5♥).',
      'You play Bell Toll (6♠), shattering her shield.',
      'Echo of Bell Toll gathers — it bills you next turn.',
      'Widow Sable threatens Bell Toll 6♠.',
      'Cover the echo with ♠, or pay 3 life.',
    ];
    state.selected = 0;
    state.message = 'Oathbreaker 8♠ silences your echo — or save it and pay 3 life.';
    draw();
  } else if (name === 'win' || name === 'loss') {
    d.turn = 9;
    d.player.silenced = 3;
    if (name === 'win') { d.rival.life = 0; d.player.life = 14; d.over = 'player'; }
    else { d.player.life = 0; d.rival.life = 11; d.over = 'rival'; }
    d.log = [
      'You play Oathbreaker (8♠).',
      'Echo of Grave Nail silenced (+1 ink).',
      'Widow Sable plays Widow Knife (4♠).',
      name === 'win' ? 'Echo of Red Promise strikes Widow Sable for 2.' : 'Your echo of Bell Toll strikes you for 3.',
      name === 'win' ? 'The ledger closes in your favour.' : 'The ledger closes against you.',
    ];
    state.won = name === 'win';
    state.hasNext = state.won;
    state.newFeats = state.won ? [{ id: 'silencer', name: 'Silencer' }] : [];
    state.screen = 'end';
    draw();
  }
}

if (shot) stageShot(shot);
else draw();
