// foes.js — 16 enemy kinds that telegraph an intent every round (strike a
// named target for shown damage, or move to a shown tile), plus 9 bosses
// that anchor every third map. Silhouettes are spiky and red-side so the
// two armies never blur together at thumbnail size.

export const FOES = [
  { id: 'husk', name: 'Salt Husk', move: 3, range: 1, dmg: 5, hp: 16, speed: 4, intent: 'strike',
    shape: '<path d="M24 3 L31 14 L43 11 L35 21 L42 33 L30 30 L27 45 L21 32 L9 38 L14 25 L5 16 L17 16 Z"/>' },
  { id: 'crab', name: 'Causeway Crab', move: 3, range: 1, dmg: 6, hp: 24, speed: 3, intent: 'strike',
    shape: '<ellipse cx="24" cy="30" rx="15" ry="11"/><circle cx="7" cy="15" r="8"/><circle cx="41" cy="15" r="8"/><path d="M10 42 L4 47 M38 42 L44 47 M24 42 L24 48" stroke="currentColor" stroke-width="5"/>' },
  { id: 'eel', name: 'Glass Eel', move: 5, range: 2, dmg: 6, hp: 15, speed: 8, intent: 'strike',
    shape: '<path d="M6 40 C16 40 14 24 24 24 C34 24 32 8 44 6 L40 16 C32 18 34 32 24 32 C15 32 16 46 6 46 Z"/><circle cx="40" cy="10" r="3" fill="#2a0d0d"/>' },
  { id: 'spitter', name: 'Brine Spitter', move: 3, range: 4, dmg: 5, hp: 15, speed: 5, intent: 'strike',
    shape: '<path d="M24 4 C33 14 38 20 38 29 C38 39 32 45 24 45 C16 45 10 39 10 29 C10 20 15 14 24 4 Z"/><circle cx="24" cy="30" r="6" fill="#2a0d0d"/><path d="M6 12 L14 20 M42 12 L34 20" stroke="currentColor" stroke-width="5"/>' },
  { id: 'raider', name: 'Reed Raider', move: 5, range: 1, dmg: 7, hp: 19, speed: 7, intent: 'strike',
    shape: '<path d="M38 3 L26 20 L34 20 L18 34 L20 41 L10 32 L4 42 L6 26 L14 28 L24 12 L18 10 Z"/><circle cx="15" cy="14" r="6"/>' },
  { id: 'snarer', name: 'Net Snarer', move: 4, range: 3, dmg: 3, hp: 18, speed: 6, intent: 'snare',
    shape: '<path d="M24 3 L45 24 L24 45 L3 24 Z" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="24" cy="24" r="6"/>' },
  { id: 'brute', name: 'Mud Brute', move: 3, range: 1, dmg: 9, hp: 32, speed: 2, intent: 'strike',
    shape: '<path d="M10 46 L8 20 L16 8 L32 8 L40 20 L38 46 L29 46 L27 33 L21 33 L19 46 Z"/><circle cx="24" cy="17" r="5" fill="#2a0d0d"/>' },
  { id: 'wraith', name: 'Flood Wraith', move: 5, range: 2, dmg: 7, hp: 17, speed: 9, intent: 'strike',
    shape: '<path d="M24 2 C35 2 41 11 41 22 L41 44 L33 36 L27 45 L21 36 L14 45 L8 36 L8 22 C8 11 13 2 24 2 Z"/><circle cx="18" cy="20" r="3.5" fill="#2a0d0d"/><circle cx="30" cy="20" r="3.5" fill="#2a0d0d"/>' },
  { id: 'archer-foe', name: 'Drowned Archer', move: 4, range: 4, dmg: 6, hp: 16, speed: 6, intent: 'strike',
    shape: '<path d="M14 3 C4 14 4 34 14 45 L18 41 C11 32 11 16 18 7 Z"/><path d="M17 24 L42 24 L36 18 L36 30 Z"/><circle cx="32" cy="14" r="6"/><path d="M25 45 L29 27 L38 27 L42 45 Z"/>' },
  { id: 'shaman', name: 'Tide Shaman', move: 3, range: 3, dmg: 6, hp: 18, speed: 5, intent: 'surge',
    shape: '<path d="M24 2 L31 15 L44 13 L35 23 L42 36 L29 32 L24 46 L19 32 L6 36 L13 23 L4 13 L17 15 Z"/><circle cx="24" cy="23" r="5" fill="#2a0d0d"/>' },
  { id: 'lurker', name: 'Reed Lurker', move: 6, range: 1, dmg: 8, hp: 17, speed: 9, intent: 'strike',
    shape: '<path d="M4 44 L14 14 L20 30 L26 6 L31 30 L38 12 L44 44 L36 44 L30 30 L24 44 L18 30 L12 44 Z"/>' },
  { id: 'sentinel', name: 'Stone Sentinel', move: 2, range: 2, dmg: 8, hp: 36, speed: 2, intent: 'strike',
    shape: '<rect x="12" y="8" width="24" height="24"/><rect x="6" y="32" width="36" height="12"/><circle cx="19" cy="19" r="3.5" fill="#2a0d0d"/><circle cx="29" cy="19" r="3.5" fill="#2a0d0d"/><path d="M24 0 L29 8 L19 8 Z"/>' },
  { id: 'swarm', name: 'Midge Swarm', move: 5, range: 1, dmg: 4, hp: 12, speed: 10, intent: 'strike',
    shape: '<circle cx="13" cy="14" r="7"/><circle cx="32" cy="10" r="6"/><circle cx="38" cy="27" r="7"/><circle cx="20" cy="29" r="8"/><circle cx="10" cy="36" r="5"/><circle cx="31" cy="40" r="6"/>' },
  { id: 'hooker', name: 'Hook Horror', move: 4, range: 3, dmg: 6, hp: 20, speed: 6, intent: 'drag',
    shape: '<path d="M34 3 C44 10 44 24 35 29 C28 33 20 29 20 22 L27 22 C27 26 31 27 34 24 C38 20 37 12 30 8 Z"/><path d="M20 28 L12 45 L6 42 L14 25 Z"/><circle cx="15" cy="15" r="6"/>' },
  { id: 'cultist', name: 'Moon Cultist', move: 4, range: 3, dmg: 7, hp: 18, speed: 6, intent: 'strike',
    shape: '<path d="M33 3 C22 8 16 17 16 25 C16 34 22 42 33 46 C25 47 15 43 10 34 C4 23 10 9 22 4 C26 2 30 2 33 3 Z"/><circle cx="34" cy="30" r="6"/>' },
  { id: 'leviathan-spawn', name: 'Leviathan Spawn', move: 4, range: 2, dmg: 9, hp: 28, speed: 4, intent: 'strike',
    shape: '<path d="M3 32 C12 18 26 12 38 16 L46 6 L44 20 C46 30 40 40 30 42 L34 47 L20 44 C10 43 4 39 3 32 Z"/><circle cx="36" cy="24" r="3.5" fill="#2a0d0d"/>' },
];

// Bosses end maps 3, 6, 9 ... 24. Each carries a named rule the intent
// banner announces, so the player plans around something specific.
export const BOSSES = [
  { id: 'boss-bell', name: 'The Drowned Bell', move: 2, range: 3, dmg: 10, hp: 64, speed: 3,
    rule: 'Toll: every unit beside it is shoved twice by the tide',
    shape: '<path d="M24 2 L33 10 L38 34 L46 43 L2 43 L10 34 L15 10 Z"/><circle cx="24" cy="47" r="4"/><circle cx="24" cy="24" r="6" fill="#2a0d0d"/>' },
  { id: 'boss-crab', name: 'Causeway Mother', move: 3, range: 2, dmg: 11, hp: 78, speed: 3,
    rule: 'Brood: spawns a Causeway Crab every second round',
    shape: '<ellipse cx="24" cy="31" rx="17" ry="12"/><circle cx="5" cy="13" r="9"/><circle cx="43" cy="13" r="9"/><path d="M14 6 L18 16 M34 6 L30 16" stroke="currentColor" stroke-width="5"/><circle cx="19" cy="28" r="3" fill="#2a0d0d"/><circle cx="29" cy="28" r="3" fill="#2a0d0d"/>' },
  { id: 'boss-moon', name: 'Moonshade Oracle', move: 4, range: 5, dmg: 10, hp: 58, speed: 7,
    rule: 'Eclipse: forest cover does not protect against her',
    shape: '<circle cx="24" cy="21" r="17"/><path d="M31 6 C22 10 18 16 18 22 C18 29 23 35 31 38 C22 39 13 33 11 24 C9 14 17 5 27 4 Z" fill="#2a0d0d"/><path d="M14 47 L34 47 L29 38 L19 38 Z"/>' },
  { id: 'boss-leviathan', name: 'The Causeway Leviathan', move: 3, range: 3, dmg: 13, hp: 96, speed: 4,
    rule: 'Wake: its shove pushes a whole row one extra tile',
    shape: '<path d="M2 34 C10 16 28 8 40 14 L48 2 L46 19 C48 31 41 42 30 44 L35 49 L18 45 C8 44 3 41 2 34 Z"/><circle cx="37" cy="23" r="4" fill="#2a0d0d"/><path d="M12 20 L18 30 M22 15 L27 27" stroke="#2a0d0d" stroke-width="4"/>' },
  { id: 'boss-lighthouse', name: 'Ashen Lighthouse', move: 0, range: 5, dmg: 11, hp: 88, speed: 2,
    rule: 'Beam: strikes the farthest unit every round, no cover',
    shape: '<path d="M17 48 L21 16 L27 16 L31 48 Z"/><path d="M14 16 L34 16 L30 6 L18 6 Z"/><circle cx="24" cy="11" r="4" fill="#2a0d0d"/><path d="M6 48 L42 48 L38 41 L10 41 Z"/>' },
  { id: 'boss-net', name: 'Grandmother Net', move: 3, range: 4, dmg: 8, hp: 70, speed: 5,
    rule: 'Grand snare: two units cannot move each round',
    shape: '<path d="M24 1 L47 24 L24 47 L1 24 Z" fill="none" stroke="currentColor" stroke-width="6"/><path d="M12 12 L36 36 M36 12 L12 36" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="24" r="7"/>' },
  { id: 'boss-storm', name: 'Storm Lancer Revenant', move: 6, range: 2, dmg: 12, hp: 66, speed: 9,
    rule: 'Charge: +6 dmg if it moved 4+ tiles this round',
    shape: '<path d="M42 2 L45 17 L31 14 L15 32 L19 37 L34 19 L34 33 L39 33 L39 19 L46 22 Z"/><circle cx="14" cy="14" r="7"/><path d="M6 47 L12 25 L21 25 L25 47 Z"/>' },
  { id: 'boss-tide', name: 'The Tide Itself', move: 2, range: 4, dmg: 12, hp: 110, speed: 4,
    rule: 'High water: the flood front advances two columns',
    shape: '<path d="M2 38 C9 26 16 44 24 32 C32 20 39 38 46 26 L46 46 L2 46 Z"/><path d="M24 2 C30 11 35 15 35 22 C35 29 30 33 24 33 C18 33 13 29 13 22 C13 15 18 11 24 2 Z"/>' },
  { id: 'boss-gate', name: 'Warden of the Last Gate', move: 3, range: 2, dmg: 14, hp: 128, speed: 5,
    rule: 'Last gate: immune to shoves, anchors its whole row',
    shape: '<path d="M4 48 L4 14 L14 4 L34 4 L44 14 L44 48 L35 48 L35 24 C35 17 30 13 24 13 C18 13 13 17 13 24 L13 48 Z"/><circle cx="24" cy="8" r="3" fill="#2a0d0d"/>' },
];

export function foeById(id) {
  return FOES.find((f) => f.id === id) || BOSSES.find((b) => b.id === id);
}

export function bossByIndex(index) {
  return BOSSES[index];
}
