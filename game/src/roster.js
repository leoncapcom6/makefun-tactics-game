// roster.js — the 48 playable units of TIDEBOUND: 16 classes x 3 tiers,
// split across 4 factions. Each class owns a bold SVG silhouette (never a
// generic circle) so the board reads at thumbnail size. Tier II and III
// renames + stat growth turn one class row into three real units.

export const FACTIONS = [
  { id: 'causeway', name: 'Causeway Wardens', color: '#ffd166', blurb: 'Hold the stone road above the flood.' },
  { id: 'reed', name: 'Reed Court', color: '#7ee08a', blurb: 'Archers and healers of the marsh grass.' },
  { id: 'brine', name: 'Brine Covenant', color: '#5ec8e6', blurb: 'Tidecallers who bargain with the water.' },
  { id: 'ember', name: 'Ember Remnant', color: '#ff9a5c', blurb: 'Pyre knights from the burned lighthouse.' },
];

// shape: inner SVG markup drawn in a 48x48 box, filled with currentColor.
// move = tiles per turn, range = attack reach (Manhattan), dmg, hp, speed
// decides turn order, ability = the class trick shown on draft cards.
export const CLASSES = [
  { id: 'lancer', faction: 'causeway', move: 4, range: 2, dmg: 7, hp: 22, speed: 6,
    ability: 'Skewer: +3 dmg after moving 3+ tiles',
    tiers: ['Lancer', 'Tide Lancer', 'Storm Lancer'],
    shape: '<path d="M38 4 L42 16 L30 14 L16 30 L20 34 L34 18 L34 30 L38 30 L38 18 L44 20 Z"/><circle cx="15" cy="15" r="6"/><path d="M8 44 L14 24 L22 24 L26 44 Z"/>' },
  { id: 'bulwark', faction: 'causeway', move: 3, range: 1, dmg: 5, hp: 34, speed: 3,
    ability: 'Anchor: the tide cannot shove this unit',
    tiers: ['Bulwark', 'Iron Bulwark', 'Causeway Bulwark'],
    shape: '<path d="M24 3 L42 9 L42 26 C42 37 34 43 24 46 C14 43 6 37 6 26 L6 9 Z"/><path d="M24 12 L33 16 L33 26 C33 32 29 36 24 38 C19 36 15 32 15 26 L15 16 Z" fill="#12303f"/>' },
  { id: 'warden', faction: 'causeway', move: 4, range: 1, dmg: 8, hp: 26, speed: 5,
    ability: 'Hornwall: allies beside it take -2 dmg',
    tiers: ['Warden', 'Horn Warden', 'Gate Warden'],
    shape: '<path d="M6 6 C14 12 18 12 24 8 C30 12 34 12 42 6 L38 18 L10 18 Z"/><circle cx="24" cy="24" r="7"/><path d="M12 45 L16 31 L32 31 L36 45 Z"/>' },
  { id: 'sapper', faction: 'causeway', move: 4, range: 2, dmg: 6, hp: 20, speed: 5,
    ability: 'Breakwater: plants a rock that blocks the tide',
    tiers: ['Sapper', 'Stone Sapper', 'Breakwater Sapper'],
    shape: '<path d="M30 4 L44 14 L38 20 L28 12 L14 30 L8 24 Z"/><circle cx="16" cy="16" r="6"/><path d="M8 45 L13 27 L23 27 L28 45 Z"/><rect x="34" y="34" width="10" height="10"/>' },
  { id: 'archer', faction: 'reed', move: 4, range: 4, dmg: 6, hp: 18, speed: 7,
    ability: 'High reed: +1 range and +2 dmg from high ground',
    tiers: ['Archer', 'Reed Archer', 'Canopy Archer'],
    shape: '<path d="M34 3 C44 14 44 34 34 45 L30 41 C37 32 37 16 30 7 Z"/><path d="M31 24 L8 24 L14 18 L14 30 Z"/><circle cx="16" cy="14" r="6"/><path d="M9 45 L13 27 L22 27 L26 45 Z"/>' },
  { id: 'medic', faction: 'reed', move: 4, range: 3, dmg: 3, hp: 19, speed: 6,
    ability: 'Field dressing: heals an ally for 8 instead of attacking',
    tiers: ['Medic', 'Reed Medic', 'Marsh Surgeon'],
    shape: '<path d="M19 6 L29 6 L29 17 L40 17 L40 27 L29 27 L29 38 L19 38 L19 27 L8 27 L8 17 L19 17 Z"/><path d="M12 46 L36 46 L33 40 L15 40 Z"/>' },
  { id: 'skirmisher', faction: 'reed', move: 6, range: 1, dmg: 6, hp: 19, speed: 9,
    ability: 'Slipstream: ignores forest and flood movement costs',
    tiers: ['Skirmisher', 'Reed Skirmisher', 'Ghost Skirmisher'],
    shape: '<path d="M40 6 L28 22 L34 24 L22 34 L24 28 L12 36 L16 22 L10 24 L24 10 Z"/><circle cx="15" cy="13" r="6"/><path d="M6 45 L18 30 L26 34 L20 45 Z"/>' },
  { id: 'falconer', faction: 'reed', move: 4, range: 3, dmg: 5, hp: 18, speed: 8,
    ability: 'Marked prey: target takes +2 dmg from everyone',
    tiers: ['Falconer', 'Marsh Falconer', 'Sky Falconer'],
    shape: '<path d="M4 20 C14 6 30 4 44 12 L34 18 L40 24 L26 24 L30 32 L18 26 L12 34 L12 24 Z"/><circle cx="17" cy="36" r="6"/><path d="M9 47 L13 40 L23 40 L27 47 Z"/>' },
  { id: 'tidecaller', faction: 'brine', move: 4, range: 3, dmg: 7, hp: 19, speed: 6,
    ability: 'Crosscurrent: attack also shoves the target 1 tile',
    tiers: ['Tidecaller', 'Brine Tidecaller', 'Moon Tidecaller'],
    shape: '<path d="M24 2 C30 10 34 14 34 20 C34 27 29 31 24 31 C19 31 14 27 14 20 C14 14 18 10 24 2 Z"/><path d="M4 40 C10 34 16 46 22 40 C28 34 34 46 40 40 L44 44 C36 50 28 42 22 46 C16 50 8 44 4 46 Z"/>' },
  { id: 'netter', faction: 'brine', move: 4, range: 3, dmg: 4, hp: 21, speed: 6,
    ability: 'Snare net: hit foes cannot move next turn',
    tiers: ['Netter', 'Brine Netter', 'Deep Netter'],
    shape: '<path d="M24 4 L44 24 L24 44 L4 24 Z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M14 14 L34 34 M34 14 L14 34" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="24" r="5"/>' },
  { id: 'diver', faction: 'brine', move: 5, range: 1, dmg: 8, hp: 22, speed: 7,
    ability: 'Floodborn: +3 dmg while standing in flood water',
    tiers: ['Diver', 'Brine Diver', 'Abyss Diver'],
    shape: '<path d="M24 3 L30 14 L42 12 L34 22 L40 34 L28 30 L24 45 L20 30 L8 34 L14 22 L6 12 L18 14 Z"/><circle cx="24" cy="21" r="5" fill="#12303f"/>' },
  { id: 'oracle', faction: 'brine', move: 3, range: 4, dmg: 5, hp: 17, speed: 5,
    ability: 'Foresee: reveals every enemy intent at +2 dmg',
    tiers: ['Oracle', 'Brine Oracle', 'Moon Oracle'],
    shape: '<circle cx="24" cy="22" r="16"/><circle cx="24" cy="22" r="7" fill="#12303f"/><path d="M4 22 L14 12 L14 32 Z M44 22 L34 12 L34 32 Z"/><path d="M16 46 L32 46 L28 38 L20 38 Z"/>' },
  { id: 'pyre', faction: 'ember', move: 4, range: 3, dmg: 8, hp: 19, speed: 6,
    ability: 'Ember splash: foes beside the target take 3',
    tiers: ['Pyre Knight', 'Ember Pyre Knight', 'Lighthouse Pyre'],
    shape: '<path d="M24 2 C28 12 38 16 38 28 C38 38 32 44 24 44 C16 44 10 38 10 28 C10 20 16 16 18 8 C20 13 22 15 24 16 C23 11 23 6 24 2 Z"/><path d="M24 24 C27 29 30 31 30 36 C30 40 27 42 24 42 C21 42 18 40 18 36 C18 31 21 29 24 24 Z" fill="#12303f"/>' },
  { id: 'cinder', faction: 'ember', move: 5, range: 2, dmg: 7, hp: 20, speed: 8,
    ability: 'Ash step: +2 move the turn after a kill',
    tiers: ['Cinder Scout', 'Ember Cinder Scout', 'Ash Cinder Scout'],
    shape: '<path d="M8 44 L20 10 L28 18 L40 6 L34 26 L42 30 L28 34 L30 44 Z"/><circle cx="18" cy="18" r="6"/>' },
  { id: 'bellkeeper', faction: 'ember', move: 3, range: 2, dmg: 6, hp: 25, speed: 4,
    ability: 'Low bell: enemies in range lose 1 move',
    tiers: ['Bellkeeper', 'Ember Bellkeeper', 'Drowned Bellkeeper'],
    shape: '<path d="M24 4 L30 10 L34 30 L40 38 L8 38 L14 30 L18 10 Z"/><circle cx="24" cy="43" r="5"/><rect x="20" y="0" width="8" height="6"/>' },
  { id: 'harpooner', faction: 'ember', move: 4, range: 4, dmg: 7, hp: 20, speed: 6,
    ability: 'Dragline: pulls the target 1 tile toward you',
    tiers: ['Harpooner', 'Ember Harpooner', 'Leviathan Harpooner'],
    shape: '<path d="M42 4 L30 18 L36 18 L24 30 L26 36 L18 30 L8 42 L4 38 L16 26 L10 24 L22 14 L22 8 Z"/><circle cx="14" cy="14" r="6"/><path d="M7 46 L11 28 L20 28 L24 46 Z"/>' },
];

// The full 48-unit catalogue: tier scales hp/dmg, tier III gains +1 move.
export const UNITS = [];
for (const cls of CLASSES) {
  for (let tier = 0; tier < 3; tier++) {
    UNITS.push({
      key: `${cls.id}-${tier + 1}`,
      classId: cls.id,
      faction: cls.faction,
      tier: tier + 1,
      name: cls.tiers[tier],
      move: cls.move + (tier === 2 ? 1 : 0),
      range: cls.range,
      dmg: cls.dmg + tier * 2,
      hp: cls.hp + tier * 6,
      speed: cls.speed,
      ability: cls.ability,
      shape: cls.shape,
    });
  }
}

export function unitByKey(key) {
  return UNITS.find((u) => u.key === key);
}

export function classById(id) {
  return CLASSES.find((c) => c.id === id);
}

export function factionOf(id) {
  return FACTIONS.find((f) => f.id === id);
}
