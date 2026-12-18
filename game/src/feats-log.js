// feats-log.js — the duelist's record: campaign progress, duel log of past
// results, and which of the 14 feats have been earned. Kept in memory and,
// where the browser allows, in localStorage so the ladder survives reloads.

import { FEATS } from './rival-ladder.js';

const SAVE_KEY = 'echo-ledger-duel-record-v1';

export function freshRecord() {
  return {
    stair: 0,            // highest ladder rival unlocked (0-based)
    wins: 0, losses: 0,
    endlessBest: 0,
    feats: [],           // feat ids earned
    history: [],         // { rival, result, turns, lifeLeft }
  };
}

export function loadRecord() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { ...freshRecord(), ...JSON.parse(raw) };
  } catch { /* private mode: play on in memory */ }
  return freshRecord();
}

export function saveRecord(record) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(record)); } catch { /* ignore */ }
}

// Award a feat once; returns its definition when newly earned, else null.
export function awardFeat(record, featId) {
  if (record.feats.includes(featId)) return null;
  record.feats.push(featId);
  saveRecord(record);
  return FEATS.find((f) => f.id === featId) || null;
}

export function recordDuel(record, entry) {
  record.history.unshift(entry);
  record.history = record.history.slice(0, 12);
  if (entry.result === 'win') record.wins += 1; else record.losses += 1;
  saveRecord(record);
}

export const featProgress = (record) => `${record.feats.length}/${FEATS.length} feats`;
