// maps.js — 24 campaign maps on an 11x8 marsh grid. Terrain is scattered
// from each map's name seed (deterministic), spawn banks stay clear, and
// every third map ends with one of the 9 bosses. Objectives name the win
// condition and the turn limit out loud: hold, rout, or slay the boss.

import { makeRng, seedFrom } from './rng.js';

export const COLS = 11;
export const ROWS = 8;

// Terrain legend: . marsh plain, F reed forest (cover, slow), W deep pool
// (slow, floodborn bonus), H high stones (+range/+dmg), R rock (blocks
// movement and the tide), C causeway stone (dry, safe from flood damage).
export const TERRAIN = {
  '.': { name: 'Marsh', cost: 1, cover: 0 },
  F: { name: 'Reed forest', cost: 2, cover: 25 },
  W: { name: 'Deep pool', cost: 2, cover: 0 },
  H: { name: 'High stones', cost: 1, cover: 10 },
  R: { name: 'Rock', cost: 99, cover: 0 },
  C: { name: 'Causeway', cost: 1, cover: 0 },
};

const M = (name, objective, kind, turns, tide, foes, boss) =>
  ({ name, objective, kind, turns, tide, foes, boss: boss ?? -1 });

// tide: [dx, dy] the water shoves every unit each round.
export const MAPS = [
  M('First Causeway', 'HOLD THE CAUSEWAY', 'hold', 12, [1, 0], ['husk', 'husk', 'crab', 'spitter', 'raider', 'husk']),
  M('Reed Ambush', 'ROUT THE RAIDERS', 'rout', 14, [1, 0], ['raider', 'raider', 'lurker', 'archer-foe', 'husk', 'spitter', 'raider']),
  M('The Drowned Bell', 'SLAY THE DROWNED BELL', 'boss', 14, [1, 0], ['husk', 'crab', 'shaman', 'husk', 'spitter'], 0),
  M('Eelwater Crossing', 'HOLD THE CAUSEWAY', 'hold', 12, [0, 1], ['eel', 'eel', 'spitter', 'crab', 'raider', 'eel', 'husk']),
  M('Midge Hollow', 'ROUT THE SWARM', 'rout', 12, [-1, 0], ['swarm', 'swarm', 'swarm', 'lurker', 'shaman', 'swarm', 'raider']),
  M('Causeway Mother', 'SLAY THE CAUSEWAY MOTHER', 'boss', 15, [1, 0], ['crab', 'crab', 'husk', 'spitter', 'snarer'], 1),
  M('Glassmere', 'HOLD THE CAUSEWAY', 'hold', 13, [0, -1], ['wraith', 'eel', 'archer-foe', 'crab', 'wraith', 'spitter', 'husk']),
  M('Netter Shoals', 'ROUT THE SNARERS', 'rout', 14, [1, 0], ['snarer', 'snarer', 'hooker', 'raider', 'crab', 'spitter', 'lurker']),
  M('Moonshade Hollow', 'SLAY THE MOONSHADE ORACLE', 'boss', 15, [-1, 0], ['cultist', 'cultist', 'wraith', 'archer-foe', 'shaman'], 2),
  M('Brute Fen', 'HOLD THE CAUSEWAY', 'hold', 13, [1, 0], ['brute', 'husk', 'husk', 'spitter', 'brute', 'raider', 'crab']),
  M('Hookline Reef', 'ROUT THE HOOK HORRORS', 'rout', 14, [0, 1], ['hooker', 'hooker', 'eel', 'snarer', 'archer-foe', 'raider', 'crab']),
  M('Leviathan Wake', 'SLAY THE CAUSEWAY LEVIATHAN', 'boss', 16, [1, 0], ['leviathan-spawn', 'eel', 'spitter', 'crab', 'shaman'], 3),
  M('Sentinel Steps', 'HOLD THE CAUSEWAY', 'hold', 14, [-1, 0], ['sentinel', 'husk', 'archer-foe', 'sentinel', 'spitter', 'raider', 'wraith']),
  M('Cultist Causeway', 'ROUT THE MOON CULT', 'rout', 14, [1, 0], ['cultist', 'cultist', 'cultist', 'wraith', 'shaman', 'lurker', 'archer-foe']),
  M('Ashen Lighthouse', 'SLAY THE ASHEN LIGHTHOUSE', 'boss', 16, [0, -1], ['husk', 'raider', 'spitter', 'crab', 'wraith'], 4),
  M('Wraithwater', 'HOLD THE CAUSEWAY', 'hold', 14, [1, 0], ['wraith', 'wraith', 'eel', 'shaman', 'wraith', 'spitter', 'lurker']),
  M('Grandmother Shoals', 'ROUT THE NETTERS', 'rout', 15, [-1, 0], ['snarer', 'hooker', 'snarer', 'crab', 'archer-foe', 'raider', 'shaman']),
  M('Grandmother Net', 'SLAY GRANDMOTHER NET', 'boss', 16, [1, 0], ['snarer', 'snarer', 'hooker', 'crab', 'spitter'], 5),
  M('Storm Revenant Field', 'HOLD THE CAUSEWAY', 'hold', 15, [0, 1], ['raider', 'lurker', 'wraith', 'archer-foe', 'brute', 'spitter', 'eel']),
  M('Spawn Tide', 'ROUT THE SPAWN', 'rout', 15, [1, 0], ['leviathan-spawn', 'leviathan-spawn', 'eel', 'crab', 'shaman', 'spitter', 'husk']),
  M('Storm Lancer Revenant', 'SLAY THE STORM REVENANT', 'boss', 16, [-1, 0], ['raider', 'lurker', 'archer-foe', 'wraith', 'shaman'], 6),
  M('The Long Flood', 'HOLD THE CAUSEWAY', 'hold', 16, [1, 0], ['brute', 'sentinel', 'wraith', 'cultist', 'spitter', 'crab', 'leviathan-spawn']),
  M('High Water Mark', 'ROUT THE LAST HOST', 'rout', 16, [0, -1], ['leviathan-spawn', 'cultist', 'sentinel', 'hooker', 'wraith', 'shaman', 'brute']),
  M('The Last Gate', 'SLAY THE WARDEN OF THE LAST GATE', 'boss', 18, [1, 0], ['sentinel', 'cultist', 'leviathan-spawn', 'shaman', 'wraith'], 7),
];

// The 9th boss, The Tide Itself, guards the ledger's secret final node:
// map 24 swaps to it once the campaign has been cleared once (new game+).
export const FINAL_BOSS_INDEX = 8;

// Deterministic terrain for a map: causeway spine on hold maps, scattered
// forest/pool/stone/rock elsewhere, clear banks where armies deploy.
export function terrainFor(mapIndex) {
  const map = MAPS[mapIndex];
  const rng = makeRng(seedFrom(map.name));
  const grid = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) {
      let t = '.';
      const r = rng();
      if (r < 0.13) t = 'F';
      else if (r < 0.20) t = 'W';
      else if (r < 0.27) t = 'H';
      else if (r < 0.32) t = 'R';
      row.push(t);
    }
    grid.push(row);
  }
  if (map.kind === 'hold') {
    for (let x = 0; x < COLS; x++) grid[3][x] = 'C';
    for (let x = 2; x < COLS - 2; x++) grid[4][x] = 'C';
  }
  // Deploy banks: players west (x 0-1), foes east (x 9-10) — always clear.
  for (let y = 0; y < ROWS; y++) {
    grid[y][0] = '.'; grid[y][1] = y % 3 === 0 ? 'H' : '.';
    grid[y][COLS - 1] = '.'; grid[y][COLS - 2] = y % 3 === 1 ? 'F' : '.';
  }
  return grid;
}

export function isBossMap(mapIndex) {
  return MAPS[mapIndex].boss >= 0;
}

export function tideArrow(tide) {
  if (tide[0] === 1) return '→';
  if (tide[0] === -1) return '←';
  if (tide[1] === 1) return '↓';
  return '↑';
}

export function tideName(tide) {
  if (tide[0] === 1) return 'east';
  if (tide[0] === -1) return 'west';
  if (tide[1] === 1) return 'south';
  return 'north';
}
