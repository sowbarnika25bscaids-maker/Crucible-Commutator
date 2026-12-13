import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 5 configuration (Hall 05 — The Crucible's Edge).
 * Eight slag targets require four verified mirror-corridor orientations.
 */
export const LEVEL_05_CONFIG = Object.freeze({
  id: 5,
  code: 'HALL 05',
  name: "The Crucible's Edge",
  difficulty: 'Hard',
  summary: 'Clear eight slag targets across four mirror corridors before the furnace edge closes.',
  timeLimitSec: 200,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.16,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 1.02,
    direction: RotationDirection.CLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h5-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 52 }),
      Object.freeze({ id: 'h5-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 52, endDeg: 76 }),
      Object.freeze({ id: 'h5-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 76, endDeg: 136 }),
      Object.freeze({ id: 'h5-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 136, endDeg: 180 }),
      Object.freeze({ id: 'h5-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 232 }),
      Object.freeze({ id: 'h5-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 232, endDeg: 256 }),
      Object.freeze({ id: 'h5-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 256, endDeg: 316 }),
      Object.freeze({ id: 'h5-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 316, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h5-brush-1',
      label: 'B1',
      stationDeg: 220,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h5-brush-2',
      label: 'B2',
      stationDeg: 290,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h5-switch-1',
      label: 'SW-1',
      x: 1035,
      y: 500,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h5-mirror-1',
      label: 'M1',
      x: 1035,
      y: 315,
      radius: 52,
      initialStep: 0,
      active: true,
      linkedSwitchId: 'h5-switch-1'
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
      x: 1185,
      y: 165,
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
      id: 'h5-slag-1',
      label: 'SLAG-1',
      x: 1090,
      y: 350,
      radius: 26,
      width: 52,
      height: 52,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-2',
      label: 'SLAG-2',
      x: 1170,
      y: 430,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.2,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-3',
      label: 'SLAG-3',
      x: 900,
      y: 450,
      radius: 26,
      width: 52,
      height: 52,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-4',
      label: 'SLAG-4',
      x: 760,
      y: 590,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.4,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-5',
      label: 'SLAG-5',
      x: 960,
      y: 240,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.4,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-6',
      label: 'SLAG-6',
      x: 904,
      y: 184,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.6,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-7',
      label: 'SLAG-7',
      x: 1120,
      y: 230,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 3.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h5-slag-8',
      label: 'SLAG-8',
      x: 1210,
      y: 140,
      radius: 24,
      width: 48,
      height: 48,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 4.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({ id: 'h5-establish-valid-dc', label: 'ESTABLISH VALID DC', type: ObjectiveTypes.VALID_DC }),
    Object.freeze({ id: 'h5-clear-slag-1', label: 'CLEAR SLAG-1', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-1' }),
    Object.freeze({ id: 'h5-clear-slag-2', label: 'CLEAR SLAG-2', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-2' }),
    Object.freeze({ id: 'h5-clear-slag-3', label: 'CLEAR SLAG-3', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-3' }),
    Object.freeze({ id: 'h5-clear-slag-4', label: 'CLEAR SLAG-4', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-4' }),
    Object.freeze({ id: 'h5-clear-slag-5', label: 'CLEAR SLAG-5', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-5' }),
    Object.freeze({ id: 'h5-clear-slag-6', label: 'CLEAR SLAG-6', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-6' }),
    Object.freeze({ id: 'h5-clear-slag-7', label: 'CLEAR SLAG-7', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-7' }),
    Object.freeze({ id: 'h5-clear-slag-8', label: 'CLEAR SLAG-8', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h5-slag-8' })
  ])
});
