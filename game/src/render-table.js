// render-table.js — every pixel of Echo Ledger Duel on one 1280x720 canvas:
// title screen with the rival ladder, the duel table (both hands face-up,
// echoes glowing in the middle lane), and the win / loss screens.
// Cards are drawn big with POWER, suit and ink COST readable at thumbnail size.

import { SUITS, cardById, echoOf } from './deck-cards.js';
import { RIVALS, MODES, FEATS } from './rival-ladder.js';
import { rivalIntent, totalEchoThreat } from './duel-engine.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const hitAreas = []; // rebuilt each frame; main.js reads clicks from it

const INK = '#f4ead2';
const GOLD = '#e8b64c';
const RED = '#e5484d';
const PANEL = 'rgba(10, 26, 34, 0.88)';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Arial, Helvetica, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function box(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, str, x, y, size, color, align = 'left', font = SANS, weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size, color, lineH = size + 5) {
  ctx.font = `${size}px ${SANS}`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color, 'left', SANS, 'normal');
      line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color, 'left', SANS, 'normal');
  return yy + lineH;
}

export function drawBackdrop(ctx) {
  const g = ctx.createRadialGradient(500, 340, 120, 640, 360, 900);
  g.addColorStop(0, '#1d4250');
  g.addColorStop(0.55, '#14313d');
  g.addColorStop(1, '#0a1c24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  ctx.font = `340px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('♠', 180, 620);
  ctx.fillText('♥', 1120, 200);
  ctx.fillText('♦', 640, 700);
  ctx.restore();
  rr(ctx, 14, 14, VIEW_W - 28, VIEW_H - 28, 18);
  ctx.strokeStyle = 'rgba(232,182,76,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

// One card face. opts: selected, playable, dim, small (rival hand), echo (mini)
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.selected) { ctx.shadowColor = GOLD; ctx.shadowBlur = 26; }
  else if (opts.echo) { ctx.shadowColor = RED; ctx.shadowBlur = 18; }
  else { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5; }
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.dim ? '#cfc4a8' : '#fdf6e0';
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = opts.selected ? GOLD : suit.color;
  ctx.lineWidth = opts.selected ? 6 : 4;
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 10);
  ctx.fillStyle = suit.soft;
  ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;

  const big = w >= 140;
  // ink cost coin, top-left
  ctx.beginPath();
  ctx.arc(x + w * 0.17, y + h * 0.13, w * 0.115, 0, Math.PI * 2);
  ctx.fillStyle = '#2456a6'; ctx.fill();
  ctx.strokeStyle = '#fdf6e0'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, String(card.cost), x + w * 0.17, y + h * 0.135, w * 0.17, '#ffffff', 'center');
  text(ctx, 'INK', x + w * 0.17, y + h * 0.245, Math.max(9, w * 0.062), '#2456a6', 'center');
  // suit glyph, top-right
  text(ctx, suit.glyph, x + w * 0.83, y + h * 0.14, w * 0.26, suit.color, 'center', SERIF);
  // power, centre stage
  text(ctx, String(card.power), x + w / 2, y + h * 0.42, w * 0.44, suit.color, 'center', SERIF);
  text(ctx, suit.glyph, x + w / 2, y + h * 0.615, w * 0.2, suit.color, 'center', SERIF);
  // name + effect (mini echo cards skip the name, it cannot fit honestly)
  const stripY = y + h - (big ? 30 : 24);
  if (w >= 80) text(ctx, card.name.toUpperCase(), x + w / 2,
    Math.min(y + h * 0.735, stripY - 9), big ? 16 : Math.min(12.5, w * 0.14), '#26303a', 'center');
  if (big) text(ctx, card.text, x + w / 2, y + h * 0.805, 14.5, '#4a4232', 'center', SANS, 'normal');
  // echo strip: what this card will bill its owner
  rr(ctx, x + 6, stripY, w - 12, big ? 24 : 18, 7);
  ctx.fillStyle = RED; ctx.fill();
  text(ctx, big ? `ECHO ${echoOf(card)}${suit.glyph} hits owner` : `ECHO ${echoOf(card)}${suit.glyph}`,
    x + w / 2, stripY + (big ? 13 : 10), big ? 13 : 11.5, '#ffffff', 'center');
  if (opts.dim) { rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(20,30,36,0.38)'; ctx.fill(); }
  if (opts.playable && !opts.selected) {
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 16);
    ctx.strokeStyle = 'rgba(120, 230, 150, 0.85)'; ctx.lineWidth = 3; ctx.stroke();
  }
}

function lifeBar(ctx, x, y, w, side, label) {
  text(ctx, label, x, y + 2, 21, INK, 'left', SERIF);
  const bx = x + 235, bw = w - 235;
  rr(ctx, bx, y - 13, bw, 26, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  const frac = Math.max(0, side.life / side.maxLife);
  rr(ctx, bx + 2, y - 11, Math.max(0, (bw - 4) * frac), 22, 6);
  ctx.fillStyle = frac > 0.45 ? '#57b368' : frac > 0.22 ? '#e8b64c' : RED;
  ctx.fill();
  text(ctx, `♥ ${Math.max(0, side.life)} / ${side.maxLife}`, bx + bw / 2, y + 1, 19, '#ffffff', 'center');
  let extra = '';
  if (side.shield > 0) extra += `  ⛨ shield ${side.shield}`;
  extra += `  ink ${'●'.repeat(side.ink)}${'○'.repeat(Math.max(0, 6 - side.ink))}`;
  text(ctx, extra, bx + bw + 14, y + 1, 17, GOLD, 'left');
}

function handRow(ctx, hand, cx, y, w, h, optsFor) {
  const n = hand.length;
  if (n === 0) { text(ctx, '(empty hand)', cx, y + h / 2, 18, 'rgba(244,234,210,0.6)', 'center'); return []; }
  const spacing = n === 1 ? 0 : Math.min(w + 12, 920 / (n - 1) - 0);
  const totalW = w + spacing * (n - 1);
  const rects = [];
  hand.forEach((id, i) => {
    const x = cx - totalW / 2 + i * spacing;
    const opts = optsFor ? optsFor(id, i) : {};
    const lift = opts.selected ? -10 : opts.hover ? -6 : 0;
    drawCard(ctx, x, y + lift, w, h, cardById(id), opts);
    rects.push({ x, y: y + lift, w, h, index: i });
  });
  return rects;
}

function echoLane(ctx, duel) {
  const y = 288, h = 92;
  box(ctx, 36, y - 8, 928, h + 16, 'rgba(60, 12, 18, 0.55)', 'rgba(229,72,77,0.65)');
  const drawEchoes = (side, startX, dir, ownerLabel) => {
    side.echoes.forEach((e, i) => {
      const card = cardById(e.cardId);
      const x = startX + dir * i * 76;
      drawCard(ctx, x, y, 66, h, card, { echo: true, dim: e.fresh });
      text(ctx, e.fresh ? 'waiting' : `-${e.amount}`, x + 33, y + h + 2, 0, '#fff'); // spacer no-op
    });
    if (side.echoes.length === 0)
      text(ctx, `${ownerLabel}: no echo`, startX + 33, y + h / 2, 15, 'rgba(244,234,210,0.55)', 'center');
  };
  drawEchoes(duel.rival, 52, 1, 'Rival');
  drawEchoes(duel.player, 896 - 66, -1, 'You');

  const threat = totalEchoThreat(duel.player);
  const waiting = duel.player.echoes.find((e) => !e.fresh);
  ctx.textAlign = 'center';
  if (waiting) {
    const s = SUITS[waiting.suit];
    text(ctx, `⚠ YOUR ECHO STRIKES YOU FOR ${threat}`, 500, y + 26, 27, '#ffb3b5', 'center', SERIF);
    text(ctx, `Play a ${s.glyph} ${s.label} card this turn to silence it (+1 ink)`, 500, y + 60, 20, INK, 'center');
  } else if (duel.player.echoes.length > 0) {
    text(ctx, 'Your echo is gathering… it bills you next turn', 500, y + 30, 23, '#ffb3b5', 'center', SERIF);
    text(ctx, 'Cover it with the same suit, or pay its cost in life', 500, y + 62, 19, INK, 'center');
  } else {
    text(ctx, 'THE ECHO RULE', 500, y + 26, 24, GOLD, 'center', SERIF);
    text(ctx, 'Every card you play echoes back next turn — cover it with its suit', 500, y + 60, 19, INK, 'center');
  }
}

function sidePanel(ctx, state) {
  const { duel, record } = state;
  box(ctx, 980, 64, 272, 592, PANEL, 'rgba(232,182,76,0.4)');
  text(ctx, 'DUEL LOG', 1000, 92, 19, GOLD, 'left', SERIF);
  let y = 118;
  for (const line of duel.log.slice(-8)) y = wrap(ctx, '• ' + line, 1000, y, 236, 14.5, INK, 19) + 3;
  y = Math.max(y, 330);
  text(ctx, `FEATS  ${record.feats.length}/${FEATS.length}`, 1000, y + 8, 19, GOLD, 'left', SERIF);
  y += 34;
  for (const feat of FEATS) {
    const got = record.feats.includes(feat.id);
    text(ctx, `${got ? '★' : '☆'} ${feat.name}`, 1000, y, 15, got ? '#ffe9a8' : 'rgba(244,234,210,0.45)');
    y += 21;
    if (y > 640) break;
  }
}

function button(ctx, id, x, y, w, h, label, fill = GOLD, color = '#2a1e05', size = 21) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, color, 'center', SERIF);
  hitAreas.push({ id, x, y, w, h });
}

export function renderDuel(ctx, state) {
  const { duel, selected, hover, message } = state;
  drawBackdrop(ctx);
  hitAreas.length = 0;
  text(ctx, 'ECHO LEDGER DUEL', 40, 38, 24, GOLD, 'left', SERIF);
  text(ctx, `${state.modeName} · Turn ${duel.turn}`, 960, 38, 19, INK, 'right');

  lifeBar(ctx, 40, 84, 560, duel.rival, `${duel.rival.name}`);
  text(ctx, duel.rivalInfo.title, 40, 112, 15, 'rgba(244,234,210,0.75)', 'left', SANS, 'normal');
  text(ctx, `Intent: ${rivalIntent(duel)}`, 960, 84, 18, '#ffb3b5', 'right');
  text(ctx, `deck ${duel.rival.deck.length}`, 960, 112, 15, 'rgba(244,234,210,0.75)', 'right', SANS, 'normal');

  handRow(ctx, duel.rival.hand, 500, 126, 112, 148, () => ({}));
  echoLane(ctx, duel);

  lifeBar(ctx, 40, 412, 560, duel.player, 'YOU — the debtor');
  text(ctx, `silenced ${duel.player.silenced} · deck ${duel.player.deck.length}`, 960, 412, 16, INK, 'right', SANS, 'normal');

  const rects = handRow(ctx, duel.player.hand, 500, 444, 152, 200, (id, i) => ({
    selected: i === selected,
    hover: i === hover,
    playable: cardById(id).cost <= duel.player.ink && duel.active === 'player' && !duel.over,
    dim: cardById(id).cost > duel.player.ink,
  }));
  rects.forEach((r) => hitAreas.push({ id: 'card', index: r.index, ...r }));

  button(ctx, 'end-turn', 40, 656, 190, 48, 'END TURN ⏎');
  button(ctx, 'title', 246, 656, 130, 48, 'Ledger', 'rgba(244,234,210,0.16)', INK, 18);
  button(ctx, 'mute', 392, 656, 110, 48, state.muted ? '♪ off' : '♪ on', 'rgba(244,234,210,0.16)', INK, 18);
  const hint = message || 'Click a glowing card to play it · keys 1-7 play · Enter ends turn';
  // shrink long hints so they never run under the mute button (ends x=502)
  let hintSize = 17;
  ctx.font = `normal ${hintSize}px ${SANS}`;
  while (ctx.measureText(hint).width > 442 && hintSize > 12.5) {
    hintSize -= 0.5;
    ctx.font = `normal ${hintSize}px ${SANS}`;
  }
  text(ctx, hint, 960, 680, hintSize, INK, 'right', SANS, 'normal');
  sidePanel(ctx, state);
}

export function renderTitle(ctx, state) {
  drawBackdrop(ctx);
  hitAreas.length = 0;
  text(ctx, 'ECHO LEDGER', 64, 96, 74, GOLD, 'left', SERIF);
  text(ctx, 'D U E L', 66, 158, 44, INK, 'left', SERIF);
  wrap(ctx, 'Every card you play leaves an echo that strikes YOU next turn for its cost — unless you cover it with a card of the same suit. Big cards win fights, then bill you for them.',
    64, 206, 560, 20, INK, 27);
  text(ctx, '28 named cards · 8 rivals · 14 feats · 3 modes', 64, 292, 20, '#ffe9a8', 'left', SERIF);

  MODES.forEach((mode, i) => {
    const y = 330 + i * 86;
    box(ctx, 64, y, 560, 72, PANEL, i === 0 ? GOLD : 'rgba(232,182,76,0.4)');
    text(ctx, `${i + 1}. ${mode.name}`, 88, y + 24, 25, INK, 'left', SERIF);
    text(ctx, mode.blurb, 88, y + 52, 16, 'rgba(244,234,210,0.8)', 'left', SANS, 'normal');
    hitAreas.push({ id: 'mode', mode: mode.id, x: 64, y, w: 560, h: 72 });
  });
  text(ctx, `Record: ${state.record.wins} wins · ${state.record.losses} losses · ${state.record.feats.length}/${FEATS.length} feats · ♪ M mute`,
    64, 594, 17, 'rgba(244,234,210,0.85)', 'left', SANS, 'normal');
  // sample fan, sized to sit fully on screen below the record line
  ['king-under', 'mother-rain', 'last-vault', 'forest-debt'].forEach((id, i) => {
    ctx.save();
    ctx.translate(150 + i * 110, 654);
    ctx.rotate((i - 1.5) * 0.05);
    drawCard(ctx, -40, -53, 80, 106, cardById(id), {});
    ctx.restore();
  });

  box(ctx, 676, 64, 540, 592, PANEL, 'rgba(232,182,76,0.4)');
  text(ctx, 'THE LEDGER STAIRS — 8 RIVALS', 706, 98, 24, GOLD, 'left', SERIF);
  RIVALS.forEach((rival, i) => {
    const y = 140 + i * 62;
    const unlocked = i <= state.record.stair;
    const suit = SUITS[rival.suit];
    text(ctx, `${i + 1}`, 706, y, 24, unlocked ? GOLD : 'rgba(244,234,210,0.35)', 'left', SERIF);
    text(ctx, unlocked ? rival.name : '??? — locked', 742, y - 9, 22, unlocked ? INK : 'rgba(244,234,210,0.4)', 'left', SERIF);
    text(ctx, `${rival.title} · ♥ ${rival.life}`, 742, y + 16, 15, 'rgba(244,234,210,0.7)', 'left', SANS, 'normal');
    text(ctx, suit.glyph, 1176, y, 34, suit.color === '#2b3a67' ? '#8fb0ff' : suit.color, 'center', SERIF);
    if (unlocked) hitAreas.push({ id: 'rival', index: i, x: 696, y: y - 28, w: 500, h: 56 });
  });
  text(ctx, 'Click a mode, or a rival you have unlocked.', 706, 636, 16, 'rgba(244,234,210,0.75)', 'left', SANS, 'normal');
}

export function renderEnd(ctx, state) {
  const { duel, record, won, newFeats } = state;
  drawBackdrop(ctx);
  hitAreas.length = 0;
  text(ctx, won ? '★ VICTORY ★' : 'THE LEDGER CLAIMS YOU', 640, 104, won ? 76 : 58,
    won ? GOLD : RED, 'center', SERIF);
  text(ctx, won
    ? `${duel.rival.name} is struck from the ledger. Your echoes fall silent.`
    : `${duel.rival.name} keeps your page. “${duel.rivalInfo.quote}”`,
    640, 162, 22, INK, 'center', SANS, 'normal');

  box(ctx, 140, 206, 460, 330, PANEL, 'rgba(232,182,76,0.4)');
  text(ctx, 'DUEL RESULT', 172, 240, 23, GOLD, 'left', SERIF);
  const rows = [
    ['Rival', `${duel.rival.name} (♥ ${Math.max(0, duel.rival.life)}/${duel.rival.maxLife})`],
    ['Your life', `♥ ${Math.max(0, duel.player.life)} / ${duel.player.maxLife}`],
    ['Turns', String(duel.turn)],
    ['Echoes silenced', String(duel.player.silenced)],
    ['Record', `${record.wins} wins · ${record.losses} losses`],
    ['Feats', `${record.feats.length}/${FEATS.length} earned`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 172, 282 + i * 40, 19, 'rgba(244,234,210,0.75)', 'left', SANS, 'normal');
    text(ctx, v, 568, 282 + i * 40, 19, INK, 'right');
  });
  if (newFeats.length > 0)
    text(ctx, `New feat: ${newFeats.map((f) => '★ ' + f.name).join('  ')}`, 370, 512, 19, '#ffe9a8', 'center', SERIF);

  box(ctx, 640, 206, 500, 330, PANEL, 'rgba(232,182,76,0.4)');
  text(ctx, 'LAST ENTRIES', 672, 240, 23, GOLD, 'left', SERIF);
  let y = 274;
  for (const line of duel.log.slice(-7)) y = wrap(ctx, '• ' + line, 672, y, 440, 16, INK, 21) + 4;

  if (won && state.hasNext) button(ctx, 'next', 300, 580, 300, 58, 'NEXT RIVAL →', GOLD, '#2a1e05', 24);
  button(ctx, 'rematch', won && state.hasNext ? 640 : 420, 580, 220, 58, 'Rematch', 'rgba(244,234,210,0.16)', INK, 22);
  button(ctx, 'title', won && state.hasNext ? 890 : 670, 580, 220, 58, 'Ledger (title)', 'rgba(244,234,210,0.16)', INK, 22);
  text(ctx, 'Enter: continue · Esc: title', 640, 678, 16, 'rgba(244,234,210,0.7)', 'center', SANS, 'normal');
}
