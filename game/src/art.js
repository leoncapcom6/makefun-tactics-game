// art.js — TIDEBOUND figure and terrain art (v2).
//
// Every unit keeps its hand-drawn class silhouette from roster.js /
// foes.js, but the fill is now a two-tone faction gradient with a dark
// ink outline, a soft ground shadow and (for bosses) a spiked aura, so
// the four factions and the red foe army read as distinct armies at
// thumbnail size instead of one pale glyph set. Terrain tiles get
// drawn SVG detail (reed tufts, causeway slabs, pool ripples, high
// stones) in place of emoji, seeded by tile coordinates so the board
// is identical on every run. Pure string building; no state, no RNG
// stream shared with the game rules.

// Faction palettes: [highlight, base, shade] for the figure gradient.
const FACTION_PAINT = {
  causeway: ['#ffe9a8', '#f5b942', '#b45309'],
  reed: ['#bbf7d0', '#4ade80', '#166534'],
  brine: ['#a5f3fc', '#38bdf8', '#075985'],
  ember: ['#fed7aa', '#fb923c', '#9a3412'],
};
const FOE_PAINT = ['#fecdd3', '#fb7185', '#881337'];
const BOSS_PAINT = ['#ffe4e6', '#f43f5e', '#4c0519'];
const INK = '#0b2233';
const FOE_INK = '#2a0d14';

let gradSeq = 0;

// One figure: gradient-filled silhouette, ink outline, ground shadow.
// `unit` needs shape; faction/side/boss pick the paint. Draft offers
// and ledger album cells pass class-like objects with the same fields.
export function figSVG(unit) {
  const paint = unit.side === 'foe'
    ? (unit.boss ? BOSS_PAINT : FOE_PAINT)
    : (FACTION_PAINT[unit.faction] || FACTION_PAINT.causeway);
  const ink = unit.side === 'foe' ? FOE_INK : INK;
  const gid = `fg${gradSeq++}`;
  const aura = unit.boss
    ? '<path d="M24 1 L29 9 L38 4 L38 14 L47 14 L42 22 L48 29 L39 32 L43 41 L33 40 L33 49 L24 43 L15 49 L15 40 L5 41 L9 32 L0 29 L6 22 L1 14 L10 14 L10 4 L19 9 Z" fill="rgba(244,63,94,.28)"/>'
    : '';
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${paint[0]}"/>
      <stop offset=".55" stop-color="${paint[1]}"/>
      <stop offset="1" stop-color="${paint[2]}"/>
    </linearGradient></defs>
    ${aura}
    <ellipse cx="24" cy="45" rx="15" ry="3.4" fill="rgba(3,18,28,.45)"/>
    <g fill="url(#${gid})" stroke="${ink}" stroke-width="1.7"
       stroke-linejoin="round" paint-order="stroke">${unit.shape}</g>
  </svg>`;
}

// Deterministic per-tile hash so terrain detail never flickers or
// consumes the game's seeded RNG.
function tileHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

// Drawn terrain detail per tile kind, in a 76x76 box matching the CSS
// grid. Detail sits low and quiet: it must never compete with the
// move/attack overlays or the unit figures standing on the tile.
export function terrainSVG(kind, x, y) {
  const r1 = tileHash(x, y, 1);
  const r2 = tileHash(x, y, 2);
  const r3 = tileHash(x, y, 3);
  let inner = '';
  if (kind === 'F') {
    // Reed forest: three blade tufts of staggered height.
    const tuft = (cx, h, tone) =>
      `<path d="M${cx} 72 C${cx - 4} ${72 - h * .6} ${cx - 6} ${72 - h} ${cx - 8} ${72 - h - 6}
        M${cx} 72 C${cx} ${72 - h * .7} ${cx + 1} ${72 - h} ${cx + 2} ${72 - h - 9}
        M${cx} 72 C${cx + 4} ${72 - h * .6} ${cx + 7} ${72 - h} ${cx + 9} ${72 - h - 5}"
        fill="none" stroke="${tone}" stroke-width="3.4" stroke-linecap="round"/>`;
    inner = tuft(18 + r1 * 8, 30 + r2 * 12, '#14532d')
      + tuft(40 + r2 * 8, 38 + r3 * 12, '#1c6b3c')
      + tuft(58 + r3 * 6, 26 + r1 * 10, '#2c8a4e');
  } else if (kind === 'W') {
    // Brine pool: pale ripple arcs.
    const arc = (cy, w, o) =>
      `<path d="M${38 - w} ${cy} Q38 ${cy - 7} ${38 + w} ${cy}" fill="none"
        stroke="rgba(186,230,253,${o})" stroke-width="3" stroke-linecap="round"/>`;
    inner = arc(26 + r1 * 8, 16 + r2 * 8, .75) + arc(44 + r2 * 8, 22 + r3 * 8, .5)
      + arc(60 + r3 * 6, 13 + r1 * 7, .35);
  } else if (kind === 'H') {
    // High stones: a shaded rock shelf the unit stands above.
    inner = `<path d="M8 70 L20 40 L38 30 L56 38 L68 70 Z" fill="#8a744e"/>
      <path d="M20 40 L38 30 L56 38 L48 70 L28 70 Z" fill="#a68d5f"/>
      <path d="M38 30 L56 38 L68 70 L48 70 Z" fill="#6f5a3a"/>
      <path d="M20 40 L38 30 L56 38" fill="none" stroke="#e7d3a1" stroke-width="3"/>`;
  } else if (kind === 'R') {
    // Blocking rock: two boulders with a lit top edge.
    inner = `<path d="M6 72 L14 44 L34 36 L44 72 Z" fill="#5b6675"/>
      <path d="M34 72 L44 48 L60 42 L70 72 Z" fill="#48525f"/>
      <path d="M14 44 L34 36 L44 48 L60 42" fill="none" stroke="#c3cedb" stroke-width="3"/>`;
  } else if (kind === 'C') {
    // Causeway: worn stone slabs with grout lines.
    inner = `<path d="M4 26 L72 22 M4 52 L72 48 M26 4 L24 74 M52 4 L54 74"
        stroke="rgba(60,48,28,.55)" stroke-width="3"/>
      <ellipse cx="${18 + r1 * 40}" cy="${14 + r2 * 46}" rx="7" ry="4"
        fill="rgba(255,243,214,.18)"/>`;
  } else {
    // Marsh plain: sparse grass flecks, kept very quiet.
    const fleck = (cx, cy, tone) =>
      `<path d="M${cx} ${cy} l-3 -8 M${cx} ${cy} l1 -9 M${cx} ${cy} l5 -7"
        stroke="${tone}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
    inner = fleck(14 + r1 * 20, 66, 'rgba(20,83,45,.8)')
      + fleck(44 + r2 * 20, 70, 'rgba(28,107,60,.8)')
      + (r3 > .45 ? fleck(30 + r3 * 26, 58, 'rgba(44,138,78,.7)') : '');
  }
  return `<svg viewBox="0 0 76 76" aria-hidden="true">${inner}</svg>`;
}
