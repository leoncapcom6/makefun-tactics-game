// main.js — TIDEBOUND game state and rules wiring: campaign flow across
// 24 maps, player phase (select / move / preview / strike), enemy phase
// resolving telegraphed intents, the end-of-round tide shove, between-map
// drafts, and deterministic ?shot= staging for screenshots.

import { makeRng, pick, shuffled } from './rng.js';
import { UNITS, unitByKey, factionOf } from './roster.js';
import { FOES, BOSSES, foeById } from './foes.js';
import { MAPS, terrainFor, tideName } from './maps.js';
import { UPGRADES, upgradeById } from './upgrades.js';
import { moveRange, attackTiles, previewAttack, resolveAttack, manhattan, key } from './combat.js';
import { applyTide } from './tide.js';
import {
  boardHTML, topbarHTML, turnStripHTML, censusHTML, sideHTML,
  draftHTML, ledgerHTML, overlayHTML, esc,
} from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || window.__SEED || 20261213);
const shot = params.get('shot') || window.__SHOT || '';

const CLASS_ABILITIES = {
  bulwark: { anchor: true }, skirmisher: { slipstream: true },
  lancer: { skewer: true }, tidecaller: { shoveTarget: true },
  netter: { snare: true }, diver: { floodborn: true },
  falconer: { mark: true }, medic: { heal: true },
  pyre: { splash: true }, harpooner: { drag: true },
};

let uid = 1;
function makePlayerUnit(unitKey, x, y) {
  const base = unitByKey(unitKey);
  return {
    uid: uid++, side: 'player', classId: base.classId, tier: base.tier,
    name: base.name, shape: base.shape, color: factionOf(base.faction).color,
    hp: base.hp, maxHp: base.hp, move: base.move, range: base.range,
    dmg: base.dmg, speed: base.speed, x, y, acted: false, movedTiles: 0,
    mods: {}, abilities: CLASS_ABILITIES[base.classId] || {},
    abilityText: base.ability, intent: null,
  };
}

function makeFoe(foeId, x, y, scale = 0) {
  const base = foeById(foeId);
  const boss = BOSSES.some((b) => b.id === foeId);
  const hp = base.hp + scale * 2;
  return {
    uid: uid++, side: 'foe', foeId, boss, name: base.name, shape: base.shape,
    hp, maxHp: hp, move: base.move, range: base.range,
    dmg: base.dmg + Math.floor(scale / 3), speed: base.speed, x, y,
    acted: false, movedTiles: 0, mods: {}, abilities: {},
    abilityText: boss ? base.rule : '', intentKind: base.intent || 'strike',
    intent: null,
  };
}

const state = {
  rng: makeRng(seed),
  screen: 'battle', phase: 'player',
  mapIndex: 0, cleared: 0, turn: 1, score: 0,
  map: MAPS[0], terrain: terrainFor(0), tideWord: tideName(MAPS[0].tide),
  units: [], squad: [], selected: null, hoverUnit: null, preview: null,
  moveTiles: null, atkTiles: null, cursor: { x: 2, y: 3 },
  log: [], draft: [], bigIntents: false, endText: '',
  stats: { damageDealt: 0, kills: 0, shoves: 0, mapsHeld: 0 },
};

function logLine(text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 9);
}

const living = (side) => state.units.filter((u) => u.hp > 0 && (!side || u.side === side));
const unitAt = (x, y) => living().find((u) => u.x === x && u.y === y);

// ---- enemy intents: telegraphed before the player commits -------------
function computeIntents() {
  for (const foe of living('foe')) {
    const targets = living('player').sort((a, b) => manhattan(foe, a) - manhattan(foe, b));
    if (!targets.length) { foe.intent = null; continue; }
    const target = targets[0];
    const dist = manhattan(foe, target);
    if (dist <= foe.range) {
      const p = previewAttack(state, foe, target);
      const kind = foe.intentKind === 'strike' ? 'strike' : foe.intentKind;
      foe.intent = {
        kind, dmg: p.dmg, targetUid: target.uid,
        text: `${kind === 'snare' ? 'Snare' : kind === 'drag' ? 'Drag' : kind === 'surge' ? 'Surge' : 'Strike'} ${target.name} for −${p.dmg} HP (${p.hit}% hit)`,
      };
    } else {
      // Best reachable tile toward the target (for the ➜ destination mark).
      const range = moveRange(state, foe);
      let best = { x: foe.x, y: foe.y }, bestScore = dist;
      for (const k of range.keys()) {
        const [x, y] = k.split(',').map(Number);
        const d = Math.abs(x - target.x) + Math.abs(y - target.y);
        if (d < bestScore) { bestScore = d; best = { x, y }; }
      }
      foe.intent = {
        kind: 'move', tx: best.x, ty: best.y, targetUid: target.uid,
        text: `Move to ${best.x + 1},${best.y + 1}, hunting ${target.name}`,
      };
    }
  }
}

// ---- map setup ---------------------------------------------------------
const PLAYER_SPOTS = [[1, 1], [2, 3], [1, 5], [2, 6], [0, 3], [2, 1], [0, 6], [1, 7]];
const FOE_SPOTS = [[9, 1], [10, 3], [9, 5], [8, 2], [10, 6], [9, 7], [8, 5], [10, 0], [8, 7], [9, 3]];

function startMap(index) {
  state.mapIndex = index;
  state.map = MAPS[index];
  state.terrain = terrainFor(index);
  state.tideWord = tideName(state.map.tide);
  state.turn = 1;
  state.phase = 'player';
  state.screen = 'battle';
  state.selected = null; state.preview = null;
  state.moveTiles = null; state.atkTiles = null;
  state.squad.forEach((u, i) => {
    const [x, y] = PLAYER_SPOTS[i % PLAYER_SPOTS.length];
    u.x = x; u.y = y; u.acted = false; u.snared = false; u.marked = false; u.movedTiles = 0;
    if (u.hp <= 0) u.hp = Math.ceil(u.maxHp / 2); // rescued between maps
  });
  const foes = state.map.foes.map((id, i) => {
    const [x, y] = FOE_SPOTS[i % FOE_SPOTS.length];
    return makeFoe(id, x, y, index);
  });
  if (state.map.boss >= 0) foes.push(makeFoe(BOSSES[state.map.boss].id, 10, 4, index));
  state.units = [...state.squad, ...foes];
  logLine(`⚑ Map ${index + 1}/24 — ${state.map.name}: ${state.map.objective} within ${state.map.turns} turns.`);
  logLine(`🌊 Current runs ${state.tideWord}. The tide shoves every unit each round.`);
  computeIntents();
  render();
}

function newCampaign() {
  state.rng = makeRng(seed);
  state.score = 0; state.cleared = 0;
  state.stats = { damageDealt: 0, kills: 0, shoves: 0, mapsHeld: 0 };
  state.log = [];
  state.squad = ['lancer-1', 'archer-1', 'bulwark-1', 'tidecaller-1', 'medic-1', 'skirmisher-1']
    .map((k, i) => makePlayerUnit(k, PLAYER_SPOTS[i][0], PLAYER_SPOTS[i][1]));
  startMap(0);
}

// ---- player actions ----------------------------------------------------
function select(unit) {
  state.selected = unit;
  state.preview = null;
  if (unit && unit.side === 'player' && !unit.acted && state.phase === 'player') {
    state.moveTiles = unit.moved ? new Map() : moveRange(state, unit);
    state.atkTiles = attackTiles(state, unit);
  } else {
    state.moveTiles = null; state.atkTiles = null;
  }
  render();
}

function afterAction(unit) {
  unit.acted = true;
  state.moveTiles = null; state.atkTiles = null; state.preview = null;
  checkEnd();
  computeIntents();
  render();
}

function playerAttack(attacker, defender) {
  if (attacker.abilities.heal && defender.side === 'player') {
    const healed = Math.min(8, defender.maxHp - defender.hp);
    defender.hp += healed;
    logLine(`✚ ${attacker.name} dresses ${defender.name}'s wounds (+${healed} HP)`);
    afterAction(attacker);
    return;
  }
  const result = resolveAttack(state, attacker, defender);
  state.stats.damageDealt += result.dealt;
  state.score += result.dealt * 120 + (result.died ? 2400 : 0);
  if (result.hitLanded) {
    logLine(`⚔ ${attacker.name} hits ${defender.name} for −${result.dealt} HP${result.died ? ' — drowned! ☠' : ''}`);
    if (result.died) state.stats.kills++;
    if (attacker.abilities.shoveTarget && !result.died) shoveOne(defender, state.map.tide);
    if (attacker.abilities.drag && !result.died) {
      const dx = Math.sign(attacker.x - defender.x), dy = Math.sign(attacker.y - defender.y);
      shoveOne(defender, Math.abs(attacker.x - defender.x) >= Math.abs(attacker.y - defender.y) ? [dx, 0] : [0, dy]);
    }
    if (attacker.abilities.splash || attacker.mods.splash) {
      const splash = attacker.mods.splash || 3;
      for (const u of living('foe')) {
        if (u !== defender && manhattan(u, defender) === 1) {
          u.hp -= splash;
          logLine(`🔥 Ember splash burns ${u.name} (−${splash} HP)`);
          if (u.hp <= 0) state.stats.kills++;
        }
      }
    }
    if (defender.mods?.thorns) attacker.hp -= defender.mods.thorns;
  } else {
    logLine(`💨 ${attacker.name} misses ${defender.name} (${result.hit}% hit — ${result.reasons[0] || 'the marsh intervenes'})`);
  }
  afterAction(attacker);
}

function shoveOne(unit, [dx, dy]) {
  const nx = unit.x + dx, ny = unit.y + dy;
  if (nx < 0 || ny < 0 || nx > 10 || ny > 7) return;
  if (state.terrain[ny][nx] === 'R' || unitAt(nx, ny)) return;
  unit.x = nx; unit.y = ny;
  logLine(`🌊 ${unit.name} is shoved to ${nx + 1},${ny + 1}`);
}

function clickTile(x, y) {
  if (state.screen !== 'battle' || state.phase !== 'player') return;
  state.cursor = { x, y };
  const clicked = unitAt(x, y);
  const sel = state.selected;
  if (sel && !sel.acted && clicked && clicked !== sel) {
    const inRange = state.atkTiles?.has(key(x, y));
    const healTarget = sel.abilities.heal && clicked.side === 'player';
    if (inRange && (clicked.side === 'foe' || healTarget)) {
      if (state.preview?.defender === clicked) { playerAttack(sel, clicked); return; }
      state.preview = { attacker: sel, defender: clicked };
      render();
      return;
    }
  }
  if (clicked && clicked.side === 'player') { select(clicked); return; }
  if (sel && !sel.acted && !sel.moved && state.moveTiles?.has(key(x, y))) {
    sel.movedTiles = Math.abs(x - sel.x) + Math.abs(y - sel.y);
    sel.x = x; sel.y = y; sel.moved = true;
    state.moveTiles = new Map();
    state.atkTiles = attackTiles(state, sel);
    state.preview = null;
    logLine(`➜ ${sel.name} moves to ${x + 1},${y + 1} — strike a foe in red, or click ${sel.name} to wait.`);
    computeIntents();
    render();
    return;
  }
  if (clicked) { select(clicked); return; }
  select(null);
}

// ---- enemy phase + tide ------------------------------------------------
function endTurn() {
  if (state.phase !== 'player' || state.screen !== 'battle') return;
  state.phase = 'enemy';
  state.selected = null; state.preview = null;
  state.moveTiles = null; state.atkTiles = null;
  logLine('🌊 Enemy phase — intents resolve…');
  render();
  const foes = living('foe').sort((a, b) => b.speed - a.speed);
  let i = 0;
  const step = () => {
    if (state.screen !== 'battle') return;
    if (i < foes.length) {
      const foe = foes[i++];
      if (foe.hp > 0) enemyAct(foe);
      render();
      setTimeout(step, 420);
      return;
    }
    finishRound();
  };
  setTimeout(step, 420);
}

function enemyAct(foe) {
  const targets = living('player').sort((a, b) => {
    const taunt = (b.mods.taunt || 0) - (a.mods.taunt || 0);
    return taunt || manhattan(foe, a) - manhattan(foe, b);
  });
  if (!targets.length) return;
  let target = targets[0];
  if (manhattan(foe, target) > foe.range && !foe.snared) {
    const range = moveRange(state, foe);
    let best = null, bestScore = Infinity;
    for (const k of range.keys()) {
      const [x, y] = k.split(',').map(Number);
      const d = Math.abs(x - target.x) + Math.abs(y - target.y);
      const score = d * 10 + (range.get(k) || 0);
      if (score < bestScore) { bestScore = score; best = { x, y }; }
    }
    if (best) {
      foe.movedTiles = Math.abs(best.x - foe.x) + Math.abs(best.y - foe.y);
      foe.x = best.x; foe.y = best.y;
    }
  }
  target = living('player').filter((p) => manhattan(foe, p) <= foe.range)
    .sort((a, b) => a.hp - b.hp)[0];
  if (target) {
    const result = resolveAttack(state, foe, target);
    if (result.hitLanded) {
      logLine(`⚔ ${foe.name} hits ${target.name} for −${result.dealt} HP${result.died ? ' — down! ☠' : ''}`);
      if (target.mods?.thorns) foe.hp -= target.mods.thorns;
      if (foe.intentKind === 'drag') shoveOne(target, [-state.map.tide[0], -state.map.tide[1]]);
      if (foe.intentKind === 'surge') shoveOne(target, state.map.tide);
    } else {
      logLine(`💨 ${foe.name} misses ${target.name} (${result.hit}% hit — ${result.reasons[0] || 'cover held'})`);
    }
  } else {
    logLine(`➜ ${foe.name} advances through the marsh`);
  }
  foe.acted = true;
}

function finishRound() {
  const tideLog = applyTide(state);
  tideLog.forEach(logLine);
  state.stats.shoves += living().length;
  state.score += 900;
  for (const u of state.units) {
    u.acted = false; u.moved = false; u.movedTiles = 0;
    if (u.side === 'player') u.snared = false;
  }
  state.turn++;
  state.phase = 'player';
  if (checkEnd()) { render(); return; }
  computeIntents();
  logLine(`⚑ Turn ${state.turn}/${state.map.turns} — ${state.map.objective}`);
  render();
}

function checkEnd() {
  if (state.screen !== 'battle') return true;
  const playersAlive = living('player').length;
  const foesAlive = living('foe').length;
  const bossAlive = living('foe').some((u) => u.boss);
  if (playersAlive === 0) {
    state.screen = 'lost';
    state.endText = `Your squad drowned on map ${state.mapIndex + 1} (${state.map.name}) at turn ${state.turn}. The causeway keeps its secrets.`;
    return true;
  }
  const heldLongEnough = state.map.kind === 'hold' && state.turn > state.map.turns;
  const bossSlain = state.map.kind === 'boss' && !bossAlive;
  if (foesAlive === 0 || heldLongEnough || bossSlain) {
    state.cleared = Math.max(state.cleared, state.mapIndex + 1);
    state.stats.mapsHeld++;
    state.score += 8000 + Math.max(0, state.map.turns - state.turn) * 700;
    if (state.mapIndex >= MAPS.length - 1) {
      state.screen = 'won';
      state.endText = 'All 24 maps held, all 9 bosses drowned. The last gate stands dry above a falling tide — and your name is carved into its stone.';
    } else {
      openDraft();
    }
    return true;
  }
  if (state.turn > state.map.turns && state.map.kind !== 'hold') {
    state.screen = 'lost';
    state.endText = `The turn limit drowned you on ${state.map.name}: ${state.map.objective} was not done in ${state.map.turns} turns, and the flood took the road.`;
    return true;
  }
  return false;
}

// ---- draft -------------------------------------------------------------
function openDraft() {
  const rng = state.rng;
  const ownedClasses = new Set(state.squad.map((u) => u.classId));
  const newUnits = UNITS.filter((u) => u.tier === 2 && !ownedClasses.has(u.classId));
  const unitOffer = pick(rng, newUnits.length ? newUnits : UNITS.filter((u) => u.tier === 2));
  const upgrade = pick(rng, UPGRADES);
  state.draft = [
    {
      kind: 'unit', kindLabel: `NEW UNIT · TIER II · ${factionOf(unitOffer.faction).name.toUpperCase()}`,
      name: unitOffer.name, shape: unitOffer.shape, unitKey: unitOffer.key,
      plus: `Move ${unitOffer.move} · Range ${unitOffer.range} · Damage ${unitOffer.dmg} · HP ${unitOffer.hp}`,
      minus: 'Starts at the west bank, tide-exposed',
      desc: unitOffer.ability,
    },
    {
      kind: 'upgrade', kindLabel: 'SQUAD UPGRADE · APPLIES TO EVERYONE',
      name: upgrade.name, shape: UNITS[0].shape, upgradeId: upgrade.id,
      plus: upgrade.plus, minus: upgrade.minus,
      desc: 'Bolted, lashed or sworn onto every unit in the squad before the next map.',
    },
    {
      kind: 'rescue', kindLabel: 'RESCUE BARGE · IMMEDIATE',
      name: 'Lantern Barge', shape: UNITS.find((u) => u.classId === 'medic').shape,
      plus: 'Heal the whole squad 60% and revive the fallen',
      minus: 'No new unit, no new upgrade',
      desc: 'The barge poles through the flood with soup, splints and dry socks.',
    },
  ];
  state.screen = 'draft';
  logLine('⚑ Map cleared — draft one before the next tide.');
}

function takeDraft(index) {
  const offer = state.draft[index];
  if (!offer) return;
  if (offer.kind === 'unit') {
    if (state.squad.length < 8) {
      state.squad.push(makePlayerUnit(offer.unitKey, 0, 0));
    } else {
      const weakest = state.squad.slice().sort((a, b) => a.tier - b.tier)[0];
      const upgraded = makePlayerUnit(`${weakest.classId}-${Math.min(3, weakest.tier + 1)}`, 0, 0);
      Object.assign(weakest, upgraded, { mods: weakest.mods });
    }
    logLine(`✚ ${offer.name} joins the squad`);
  } else if (offer.kind === 'upgrade') {
    const upgrade = upgradeById(offer.upgradeId);
    for (const u of state.squad) {
      for (const [k, v] of Object.entries(upgrade.effect)) {
        u.mods[k] = (u.mods[k] || 0) + v;
      }
      if (upgrade.effect.hp) { u.maxHp = Math.max(5, u.maxHp + upgrade.effect.hp); u.hp += Math.max(0, upgrade.effect.hp); }
    }
    logLine(`⬆ Squad upgrade fitted: ${upgrade.name} (${upgrade.plus}; ${upgrade.minus})`);
  } else {
    for (const u of state.squad) u.hp = Math.min(u.maxHp, Math.max(u.hp, 0) + Math.ceil(u.maxHp * 0.6));
    logLine('✚ The lantern barge patches everyone up');
  }
  startMap(state.mapIndex + 1);
}

// ---- rendering + input ---------------------------------------------------
const app = document.getElementById('app');

function render() {
  let body = '';
  if (state.screen === 'draft') {
    body = topbarHTML(state) + draftHTML(state);
  } else if (state.screen === 'ledger') {
    body = topbarHTML(state) + ledgerHTML(state, MAPS);
  } else {
    const banner = state.bigIntents
      ? '<div class="banner">☠ ENEMY INTENT — every strike is telegraphed: plan around the badges</div>' : '';
    body = topbarHTML(state) + (state.bigIntents ? banner : turnStripHTML(state)) +
      `<div class="stage">${boardHTML(state)}${sideHTML(state)}</div>`;
  }
  app.innerHTML = body + censusHTML() + overlayHTML(state);
  bind();
}

function bind() {
  app.querySelectorAll('.tile').forEach((tile) => {
    const x = Number(tile.dataset.x), y = Number(tile.dataset.y);
    tile.addEventListener('click', () => clickTile(x, y));
    tile.addEventListener('mouseenter', () => {
      state.cursor = { x, y };
      const u = unitAt(x, y);
      state.hoverUnit = u || null;
      const sel = state.selected;
      if (sel && u && u.side === 'foe' && state.atkTiles?.has(key(x, y))) {
        if (state.preview?.defender !== u) { state.preview = { attacker: sel, defender: u }; render(); }
      }
    });
  });
  app.querySelectorAll('[data-draft]').forEach((card) => {
    card.addEventListener('click', () => takeDraft(Number(card.dataset.draft)));
  });
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('endturn', endTurn);
  on('ledgerbtn', () => { state.returnScreen = state.screen; state.screen = 'ledger'; render(); });
  on('backbtn', () => { state.screen = state.returnScreen === 'ledger' ? 'battle' : (state.returnScreen || 'battle'); render(); });
  on('helpbtn', () => { state.returnScreen = state.screen; state.screen = 'help'; render(); });
  on('closehelp', () => { state.screen = state.returnScreen || 'battle'; render(); });
  on('restart', newCampaign);
}

document.addEventListener('keydown', (e) => {
  if (state.screen === 'help') { state.screen = state.returnScreen || 'battle'; render(); return; }
  const k = e.key.toLowerCase();
  if (k === 'l') { state.returnScreen = state.screen; state.screen = state.screen === 'ledger' ? 'battle' : 'ledger'; render(); return; }
  if (state.screen !== 'battle') return;
  if (k === 'e') endTurn();
  else if (k === 'escape') select(null);
  else if (k === 'tab') {
    e.preventDefault();
    const ready = living('player').filter((u) => !u.acted);
    if (ready.length) {
      const idx = ready.indexOf(state.selected);
      select(ready[(idx + 1) % ready.length]);
    }
  } else if (k === 'enter' || k === ' ') {
    e.preventDefault();
    clickTile(state.cursor.x, state.cursor.y);
  } else if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
    e.preventDefault();
    const dx = k === 'arrowleft' || k === 'a' ? -1 : k === 'arrowright' || k === 'd' ? 1 : 0;
    const dy = k === 'arrowup' || k === 'w' ? -1 : k === 'arrowdown' || k === 's' ? 1 : 0;
    state.cursor.x = Math.max(0, Math.min(10, state.cursor.x + dx));
    state.cursor.y = Math.max(0, Math.min(7, state.cursor.y + dy));
    state.hoverUnit = unitAt(state.cursor.x, state.cursor.y) || null;
    render();
  }
});

function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  app.style.transform = `scale(${scale})`;
}
addEventListener('resize', fit);

// ---- deterministic screenshot staging (?shot=cover|intent|draft|ledger)
function stageBattle() {
  state.rng = makeRng(seed);
  state.mapIndex = 0;
  state.map = { ...MAPS[0], turns: 14 };
  state.terrain = terrainFor(0);
  state.tideWord = 'east';
  state.turn = 9;
  state.cleared = 8;
  state.score = 141260;
  state.stats = { damageDealt: 96480, kills: 187, shoves: 612, mapsHeld: 8 };
  const squadSpec = [
    ['lancer-2', 4, 3, 24], ['archer-2', 2, 1, 18], ['bulwark-2', 5, 4, 31],
    ['tidecaller-2', 3, 6, 15], ['medic-1', 2, 5, 19], ['skirmisher-2', 6, 2, 17],
    ['pyre-2', 3, 2, 21],
  ];
  state.squad = squadSpec.map(([k, x, y, hp]) => {
    const u = makePlayerUnit(k, x, y); u.hp = hp; return u;
  });
  const foeSpec = [
    ['crab', 6, 3, 19], ['husk', 7, 2, 16], ['spitter', 9, 1, 15],
    ['raider', 7, 5, 12], ['wraith', 8, 4, 17], ['snarer', 9, 6, 18],
    ['brute', 8, 6, 27], ['archer-foe', 10, 2, 16], ['eel', 6, 6, 11],
  ];
  const foes = foeSpec.map(([id, x, y, hp]) => {
    const u = makeFoe(id, x, y, 4); u.hp = hp; return u;
  });
  state.units = [...state.squad, ...foes];
  state.screen = 'battle';
  state.phase = 'player';
  state.log = [
    '🌊 The tide shoves 13 units east · 1 anchored held fast · 2 crushed',
    '⚔ Tide Lancer hits Causeway Crab for −9 HP',
    '💨 Brine Spitter misses Reed Archer (65% hit — reed forest cover)',
    '✚ Medic dresses Bulwark\'s wounds (+8 HP)',
    '⚑ Turn 9/14 — HOLD THE CAUSEWAY',
  ];
  computeIntents();
  // Selected lancer previews a strike on the crab beside it: −9 HP.
  const lancer = state.squad[0];
  const crab = foes[0];
  select(lancer);
  state.preview = { attacker: lancer, defender: crab };
  state.cursor = { x: crab.x, y: crab.y };
  render();
}

function stage() {
  if (shot === 'cover') { stageBattle(); return; }
  if (shot === 'intent') {
    stageBattle();
    state.bigIntents = true;
    state.phase = 'enemy';
    state.selected = null; state.moveTiles = null; state.atkTiles = null;
    // Preview shows the worst incoming strike instead.
    const wraith = state.units.find((u) => u.foeId === 'wraith');
    const bulwark = state.squad[2];
    wraith.x = 6; wraith.y = 4;
    computeIntents();
    state.preview = { attacker: wraith, defender: bulwark };
    state.log = [
      '☠ Enemy intent locked — 9 badges, every strike telegraphed',
      '🌊 Tide next: shoves every unit east, flood front rises',
      '⚔ Tide Lancer hits Causeway Crab for −9 HP',
      '⚑ Turn 9/14 — HOLD THE CAUSEWAY',
    ];
    render();
    return;
  }
  if (shot === 'draft') {
    stageBattle();
    state.mapIndex = 8; state.cleared = 9; state.score = 203480;
    state.map = { ...MAPS[8], turns: 14 };
    state.draft = [
      {
        kind: 'unit', kindLabel: 'NEW UNIT · TIER II · BRINE COVENANT',
        name: 'Brine Tidecaller', shape: unitByKey('tidecaller-2').shape, unitKey: 'tidecaller-2',
        plus: 'Move 4 · Range 3 · Damage 9 · HP 25',
        minus: 'Starts at the west bank, tide-exposed',
        desc: 'Crosscurrent: every attack also shoves the target 1 tile with the current.',
      },
      {
        kind: 'upgrade', kindLabel: 'SQUAD UPGRADE · APPLIES TO EVERYONE',
        name: 'Iron Boots', shape: unitByKey('bulwark-2').shape, upgradeId: 'iron-boots',
        plus: 'Tide shoves you 0 tiles — the whole squad anchors',
        minus: '−1 move for every unit',
        desc: 'Bolted, lashed or sworn onto every unit in the squad before the next map.',
      },
      {
        kind: 'rescue', kindLabel: 'RESCUE BARGE · IMMEDIATE',
        name: 'Lantern Barge', shape: unitByKey('medic-1').shape,
        plus: 'Heal the whole squad 60% and revive the fallen',
        minus: 'No new unit, no new upgrade',
        desc: 'The barge poles through the flood with soup, splints and dry socks.',
      },
    ];
    state.screen = 'draft';
    render();
    return;
  }
  if (shot === 'ledger') {
    stageBattle();
    state.mapIndex = 11; state.cleared = 11; state.score = 286540;
    state.map = MAPS[11];
    state.stats = { damageDealt: 184320, kills: 342, shoves: 1086, mapsHeld: 11 };
    // Album shows 12 of 16 classes recruited across the run.
    const album = ['lancer', 'bulwark', 'warden', 'archer', 'medic', 'skirmisher',
      'tidecaller', 'netter', 'diver', 'pyre', 'cinder', 'harpooner'];
    state.squad = album.map((c, i) => makePlayerUnit(`${c}-${(i % 3) + 1}`, 0, 0));
    state.screen = 'ledger';
    render();
    return;
  }
  newCampaign();
}

fit();
stage();
