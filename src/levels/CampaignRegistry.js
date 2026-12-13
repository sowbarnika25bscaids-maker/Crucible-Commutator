/**
 * Declarative metadata registry for all 10 Foundry Hall campaign levels.
 * Gameplay simulation geometry and wave rules will extend these IDs in later phases.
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
    name: 'Twin-Spoke Foundry',
    difficulty: 'Elevated+',
    summary: 'Wide insulated dead gaps requiring timed brush disengagement.'
  },
  {
    id: 5,
    code: 'HALL 05',
    name: 'Reversing Hearth',
    difficulty: 'Hard',
    summary: 'Periodic rotor torque reversals with multi-mirror switch linkage.'
  },
  {
    id: 6,
    code: 'HALL 06',
    name: 'Bessemer Bridge',
    difficulty: 'Hard+',
    summary: 'Parallel dual-rotor DC bus and thermal-beam crust clearance.'
  },
  {
    id: 7,
    code: 'HALL 07',
    name: 'Thermal Cascade',
    difficulty: 'Severe',
    summary: 'Counter-rotating shafts under rapid cooling slag waves.'
  },
  {
    id: 8,
    code: 'HALL 08',
    name: 'Arc Furnace Nine',
    difficulty: 'Severe+',
    summary: 'Four-switch mirror cascade with staggered commutator dead zones.'
  },
  {
    id: 9,
    code: 'HALL 09',
    name: 'High-Amperage Pit',
    difficulty: 'Extreme',
    summary: 'High-RPM coupled rotors and narrow bus stability margins.'
  },
  {
    id: 10,
    code: 'HALL 10',
    name: 'Core Crucible Omega',
    difficulty: 'Master',
    summary: 'Full smelting hall stress test: dual variable rotors, 6 mirrors, intense slag.'
  }
]);

export function getLevelMeta(levelId) {
  return CAMPAIGN_LEVELS.find((lvl) => lvl.id === Number(levelId)) ?? CAMPAIGN_LEVELS[0];
}
