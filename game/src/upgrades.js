// upgrades.js — 30 draftable upgrades. Every card carries a real trade-off
// (a plus and a minus) so the between-map draft is a decision, not a
// formality. Effects are plain stat keys the combat code reads.

export const UPGRADES = [
  { id: 'iron-boots', name: 'Iron Boots', plus: 'Tide shoves you 0 tiles', minus: '-1 move', effect: { anchor: 1, move: -1 } },
  { id: 'reed-sails', name: 'Reed Sails', plus: '+2 move in flood water', minus: '-2 max HP', effect: { floodMove: 2, hp: -2 } },
  { id: 'glass-arrow', name: 'Glass Arrows', plus: '+3 damage at range 3+', minus: '-15% hit chance', effect: { farDmg: 3, hit: -15 } },
  { id: 'oak-shield', name: 'Oak Shield', plus: '-3 damage taken', minus: '-1 move', effect: { armor: 3, move: -1 } },
  { id: 'moon-lens', name: 'Moon Lens', plus: '+20% hit chance', minus: '-1 damage', effect: { hit: 20, dmg: -1 } },
  { id: 'salt-ward', name: 'Salt Ward', plus: 'Flood water deals you no damage', minus: '-2 max HP', effect: { floodProof: 1, hp: -2 } },
  { id: 'long-spear', name: 'Long Spear', plus: '+1 attack range', minus: '-2 damage up close', effect: { range: 1, closeDmg: -2 } },
  { id: 'war-drum', name: 'War Drum', plus: '+2 speed (acts earlier)', minus: 'Enemies target you first', effect: { speed: 2, taunt: 1 } },
  { id: 'second-wind', name: 'Second Wind', plus: 'Heal 4 HP each round', minus: '-1 damage', effect: { regen: 4, dmg: -1 } },
  { id: 'thorn-mail', name: 'Thorn Mail', plus: 'Attackers take 3 back', minus: '-1 move', effect: { thorns: 3, move: -1 } },
  { id: 'high-boots', name: 'Stilt Boots', plus: 'High ground bonus everywhere', minus: 'Forest gives you no cover', effect: { alwaysHigh: 1, noCover: 1 } },
  { id: 'ember-core', name: 'Ember Core', plus: '+4 damage', minus: 'Take 1 damage each round', effect: { dmg: 4, burn: 1 } },
  { id: 'tide-compass', name: 'Tide Compass', plus: 'You choose your shove direction', minus: '-2 max HP', effect: { steer: 1, hp: -2 } },
  { id: 'heavy-net', name: 'Heavy Net', plus: 'Hits also snare (no move)', minus: '-2 damage', effect: { snare: 1, dmg: -2 } },
  { id: 'field-kit', name: 'Field Kit', plus: 'Heal an ally 6 after moving', minus: '-1 attack range', effect: { fieldHeal: 6, range: -1 } },
  { id: 'stone-skin', name: 'Stone Skin', plus: '+10 max HP', minus: '-2 speed', effect: { hp: 10, speed: -2 } },
  { id: 'swift-fins', name: 'Swift Fins', plus: '+2 move', minus: '-3 max HP', effect: { move: 2, hp: -3 } },
  { id: 'piercing-tip', name: 'Piercing Tip', plus: 'Ignores forest cover', minus: '-10% hit vs fast foes', effect: { pierce: 1, hit: -10 } },
  { id: 'banner', name: 'Causeway Banner', plus: 'Allies beside you +2 damage', minus: 'You deal -2 damage', effect: { aura: 2, dmg: -2 } },
  { id: 'lucky-shell', name: 'Lucky Shell', plus: 'First miss each map becomes a hit', minus: '-1 speed', effect: { lucky: 1, speed: -1 } },
  { id: 'deep-lungs', name: 'Deep Lungs', plus: '+3 damage in flood water', minus: '-2 damage on dry land', effect: { floodDmg: 3, dryDmg: -2 } },
  { id: 'anchor-chain', name: 'Anchor Chain', plus: 'Allies beside you cannot be shoved', minus: '-1 move', effect: { anchorAura: 1, move: -1 } },
  { id: 'storm-vial', name: 'Storm Vial', plus: 'Splash 3 to foes beside target', minus: '-15% hit chance', effect: { splash: 3, hit: -15 } },
  { id: 'quiet-step', name: 'Quiet Step', plus: 'Forest costs no extra move', minus: '-1 damage', effect: { forestWalk: 1, dmg: -1 } },
  { id: 'blood-tide', name: 'Blood Tide Charm', plus: '+1 damage per missing 5 HP', minus: 'Cannot be healed', effect: { bloodTide: 1, noHeal: 1 } },
  { id: 'mirror-plate', name: 'Mirror Plate', plus: 'Ranged hits reflect 4', minus: 'Melee hits deal +2 to you', effect: { reflect: 4, meleeWeak: 2 } },
  { id: 'gale-cloak', name: 'Gale Cloak', plus: '+25% dodge vs ranged', minus: '-3 max HP', effect: { dodge: 25, hp: -3 } },
  { id: 'root-boots', name: 'Root Boots', plus: 'Heal 3 in forest each round', minus: 'Flood deals +2 to you', effect: { forestHeal: 3, floodWeak: 2 } },
  { id: 'captain-whistle', name: "Captain's Whistle", plus: 'Swap places with an ally once', minus: '-1 speed', effect: { swap: 1, speed: -1 } },
  { id: 'last-lantern', name: 'Last Lantern', plus: 'Survive a killing blow at 1 HP', minus: '-4 max HP', effect: { lastStand: 1, hp: -4 } },
];

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id);
}

// One-line trade-off summary for logs and tooltips: "+plus / −minus".
export function tradeOff(upgrade) {
  return `+ ${upgrade.plus} / − ${upgrade.minus}`;
}
