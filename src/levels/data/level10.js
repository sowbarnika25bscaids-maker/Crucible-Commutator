import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 10 configuration (Hall 10 — The Final Foundry).
 * Master-difficulty finale combining high-speed counter-rotation, narrow polarity windows,
 * and ten staggered slag crusts spanning all four cardinal mirror corridors.
 */
export const LEVEL_10_CONFIG = Object.freeze({
  id: 10,
  code: 'HALL 10',
  name: 'The Final Foundry',
  difficulty: 'Master',
  summary: 'Master-speed counter-rotating crucible with ten slag crusts across all four cardinal mirror axes.',
  timeLimitSec: 175,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.14,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 1.40,
    direction: RotationDirection.COUNTERCLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h10-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 28 }),
      Object.freeze({ id: 'h10-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 28, endDeg: 90 }),
      Object.freeze({ id: 'h10-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 90, endDeg: 124 }),
      Object.freeze({ id: 'h10-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 124, endDeg: 180 }),
      Object.freeze({ id: 'h10-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 208 }),
      Object.freeze({ id: 'h10-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 208, endDeg: 270 }),
      Object.freeze({ id: 'h10-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 270, endDeg: 304 }),
      Object.freeze({ id: 'h10-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 304, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h10-brush-1',
      label: 'B1',
      stationDeg: 196,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h10-brush-2',
      label: 'B2',
      stationDeg: 278,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h10-switch-1',
      label: 'SW-1',
      x: 1145,
      y: 320,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h10-mirror-1',
      label: 'M1',
      x: 945,
      y: 582,
      radius: 48,
      initialStep: 3,
      active: true,
      linkedSwitchId: 'h10-switch-1'
    })
  ]),
  circuit: Object.freeze({
    maxPowerOutput: 120,
    initialStability: 52,
    stabilityGainRate: 12,
    stabilityDecayRate: 6,
    shortCircuitDecayRate: 18
  }),
  beam: Object.freeze({
    emitter: Object.freeze({
      x: 1060,
      y: 582,
      direction: Object.freeze({ x: -1, y: 0 }),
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
      id: 'h10-slag-1',
      label: 'SLAG-1',
      x: 945,
      y: 460,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 4.2,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-2',
      label: 'SLAG-2',
      x: 945,
      y: 350,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 4.5,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-3',
      label: 'SLAG-3',
      x: 945,
      y: 235,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 4.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-4',
      label: 'SLAG-4',
      x: 945,
      y: 115,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 5.2,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-5',
      label: 'SLAG-5',
      x: 1135,
      y: 582,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 4.6,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-6',
      label: 'SLAG-6',
      x: 1210,
      y: 582,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 5.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-7',
      label: 'SLAG-7',
      x: 945,
      y: 678,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 5.4,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-8',
      label: 'SLAG-8',
      x: 825,
      y: 582,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 4.4,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-9',
      label: 'SLAG-9',
      x: 455,
      y: 582,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 4.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h10-slag-10',
      label: 'SLAG-10',
      x: 325,
      y: 582,
      radius: 20,
      width: 40,
      height: 40,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 1.1,
      moltenDuration: 1.5,
      coolingDuration: 1.9,
      requiredHeat: 5.5,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({ id: 'h10-establish-valid-dc', label: 'ESTABLISH VALID DC', type: ObjectiveTypes.VALID_DC }),
    Object.freeze({ id: 'h10-clear-slag-1', label: 'CLEAR SLAG-1', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-1' }),
    Object.freeze({ id: 'h10-clear-slag-2', label: 'CLEAR SLAG-2', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-2' }),
    Object.freeze({ id: 'h10-clear-slag-3', label: 'CLEAR SLAG-3', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-3' }),
    Object.freeze({ id: 'h10-clear-slag-4', label: 'CLEAR SLAG-4', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-4' }),
    Object.freeze({ id: 'h10-clear-slag-5', label: 'CLEAR SLAG-5', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-5' }),
    Object.freeze({ id: 'h10-clear-slag-6', label: 'CLEAR SLAG-6', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-6' }),
    Object.freeze({ id: 'h10-clear-slag-7', label: 'CLEAR SLAG-7', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-7' }),
    Object.freeze({ id: 'h10-clear-slag-8', label: 'CLEAR SLAG-8', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-8' }),
    Object.freeze({ id: 'h10-clear-slag-9', label: 'CLEAR SLAG-9', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-9' }),
    Object.freeze({ id: 'h10-clear-slag-10', label: 'CLEAR SLAG-10', type: ObjectiveTypes.CLEAR_SLAG, targetId: 'h10-slag-10' })
  ])
});
