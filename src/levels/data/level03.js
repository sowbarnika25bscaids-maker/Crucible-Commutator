import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 3 configuration (Hall 03 — The Molten Crossroads).
 * Uses existing single-mirror 45-degree routing to reach three verified beam lines.
 */
export const LEVEL_03_CONFIG = Object.freeze({
  id: 3,
  code: 'HALL 03',
  name: 'The Molten Crossroads',
  difficulty: 'Elevated',
  summary: 'Maintain valid DC and route the single mirror across three slag positions.',
  timeLimitSec: 180,
  lowTimeThresholdSec: 25,
  mirrorAnimationDuration: 0.18,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 0.94,
    direction: RotationDirection.CLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h3-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 55 }),
      Object.freeze({ id: 'h3-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 55, endDeg: 78 }),
      Object.freeze({ id: 'h3-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 78, endDeg: 138 }),
      Object.freeze({ id: 'h3-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 138, endDeg: 180 }),
      Object.freeze({ id: 'h3-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 235 }),
      Object.freeze({ id: 'h3-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 235, endDeg: 258 }),
      Object.freeze({ id: 'h3-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 258, endDeg: 318 }),
      Object.freeze({ id: 'h3-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 318, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h3-brush-1',
      label: 'B1',
      stationDeg: 220,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h3-brush-2',
      label: 'B2',
      stationDeg: 290,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h3-switch-1',
      label: 'SW-1',
      x: 1035,
      y: 500,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h3-mirror-1',
      label: 'M1',
      x: 1035,
      y: 315,
      radius: 52,
      initialStep: 0,
      active: true,
      linkedSwitchId: 'h3-switch-1'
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
      id: 'h3-slag-1',
      label: 'SLAG-1',
      x: 1100,
      y: 360,
      radius: 34,
      width: 68,
      height: 68,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 1.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h3-slag-2',
      label: 'SLAG-2',
      x: 904,
      y: 184,
      radius: 34,
      width: 68,
      height: 68,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 2.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h3-slag-3',
      label: 'SLAG-3',
      x: 774,
      y: 54,
      radius: 34,
      width: 68,
      height: 68,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 2.2,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    }),
    Object.freeze({
      id: 'h3-slag-4',
      label: 'SLAG-4',
      x: 900,
      y: 420,
      radius: 34,
      width: 68,
      height: 68,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.0,
      moltenDuration: 2.4,
      coolingDuration: 2.8,
      requiredHeat: 2.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({
      id: 'h3-establish-valid-dc',
      label: 'ESTABLISH VALID DC',
      type: ObjectiveTypes.VALID_DC
    }),
    Object.freeze({
      id: 'h3-clear-slag-1',
      label: 'CLEAR SLAG-1',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'h3-slag-1'
    }),
    Object.freeze({
      id: 'h3-clear-slag-2',
      label: 'CLEAR SLAG-2',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'h3-slag-2'
    }),
    Object.freeze({
      id: 'h3-clear-slag-3',
      label: 'CLEAR SLAG-3',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'h3-slag-3'
    }),
    Object.freeze({
      id: 'h3-clear-slag-4',
      label: 'CLEAR SLAG-4',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'h3-slag-4'
    })
  ])
});
