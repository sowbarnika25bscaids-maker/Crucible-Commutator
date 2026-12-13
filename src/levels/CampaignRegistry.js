/**
 * Declarative metadata registry for all 10 Foundry Hall campaign levels.
 */
export const CAMPAIGN_LEVELS = Object.freeze([
  {
    id: 1,
    code: 'HALL 01',
    name: 'Crucible Bay Alpha',
    difficulty: 'Standard',
    summary: 'Single slow commutator ring, primary brush switching, and 45° mirror relay alignment.'
  },
  {
    id: 2,
    code: 'HALL 02',
    name: 'Copper Pour No. 2',
    difficulty: 'Standard+',
    summary: 'Dual-bounce 45° mirror routing with early cooling slag drips.'
  },
  {
    id: 3,
    code: 'HALL 03',
    name: 'The Molten Crossroads',
    difficulty: 'Elevated',
    summary: 'Route the single mirror across three beam corridors and clear four slag targets.'
  },
  {
    id: 4,
    code: 'HALL 04',
    name: 'The Furnace Junction',
    difficulty: 'Advanced',
    summary: 'Route the beam through three corridors and clear seven slag targets while maintaining valid DC.'
  },
  {
    id: 5,
    code: 'HALL 05',
    name: "The Crucible's Edge",
    difficulty: 'Hard',
    summary: 'Clear eight slag targets across four mirror corridors before the furnace edge closes.'
  },
  {
    id: 6,
    code: 'HALL 06',
    name: 'The Relentless Foundry',
    difficulty: 'Hard',
    summary: 'Counter-rotating ring with nine slag targets across four mirror corridors.'
  },
  {
    id: 7,
    code: 'HALL 07',
    name: 'The Final Refinery',
    difficulty: 'Advanced',
    summary: 'Narrow commutator arcs paired with a bottom-right NW mirror relay across nine refinery crusts.'
  },
  {
    id: 8,
    code: 'HALL 08',
    name: 'The Advanced Furnace Gauntlet',
    difficulty: 'Advanced',
    summary: 'High-speed counter-rotating commutator with narrow conductive windows and a NE-facing gauntlet.'
  },
  {
    id: 9,
    code: 'HALL 09',
    name: 'The Expert Furnace Trial',
    difficulty: 'Expert',
    summary: 'High-velocity rotor with narrow polarity windows and an upper-center SE beam relay.'
  },
  {
    id: 10,
    code: 'HALL 10',
    name: 'The Final Foundry',
    difficulty: 'Master',
    summary: 'Master-speed counter-rotating crucible with ten slag crusts across all four cardinal mirror axes.'
  }
]);

export function getLevelMeta(levelId) {
  return CAMPAIGN_LEVELS.find((lvl) => lvl.id === Number(levelId)) ?? CAMPAIGN_LEVELS[0];
}
