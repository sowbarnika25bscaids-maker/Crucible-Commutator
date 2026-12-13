import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 7 configuration (Hall 07 — The Final Refinery).
 * Uses a bottom-right NW emitter array, narrow conductive arcs, and nine
 * staggered slag targets across all four active mirror corridors (315°/135°, 0°, 45°, 90°).
 */
export const LEVEL_07_CONFIG = Object.freeze({
  id: 7,
  code: 'HALL 07',
  name: 'The Final Refinery',
  difficulty: 'Advanced',
  summary: 'Narrow commutator arcs paired with a bottom-right NW mirror relay across nine refinery crusts.',
  timeLimitSec: 180,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.16,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 1.16,
    direction: RotationDirection.CLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h7-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 36 }),
      Object.freeze({ id: 'h7-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 36, endDeg: 90 }),
      Object.freeze({ id: 'h7-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 90, endDeg: 132 }),
      Object.freeze({ id: 'h7-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 132, endDeg: 180 }),
      Object.freeze({ id: 'h7-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 216 }),
      Object.freeze({ id: 'h7-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 216, endDeg: 270 }),
      Object.freeze({ id: 'h7-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 270, endDeg: 312 }),
      Object.freeze({ id: 'h7-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 312, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h7-brush-1',
      label: 'B1',
      stationDeg: 205,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h7-brush-2',
      label: 'B2',
      stationDeg: 285,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h7-switch-1',
      label: 'SW-1',
      x: 985,
      y: 560,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h7-mirror-1',
      label: 'M1',
      x: 985,
      y: 360,
      radius: 52,
      initialStep: 5,
      active: true,
      linkedSwitchId: 'h7-switch-1'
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
      x: 1105,
      y: 480,
      direction: Object.freeze({ x: -1, y: -1 }),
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
      id: 'h7-slag-1',
      label: 'SLAG-1',
      x: 900,
      y: 275,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 3.5,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-2',
      label: 'SLAG-2',
      x: 825,
      y: 200,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 3.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-3',
      label: 'SLAG-3',
      x: 750,
      y: 125,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-4',
      label: 'SLAG-4',
      x: 1070,
      y: 275,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 3.6,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-5',
      label: 'SLAG-5',
      x: 1145,
      y: 200,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-6',
      label: 'SLAG-6',
      x: 1205,
      y: 140,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 4.4,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-7',
      label: 'SLAG-7',
      x: 1185,
      y: 560,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 4.2,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-8',
      label: 'SLAG-8',
      x: 890,
      y: 455,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 3.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h7-slag-9',
      label: 'SLAG-9',
      x: 785,
      y: 560,
      radius: 22,
      width: 44,
      height: 44,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.6,
      moltenDuration: 2.0,
      coolingDuration: 2.4,
      requiredHeat: 4.6,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({ id: 'h7-establish-valid-dc', label: 'ESTABLISH VALID DC', type: ObjectiveTypes.VALID_DC }),
    Object.freeze({ id: 'h7-clear-slag-1', label: 'CLEAR SLAG-1', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-1' }),
    Object.freeze({ id: 'h7-clear-slag-2', label: 'CLEAR SLAG-2', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-2' }),
    Object.freeze({ id: 'h7-clear-slag-3', label: 'CLEAR SLAG-3', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-3' }),
    Object.freeze({ id: 'h7-clear-slag-4', label: 'CLEAR SLAG-4', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-4' }),
    Object.freeze({ id: 'h7-clear-slag-5', label: 'CLEAR SLAG-5', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-5' }),
    Object.freeze({ id: 'h7-clear-slag-6', label: 'CLEAR SLAG-6', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-6' }),
    Object.freeze({ id: 'h7-clear-slag-7', label: 'CLEAR SLAG-7', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-7' }),
    Object.freeze({ id: 'h7-clear-slag-8', label: 'CLEAR SLAG-8', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-8' }),
    Object.freeze({ id: 'h7-clear-slag-9', label: 'CLEAR SLAG-9', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h7-slag-9' })
  ])
});
