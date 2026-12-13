// combat.js — movement ranges, attack ranges and the damage preview.
// The preview is the heart of the feel: before any attack confirms, the
// player sees exact damage, hit chance, and WHY it might miss (forest
// cover, high ground, flood footing) as readable reason lines.

import { COLS, ROWS, TERRAIN } from './maps.js';

export const key = (x, y) => `${x},${y}`;
export const terrainAt = (state, x, y) => TERRAIN[state.terrain[y][x]];
export const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra over terrain costs. Occupied tiles block passage (allies may be
// passed through, foes may not), rock never opens. Returns Map key -> cost.
export function moveRange(state, unit) {
  const budget = effectiveMove(state, unit);
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, cost] = queue.shift();
    if (cost > dist.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inside(nx, ny)) continue;
      const terrain = state.terrain[ny][nx];
      if (terrain === 'R') continue;
      const occupant = state.units.find((u) => u.hp > 0 && u.x === nx && u.y === ny);
      if (occupant && occupant.side !== unit.side) continue;
      let step = TERRAIN[terrain].cost;
      if (unit.abilities?.slipstream) step = 1;
      if (isFlooded(state, nx, ny) && !unit.abilities?.slipstream) step += 1;
      const next = cost + step;
      if (next > budget) continue;
      if (next < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), next);
        queue.push([nx, ny, next]);
      }
    }
  }
  // Cannot end on an occupied tile.
  for (const u of state.units) {
    if (u.hp > 0 && u !== unit) dist.delete(key(u.x, u.y));
  }
  return dist;
}

export function effectiveMove(state, unit) {
  if (unit.snared) return 0;
  let move = unit.move + (unit.mods?.move || 0);
  if (isFlooded(state, unit.x, unit.y)) move += unit.mods?.floodMove || 0;
  return Math.max(0, move);
}

export function effectiveRange(state, unit) {
  let range = unit.range + (unit.mods?.range || 0);
  if (state.terrain[unit.y][unit.x] === 'H' || unit.mods?.alwaysHigh) range += 1;
  return Math.max(1, range);
}

// Tiles the unit could strike from where it stands (red overlay).
export function attackTiles(state, unit) {
  const range = effectiveRange(state, unit);
  const tiles = new Set();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= 1 && d <= range) tiles.add(key(x, y));
    }
  }
  return tiles;
}

// The flood front: columns (or rows) the tide has already claimed.
// Front depth grows one step per round, then the water falls back.
export function floodDepth(state) {
  return (state.turn - 1) % 6;
}

export function isFlooded(state, x, y) {
  const depth = floodDepth(state);
  const [dx, dy] = state.map.tide;
  if (dx === 1) return x < depth;
  if (dx === -1) return x >= COLS - depth;
  if (dy === 1) return y < depth;
  return y >= ROWS - depth;
}

// Full preview of attacker -> defender: damage, hit %, reason lines.
export function previewAttack(state, attacker, defender) {
  const reasons = [];
  let dmg = attacker.dmg + (attacker.mods?.dmg || 0);
  let hit = 90 + (attacker.mods?.hit || 0);
  const dist = manhattan(attacker, defender);
  const atkTerrain = state.terrain[attacker.y][attacker.x];
  const defTerrain = state.terrain[defender.y][defender.x];

  if (atkTerrain === 'H' || attacker.mods?.alwaysHigh) {
    dmg += 2; hit += 10;
    reasons.push('+2 dmg, +10% hit — high ground');
  }
  if (defTerrain === 'F' && !attacker.mods?.pierce && !defender.mods?.noCover) {
    hit -= TERRAIN.F.cover;
    reasons.push('−25% hit — reed forest cover');
  } else if (defTerrain === 'H') {
    hit -= TERRAIN.H.cover;
    reasons.push('−10% hit — defender on high stones');
  }
  if (dist >= 3 && attacker.mods?.farDmg) {
    dmg += attacker.mods.farDmg;
    reasons.push(`+${attacker.mods.farDmg} dmg — glass arrows at range`);
  }
  if (dist === 1 && attacker.mods?.closeDmg) {
    dmg += attacker.mods.closeDmg;
    reasons.push(`${attacker.mods.closeDmg} dmg — long spear up close`);
  }
  if (isFlooded(state, attacker.x, attacker.y)) {
    if (attacker.abilities?.floodborn) { dmg += 3; reasons.push('+3 dmg — floodborn in the water'); }
    if (attacker.mods?.floodDmg) { dmg += attacker.mods.floodDmg; reasons.push(`+${attacker.mods.floodDmg} dmg — deep lungs`); }
    hit -= 5;
    reasons.push('−5% hit — footing in flood water');
  } else if (attacker.mods?.dryDmg) {
    dmg += attacker.mods.dryDmg;
    reasons.push(`${attacker.mods.dryDmg} dmg — dry land, shallow breath`);
  }
  if (attacker.movedTiles >= 3 && attacker.abilities?.skewer) {
    dmg += 3;
    reasons.push('+3 dmg — skewer charge');
  }
  if (defender.marked) { dmg += 2; reasons.push('+2 dmg — marked prey'); }
  if (defender.mods?.armor) { dmg -= defender.mods.armor; reasons.push(`−${defender.mods.armor} dmg — oak shield armor`); }
  if (defender.mods?.dodge && dist > 1) { hit -= defender.mods.dodge; reasons.push(`−${defender.mods.dodge}% hit — gale cloak`); }
  if (attacker.mods?.bloodTide) {
    const bonus = Math.floor((attacker.maxHp - attacker.hp) / 5);
    if (bonus > 0) { dmg += bonus; reasons.push(`+${bonus} dmg — blood tide charm`); }
  }
  dmg = Math.max(1, dmg);
  hit = Math.max(5, Math.min(100, hit));
  return { dmg, hit, reasons, kills: dmg >= defender.hp };
}

// Resolve one attack with the campaign RNG. Returns a log-ready result.
export function resolveAttack(state, attacker, defender) {
  const prev = previewAttack(state, attacker, defender);
  const roll = Math.floor(state.rng() * 100);
  const hitLanded = roll < prev.hit;
  let dealt = 0;
  if (hitLanded) {
    dealt = prev.dmg;
    defender.hp -= dealt;
    if (attacker.abilities?.snare || attacker.mods?.snare) defender.snared = true;
    if (attacker.abilities?.mark) defender.marked = true;
    if (defender.hp <= 0 && defender.mods?.lastStand && !defender.lastStandUsed) {
      defender.hp = 1;
      defender.lastStandUsed = true;
    }
  }
  return { ...prev, roll, hitLanded, dealt, died: defender.hp <= 0 };
}
