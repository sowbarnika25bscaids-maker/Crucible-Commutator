import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 8 configuration (Hall 08 — The Advanced Furnace Gauntlet).
 * High-speed counter-rotating commutator paired with a bottom-right NE emitter
 * routing through four downrange mirror corridors (45°/225°, 90°, 135°, 180°).
 */
export const LEVEL_08_CONFIG = Object.freeze({
  id: 8,
  code: 'HALL 08',
  name: 'The Advanced Furnace Gauntlet',
  difficulty: 'Advanced',
  summary: 'High-speed counter-rotating commutator with narrow conductive windows and a NE-facing gauntlet.',
  timeLimitSec: 170,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.15,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 1.24,
    direction: RotationDirection.COUNTERCLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h8-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 34 }),
      Object.freeze({ id: 'h8-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 34, endDeg: 92 }),
      Object.freeze({ id: 'h8-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 92, endDeg: 132 }),
      Object.freeze({ id: 'h8-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 132, endDeg: 180 }),
      Object.freeze({ id: 'h8-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 214 }),
      Object.freeze({ id: 'h8-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 214, endDeg: 272 }),
      Object.freeze({ id: 'h8-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 272, endDeg: 312 }),
      Object.freeze({ id: 'h8-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 312, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h8-brush-1',
      label: 'B1',
      stationDeg: 202,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h8-brush-2',
      label: 'B2',
      stationDeg: 282,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h8-switch-1',
      label: 'SW-1',
      x: 1140,
      y: 495,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h8-mirror-1',
      label: 'M1',
      x: 980,
      y: 350,
      radius: 52,
      initialStep: 0,
      active: true,
      linkedSwitchId: 'h8-switch-1'
    })
  ]),
  circuit: Object.freeze({
    maxPowerOutput: 120,
    initialStability: 55,
    stabilityGainRate: 11,
    stabilityDecayRate: 9,
    shortCircuitDecayRate: 20
  }),
  beam: Object.freeze({
    emitter: Object.freeze({
      x: 830,
      y: 500,
      direction: Object.freeze({ x: 1, y: -1 }),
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
      id: 'h8-slag-1',
      label: 'SLAG-1',
      x: 1060,
      y: 270,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 3.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-2',
      label: 'SLAG-2',
      x: 1135,
      y: 195,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-3',
      label: 'SLAG-3',
      x: 1205,
      y: 125,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.6,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-4',
      label: 'SLAG-4',
      x: 1065,
      y: 435,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-5',
      label: 'SLAG-5',
      x: 1205,
      y: 575,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.6,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-6',
      label: 'SLAG-6',
      x: 750,
      y: 580,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-7',
      label: 'SLAG-7',
      x: 895,
      y: 265,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-8',
      label: 'SLAG-8',
      x: 820,
      y: 190,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 4.5,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h8-slag-9',
      label: 'SLAG-9',
      x: 745,
      y: 115,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.4,
      moltenDuration: 1.8,
      coolingDuration: 2.2,
      requiredHeat: 5.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({ id: 'h8-establish-valid-dc', label: 'ESTABLISH VALID DC', type: ObjectiveTypes.VALID_DC }),
    Object.freeze({ id: 'h8-clear-slag-1', label: 'CLEAR SLAG-1', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-1' }),
    Object.freeze({ id: 'h8-clear-slag-2', label: 'CLEAR SLAG-2', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-2' }),
    Object.freeze({ id: 'h8-clear-slag-3', label: 'CLEAR SLAG-3', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-3' }),
    Object.freeze({ id: 'h8-clear-slag-4', label: 'CLEAR SLAG-4', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-4' }),
    Object.freeze({ id: 'h8-clear-slag-5', label: 'CLEAR SLAG-5', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-5' }),
    Object.freeze({ id: 'h8-clear-slag-6', label: 'CLEAR SLAG-6', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-6' }),
    Object.freeze({ id: 'h8-clear-slag-7', label: 'CLEAR SLAG-7', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-7' }),
    Object.freeze({ id: 'h8-clear-slag-8', label: 'CLEAR SLAG-8', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-8' }),
    Object.freeze({ id: 'h8-clear-slag-9', label: 'CLEAR SLAG-9', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h8-slag-9' })
  ])
});
