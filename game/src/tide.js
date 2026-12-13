// tide.js — the one rule of TIDEBOUND: at the end of every round the tide
// shoves EVERY unit, friend and foe, one tile with the current. Anchored
// units (bulwarks, iron boots) hold; a unit shoved into rock, a wall of
// bodies, or the map edge stays and takes 2 crush damage. Units left
// standing in the flood take 1 damage unless they are flood-proof.

import { inside, isFlooded } from './combat.js';

export function isAnchored(state, unit) {
  if (unit.abilities?.anchor || unit.mods?.anchor) return true;
  // Anchor chain: an ally beside you with the chain holds you fast.
  return state.units.some((u) =>
    u.hp > 0 && u.side === unit.side && u.mods?.anchorAura &&
    Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y) === 1);
}

// Apply the end-of-round shove. Returns log lines describing what moved,
// what held, and what got crushed — the player must be able to audit it.
export function applyTide(state) {
  const [dx, dy] = state.map.tide;
  const log = [];
  // Farthest-downstream units move first so chains slide instead of jam.
  const living = state.units.filter((u) => u.hp > 0);
  living.sort((a, b) => (b.x * dx + b.y * dy) - (a.x * dx + a.y * dy));
  let shoved = 0, held = 0, crushed = 0;
  for (const unit of living) {
    if (isAnchored(state, unit)) { held++; continue; }
    const nx = unit.x + dx, ny = unit.y + dy;
    const blocked = !inside(nx, ny) || state.terrain[ny][nx] === 'R' ||
      state.units.some((u) => u.hp > 0 && u.x === nx && u.y === ny);
    if (blocked) {
      unit.hp -= 2;
      crushed++;
      log.push(`${unit.name} crushed against the bank (−2 HP)`);
    } else {
      unit.x = nx; unit.y = ny;
      shoved++;
    }
  }
  // Flood damage for anyone the water caught.
  for (const unit of state.units) {
    if (unit.hp <= 0) continue;
    if (isFlooded(state, unit.x, unit.y) && state.terrain[unit.y][unit.x] !== 'C') {
      if (unit.mods?.floodProof || unit.abilities?.floodborn) continue;
      const dmg = 1 + (unit.mods?.floodWeak || 0);
      unit.hp -= dmg;
      log.push(`${unit.name} stands in the flood (−${dmg} HP)`);
    }
    if (unit.mods?.regen) unit.hp = Math.min(unit.maxHp, unit.hp + unit.mods.regen);
    if (unit.mods?.burn) unit.hp -= unit.mods.burn;
    if (unit.mods?.forestHeal && state.terrain[unit.y][unit.x] === 'F') {
      unit.hp = Math.min(unit.maxHp, unit.hp + unit.mods.forestHeal);
    }
  }
  log.unshift(`🌊 The tide shoves ${shoved} units ${state.tideWord}` +
    (held ? ` · ${held} anchored held fast` : '') +
    (crushed ? ` · ${crushed} crushed` : ''));
  return log;
}

// Where the flood front will stand next round (for the warning strip).
export function nextFloodDepth(state) {
  return state.turn % 6;
}
