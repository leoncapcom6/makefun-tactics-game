// render.js — draws the whole game as DOM: board grid with terrain, flood
// front and current arrows, unit silhouettes with HP bars and intent
// badges, turn-order strip, damage-preview panel, draft and ledger.
// Pure string building from state; main.js owns input and rules.

import { COLS, ROWS, tideArrow } from './maps.js';
import { key, isFlooded, floodDepth, previewAttack } from './combat.js';
import { CLASSES, FACTIONS } from './roster.js';
import { figSVG, terrainSVG } from './art.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => Math.round(n).toLocaleString('en-US');

const TERR_CLASS = { '.': 't-plain', F: 't-forest', W: 't-pool', H: 't-high', R: 't-rock', C: 't-cause' };

// Figures are painted by art.js: two-tone faction gradients with an
// ink outline, so class silhouettes stay distinct at thumbnail size.
export function fig(unit) {
  return figSVG(unit);
}

function intentBadge(unit, big) {
  if (!unit.intent || unit.hp <= 0) return '';
  const it = unit.intent;
  const label = it.kind === 'move' ? `➜ ${it.tx + 1},${it.ty + 1}`
    : it.kind === 'snare' ? `SNARE −${it.dmg}`
    : it.kind === 'drag' ? `DRAG −${it.dmg}`
    : it.kind === 'surge' ? `SURGE −${it.dmg}`
    : `−${it.dmg} HP`;
  return `<div class="intent${big ? ' big' : ''}">${label}</div>`;
}

function unitHTML(state, unit) {
  const pct = Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100));
  const classes = ['unit', unit.side, unit.boss ? 'boss' : '',
    state.selected === unit ? 'selected' : '', unit.acted ? 'acted' : ''].join(' ');
  return `<div class="${classes}">
    ${intentBadge(unit, state.bigIntents)}
    ${unit.snared ? '<div class="snarebadge">🕸️</div>' : ''}
    <div class="fig">${fig(unit)}</div>
    <div class="ring"></div>
    <div class="hpbar"><i style="width:${pct}%"></i><b>${Math.max(0, unit.hp)}/${unit.maxHp}</b></div>
  </div>`;
}

// The 11x8 board: terrain, flood shading, move/attack overlays, intent
// destination markers, the glowing tide front and its current arrows.
export function boardHTML(state) {
  const byTile = new Map();
  for (const u of state.units) if (u.hp > 0) byTile.set(key(u.x, u.y), u);
  const destTiles = new Set();
  if (state.bigIntents) {
    for (const u of state.units) {
      if (u.side === 'foe' && u.intent?.kind === 'move') destTiles.add(key(u.intent.tx, u.intent.ty));
    }
  }
  let cells = '';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = state.terrain[y][x];
      const k = key(x, y);
      const cls = ['tile', TERR_CLASS[t], (x + y) % 2 ? 'alt' : '',
        isFlooded(state, x, y) ? 'flooded' : '',
        state.moveTiles?.has(k) ? 'move' : '',
        state.atkTiles?.has(k) ? 'atk' : '',
        destTiles.has(k) ? 'dest' : '',
        state.cursor.x === x && state.cursor.y === y ? 'cursor' : ''].join(' ');
      const unit = byTile.get(k);
      cells += `<div class="${cls}" data-x="${x}" data-y="${y}">
        <div class="terr">${terrainSVG(t, x, y)}</div>${unit ? unitHTML(state, unit) : ''}</div>`;
    }
  }
  const depth = floodDepth(state);
  const [dx, dy] = state.map.tide;
  let front = '';
  if (depth > 0 && dx !== 0) {
    const left = dx === 1 ? depth * 76 - 4 : (COLS - depth) * 76 - 4;
    front = `<div class="tidefront" style="left:${left}px"></div>`;
  }
  if (depth > 0 && dy !== 0) {
    const top = dy === 1 ? depth * 76 - 4 : (ROWS - depth) * 76 - 4;
    front = `<div class="tidefront" style="left:0;right:0;top:${top}px;bottom:auto;width:auto;height:8px"></div>`;
  }
  const arrow = tideArrow(state.map.tide);
  const arrows = dx !== 0
    ? `<div class="tidearrows" style="left:18px;top:8px">${arrow.repeat(5)}</div>
       <div class="tidearrows" style="left:18px;bottom:2px">${arrow.repeat(5)}</div>`
    : `<div class="tidearrows" style="left:10px;top:14px;flex-direction:column;letter-spacing:0;line-height:1.5">${arrow.repeat(4)}</div>`;
  return `<div class="boardwrap"><div class="board">${cells}</div>${front}${arrows}</div>`;
}

export function topbarHTML(state) {
  return `<div class="topbar">
    <div class="logo">TIDE<span>BOUND</span></div>
    <div class="objective">⚑ ${esc(state.map.objective)} <small>· Turn ${state.turn}/${state.map.turns} · Map ${state.mapIndex + 1}/24 ${esc(state.map.name)}</small></div>
    <div class="scorebox"><div class="lab">RUN SCORE</div><div class="val">${fmt(state.score)}</div></div>
  </div>`;
}

// Turn order: every living unit by speed, foes in red, actor ringed.
export function turnStripHTML(state) {
  const order = state.units.filter((u) => u.hp > 0)
    .slice().sort((a, b) => b.speed - a.speed || (a.side === b.side ? 0 : a.side === 'player' ? -1 : 1));
  const chips = order.map((u) => `<div class="tchip ${u.side === 'foe' ? 'foe' : ''} ${state.selected === u ? 'now' : ''} ${u.acted ? 'done' : ''}" title="${esc(u.name)}">${fig(u)}<span class="spd">${u.speed}</span></div>`).join('');
  const phase = state.phase === 'enemy'
    ? '<div class="phasepill enemy">🌊 ENEMY PHASE</div>'
    : '<div class="phasepill">⚔ YOUR MOVE</div>';
  return `<div class="turnstrip"><div class="lab">TURN<br>ORDER</div>${chips}${phase}</div>`;
}

export function censusHTML() {
  return `<div class="census"><span><b>48</b> units × <b>3</b> tiers</span>·<span><b>16</b> foes with intents</span>·<span><b>9</b> bosses</span>·<span><b>4</b> factions</span>·<span><b>30</b> upgrades</span>·<span><b>24</b> maps</span></div>`;
}

function previewHTML(state) {
  const { attacker, defender } = state.preview || {};
  if (!attacker || !defender) {
    return `<div class="card preview"><h3>DAMAGE PREVIEW</h3>
      <div class="reason">Select a unit, then hover or tap a foe in the red
      range — exact damage, hit chance and miss reasons appear here before
      you commit.</div></div>`;
  }
  const p = previewAttack(state, attacker, defender);
  return `<div class="card preview"><h3>DAMAGE PREVIEW · click foe again to strike</h3>
    <div class="vs">${esc(attacker.name)} ⚔ ${esc(defender.name)} (${Math.max(0, defender.hp)} HP)</div>
    <div class="bigdmg">−${p.dmg} <small>HP</small></div>
    <div class="hitline">${p.hit}% HIT ${p.kills ? '<span class="kill">· KILLING BLOW ☠</span>' : ''}</div>
    ${p.reasons.map((r) => `<div class="reason">${esc(r)}</div>`).join('') || '<div class="reason">Clean shot — no cover, no modifiers.</div>'}
  </div>`;
}

function unitInfoHTML(state) {
  const u = state.selected || state.hoverUnit;
  if (!u) {
    return `<div class="card unitinfo"><h3>UNIT</h3><div class="stats">
      Blue tiles = move range · red tiles = attack range.<br>
      Forest cover −25% hit · high stones +1 range, +2 dmg.</div></div>`;
  }
  const intent = u.side === 'foe' && u.intent
    ? `<div class="ability">Intent: ${esc(u.intent.text)}</div>` : '';
  return `<div class="card unitinfo"><h3>${u.side === 'foe' ? (u.boss ? '☠ BOSS' : 'FOE') : 'YOUR UNIT'}${u.tier ? ` · TIER ${['I', 'II', 'III'][u.tier - 1]}` : ''}</h3>
    <div class="nm">${esc(u.name)}</div>
    <div class="stats">HP ${Math.max(0, u.hp)}/${u.maxHp} · Move ${u.move} · Range ${u.range} · Damage ${u.dmg} · Speed ${u.speed}</div>
    ${u.abilityText ? `<div class="ability">${esc(u.abilityText)}</div>` : ''}${intent}</div>`;
}

export function sideHTML(state) {
  const log = state.log.slice(0, 3).map((l) => `<div>${esc(l)}</div>`).join('');
  return `<div class="side">
    <div class="onerule">🌊 ONE RULE: the tide shoves every unit each round
      <small>Current runs ${state.tideWord} ${tideArrow(state.map.tide)} — friend and foe slide 1 tile at round's end. Anchors hold. Flood water bites.</small></div>
    ${previewHTML(state)}
    ${unitInfoHTML(state)}
    <div class="card log"><h3>BATTLE LOG</h3>${log}</div>
    <div class="btnrow">
      <button class="primary" id="endturn" ${state.phase !== 'player' ? 'disabled' : ''}>END TURN ⏭ tide ${tideArrow(state.map.tide)}</button>
      <button id="ledgerbtn">🗺 Ledger</button>
      <button id="helpbtn">?</button>
    </div>
    <div class="keys">Blue = move · red = attack · Tab next unit · E end turn · L ledger</div>
  </div>`;
}

export function rosterBarHTML(squad) {
  const chips = squad.map((u) =>
    `<div class="rosterchip">${fig(u)} ${esc(u.name)} <span style="color:#8fd3ee">${Math.max(0, u.hp)}/${u.maxHp}</span></div>`).join('');
  return `<div class="rosterbar"><div class="lab">YOUR<br>SQUAD</div>${chips}</div>`;
}

// Draft screen: three big cards, each a unit, an upgrade, or a rescue.
export function draftHTML(state) {
  const cards = state.draft.map((offer, i) => `<div class="draftcard" data-draft="${i}">
      <div class="kind">${esc(offer.kindLabel)}</div>
      <div class="fig">${fig(offer)}</div>
      <div class="nm">${esc(offer.name)}</div>
      <div class="plus">＋ ${esc(offer.plus)}</div>
      <div class="minus">－ ${esc(offer.minus)}</div>
      <div class="desc">${esc(offer.desc)}</div>
    </div>`).join('');
  return `<div class="screen">
    <h1>⚑ Map cleared — <span>draft one</span></h1>
    <div class="sub">The tide falls back. Choose who — or what — marches to map ${state.mapIndex + 2} of 24. Every gift has a price.</div>
    <div class="draftrow">${cards}</div>
    ${rosterBarHTML(state.squad)}
  </div>`;
}

// Campaign ledger: 24-node map, six-digit run statistics, 48-unit album.
export function ledgerHTML(state, maps) {
  const nodes = maps.map((m, i) => {
    const cls = ['node', i < state.cleared ? 'done' : '', i === state.mapIndex ? 'now' : '', m.boss >= 0 ? 'boss' : ''].join(' ');
    const mark = i < state.cleared ? '✓' : m.boss >= 0 ? '☠' : i === state.mapIndex ? '⚑' : '·';
    return `<div class="${cls}"><div class="n">${mark} ${i + 1}</div><div class="t">${esc(m.name)}</div></div>`;
  }).join('');
  const s = state.stats;
  const owned = new Set(state.squad.map((u) => u.classId));
  const cells = CLASSES.map((c) => `<div class="collcell ${owned.has(c.id) ? '' : 'locked'}">
      ${fig(c)}<div class="dots">${owned.has(c.id) ? '●●○' : '○○○'}</div></div>`).join('')
    + CLASSES.slice(0, 0).map(() => '').join('');
  const factionLine = FACTIONS.map((f) => `<span style="color:${f.color}">■</span> ${esc(f.name)}`).join(' &nbsp; ');
  return `<div class="screen">
    <h1>🗺 Campaign ledger — <span>${state.cleared}/24 maps held</span></h1>
    <div class="sub">${factionLine} &nbsp;·&nbsp; ☠ = boss map &nbsp;·&nbsp; the tide waits for no one</div>
    <div class="ledgergrid">
      <div class="nodes"><div class="nodepath">${nodes}</div>
        <div style="margin-top:12px;font-size:15px;color:#a8d8ee;font-weight:700">Next: <b style="color:#ffd166">${esc(maps[state.mapIndex].name)}</b> — ${esc(maps[state.mapIndex].objective)} in ${maps[state.mapIndex].turns} turns, current running ${state.tideWord}.</div>
      </div>
      <div class="ledgerstats">
        <div class="statgrid">
          <div class="statbox"><div class="lab">RUN SCORE</div><div class="val">${fmt(state.score)}</div></div>
          <div class="statbox"><div class="lab">DAMAGE DEALT</div><div class="val">${fmt(s.damageDealt)}</div></div>
          <div class="statbox"><div class="lab">FOES DROWNED</div><div class="val">${fmt(s.kills)}</div></div>
          <div class="statbox"><div class="lab">TIDE SHOVES SURVIVED</div><div class="val">${fmt(s.shoves)}</div></div>
        </div>
        <div class="collection"><h3>UNIT ALBUM — 16 CLASSES × 3 TIERS = 48 UNITS</h3>
          <div class="collgrid">${cells}</div></div>
        <button class="primary" id="backbtn">← Back to the battle</button>
      </div>
    </div>
  </div>`;
}

export function overlayHTML(state) {
  if (state.screen === 'help') {
    return `<div class="overlay"><div class="panel"><h1>🌊 TIDEBOUND</h1>
      <p><b>One rule:</b> at the end of every round the tide shoves <b>every</b> unit —
      yours and theirs — one tile with the current. Plan where the water will
      put you, not just where you stand.<br><br>
      Click a unit: <b style="color:#7dd3fc">blue</b> = move range, <b style="color:#fb7185">red</b> = attack range.
      Click a foe to preview exact damage and hit chance; click again to strike.
      Enemy badges show their intent. Forest cover −25% hit, high stones +1 range
      and +2 damage, flood water slows and bites. Clear 24 maps, draft between
      them, slay 9 bosses.<br><br>
      Keys: Tab next unit · E end turn · arrows + Enter · L ledger · Esc cancel.</p>
      <button class="primary" id="closehelp">To battle ⚔</button></div></div>`;
  }
  if (state.screen === 'won' || state.screen === 'lost') {
    const won = state.screen === 'won';
    return `<div class="overlay"><div class="panel">
      <h1>${won ? '⚑ THE CAUSEWAY HOLDS' : '🌊 THE TIDE TAKES ALL'}</h1>
      <p>${esc(state.endText)}<br><br>Run score <b>${fmt(state.score)}</b> · maps held ${state.cleared}/24 ·
      foes drowned ${fmt(state.stats.kills)} · damage dealt ${fmt(state.stats.damageDealt)}</p>
      <button class="primary" id="restart">New campaign ↻</button></div></div>`;
  }
  return '';
}
