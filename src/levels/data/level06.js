import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 6 configuration (Hall 06 — The Relentless Foundry).
 * Counter-rotating commutator ring with nine slag targets spanning all four
 * verified mirror corridors (225°/45°, 270°, 315°, 0°), starting at 90° backing.
 */
export const LEVEL_06_CONFIG = Object.freeze({
  id: 6,
  code: 'HALL 06',
  name: 'The Relentless Foundry',
  difficulty: 'Hard',
  summary: 'Counter-rotating ring with nine slag targets across four mirror corridors.',
  timeLimitSec: 195,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.16,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 1.08,
    direction: RotationDirection.COUNTERCLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h6-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 50 }),
      Object.freeze({ id: 'h6-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 50, endDeg: 76 }),
      Object.freeze({ id: 'h6-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 76, endDeg: 134 }),
      Object.freeze({ id: 'h6-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 134, endDeg: 180 }),
      Object.freeze({ id: 'h6-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 230 }),
      Object.freeze({ id: 'h6-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 230, endDeg: 256 }),
      Object.freeze({ id: 'h6-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 256, endDeg: 314 }),
      Object.freeze({ id: 'h6-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 314, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h6-brush-1',
      label: 'B1',
      stationDeg: 220,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h6-brush-2',
      label: 'B2',
      stationDeg: 290,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h6-switch-1',
      label: 'SW-1',
      x: 1035,
      y: 500,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h6-mirror-1',
      label: 'M1',
      x: 1035,
      y: 315,
      radius: 52,
      initialStep: 2,
      active: true,
      linkedSwitchId: 'h6-switch-1'
    })
  ]),
  circuit: Object.freeze({
    maxPowerOutput: 120,
    initialStability: 60,
    stabilityGainRate: 12,
    stabilityDecayRate: 8,
    shortCircuitDecayRate: 18
  }),
  beam: Object.freeze({
    emitter: Object.freeze({
      x: 1135,
      y: 215,
      direction: Object.freeze({ x: -1, y: 1 }),
      active: true
    }),
    maxReflections: 8,
    maxDistance: 1800,
    bounds: Object.freeze({
      minX: 38,
      minY: 54,
      maxX: 1242,
      maxY: 720
    })
  }),
  slag: Object.freeze([
    Object.freeze({
      id: 'h6-slag-1',
      label: 'SLAG-1',
      x: 935,
      y: 415,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-2',
      label: 'SLAG-2',
      x: 850,
      y: 500,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-3',
      label: 'SLAG-3',
      x: 765,
      y: 585,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.4,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-4',
      label: 'SLAG-4',
      x: 950,
      y: 230,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-5',
      label: 'SLAG-5',
      x: 875,
      y: 155,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.5,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-6',
      label: 'SLAG-6',
      x: 805,
      y: 85,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.8,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-7',
      label: 'SLAG-7',
      x: 1200,
      y: 150,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-8',
      label: 'SLAG-8',
      x: 1115,
      y: 395,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.4,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h6-slag-9',
      label: 'SLAG-9',
      x: 1195,
      y: 475,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.8,
      moltenDuration: 2.2,
      coolingDuration: 2.6,
      requiredHeat: 3.8,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({ id: 'h6-establish-valid-dc', label: 'ESTABLISH VALID DC', type: ObjectiveTypes.VALID_DC }),
    Object.freeze({ id: 'h6-clear-slag-1', label: 'CLEAR SLAG-1', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-1' }),
    Object.freeze({ id: 'h6-clear-slag-2', label: 'CLEAR SLAG-2', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-2' }),
    Object.freeze({ id: 'h6-clear-slag-3', label: 'CLEAR SLAG-3', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-3' }),
    Object.freeze({ id: 'h6-clear-slag-4', label: 'CLEAR SLAG-4', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-4' }),
    Object.freeze({ id: 'h6-clear-slag-5', label: 'CLEAR SLAG-5', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-5' }),
    Object.freeze({ id: 'h6-clear-slag-6', label: 'CLEAR SLAG-6', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-6' }),
    Object.freeze({ id: 'h6-clear-slag-7', label: 'CLEAR SLAG-7', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-7' }),
    Object.freeze({ id: 'h6-clear-slag-8', label: 'CLEAR SLAG-8', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-8' }),
    Object.freeze({ id: 'h6-clear-slag-9', label: 'CLEAR SLAG-9', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h6-slag-9' })
  ])
});
