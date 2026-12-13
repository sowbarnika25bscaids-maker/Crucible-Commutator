import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 9 configuration (Hall 09 — The Expert Furnace Trial).
 * High-velocity clockwise rotor with narrow polarity arcs paired with an upper-center
 * SE emitter routing across four downrange corridors (135°/315°, 180°, 225°, 270°).
 */
export const LEVEL_09_CONFIG = Object.freeze({
  id: 9,
  code: 'HALL 09',
  name: 'The Expert Furnace Trial',
  difficulty: 'Expert',
  summary: 'High-velocity rotor with narrow polarity windows and an upper-center SE beam relay.',
  timeLimitSec: 160,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.14,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 1.32,
    direction: RotationDirection.CLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h9-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 30 }),
      Object.freeze({ id: 'h9-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 30, endDeg: 90 }),
      Object.freeze({ id: 'h9-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 90, endDeg: 126 }),
      Object.freeze({ id: 'h9-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 126, endDeg: 180 }),
      Object.freeze({ id: 'h9-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 210 }),
      Object.freeze({ id: 'h9-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 210, endDeg: 270 }),
      Object.freeze({ id: 'h9-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 270, endDeg: 306 }),
      Object.freeze({ id: 'h9-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 306, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h9-brush-1',
      label: 'B1',
      stationDeg: 198,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h9-brush-2',
      label: 'B2',
      stationDeg: 280,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h9-switch-1',
      label: 'SW-1',
      x: 1185,
      y: 380,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h9-mirror-1',
      label: 'M1',
      x: 990,
      y: 380,
      radius: 52,
      initialStep: 2,
      active: true,
      linkedSwitchId: 'h9-switch-1'
    })
  ]),
  circuit: Object.freeze({
    maxPowerOutput: 120,
    initialStability: 55,
    stabilityGainRate: 12,
    stabilityDecayRate: 6,
    shortCircuitDecayRate: 18
  }),
  beam: Object.freeze({
    emitter: Object.freeze({
      x: 775,
      y: 165,
      direction: Object.freeze({ x: 1, y: 1 }),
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
      id: 'h9-slag-1',
      label: 'SLAG-1',
      x: 1065,
      y: 455,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-2',
      label: 'SLAG-2',
      x: 1135,
      y: 525,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.4,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-3',
      label: 'SLAG-3',
      x: 1200,
      y: 590,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-4',
      label: 'SLAG-4',
      x: 895,
      y: 475,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-5',
      label: 'SLAG-5',
      x: 780,
      y: 590,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-6',
      label: 'SLAG-6',
      x: 710,
      y: 100,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 5.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-7',
      label: 'SLAG-7',
      x: 1065,
      y: 305,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-8',
      label: 'SLAG-8',
      x: 1135,
      y: 235,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 4.6,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h9-slag-9',
      label: 'SLAG-9',
      x: 1200,
      y: 170,
      radius: 21,
      width: 42,
      height: 42,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.2,
      moltenDuration: 1.6,
      coolingDuration: 2.0,
      requiredHeat: 5.2,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({ id: 'h9-establish-valid-dc', label: 'ESTABLISH VALID DC', type: ObjectiveTypes.VALID_DC }),
    Object.freeze({ id: 'h9-clear-slag-1', label: 'CLEAR SLAG-1', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-1' }),
    Object.freeze({ id: 'h9-clear-slag-2', label: 'CLEAR SLAG-2', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-2' }),
    Object.freeze({ id: 'h9-clear-slag-3', label: 'CLEAR SLAG-3', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-3' }),
    Object.freeze({ id: 'h9-clear-slag-4', label: 'CLEAR SLAG-4', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-4' }),
    Object.freeze({ id: 'h9-clear-slag-5', label: 'CLEAR SLAG-5', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-5' }),
    Object.freeze({ id: 'h9-clear-slag-6', label: 'CLEAR SLAG-6', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-6' }),
    Object.freeze({ id: 'h9-clear-slag-7', label: 'CLEAR SLAG-7', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-7' }),
    Object.freeze({ id: 'h9-clear-slag-8', label: 'CLEAR SLAG-8', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-8' }),
    Object.freeze({ id: 'h9-clear-slag-9', label: 'CLEAR SLAG-9', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h9-slag-9' })
  ])
});
