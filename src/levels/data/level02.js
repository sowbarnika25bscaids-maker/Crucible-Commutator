import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 2 configuration (Hall 02 — Copper Pour No. 2).
 * Builds on Level 1 with a faster rotor and two crust targets on one reflected beam line.
 */
export const LEVEL_02_CONFIG = Object.freeze({
  id: 2,
  code: 'HALL 02',
  name: 'Copper Pour No. 2',
  difficulty: 'Standard+',
  summary: 'Route the reflected beam across two cooling slag crusts and maintain valid DC.',
  timeLimitSec: 150,
  lowTimeThresholdSec: 20,
  mirrorAnimationDuration: 0.18,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 0.86,
    direction: RotationDirection.CLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h2-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 60 }),
      Object.freeze({ id: 'h2-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 60, endDeg: 82 }),
      Object.freeze({ id: 'h2-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 82, endDeg: 142 }),
      Object.freeze({ id: 'h2-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 142, endDeg: 180 }),
      Object.freeze({ id: 'h2-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 240 }),
      Object.freeze({ id: 'h2-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 240, endDeg: 262 }),
      Object.freeze({ id: 'h2-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 262, endDeg: 322 }),
      Object.freeze({ id: 'h2-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 322, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'h2-brush-1',
      label: 'B1',
      stationDeg: 220,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'h2-brush-2',
      label: 'B2',
      stationDeg: 320,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'h2-switch-1',
      label: 'SW-1',
      x: 1035,
      y: 500,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'h2-mirror-1',
      label: 'M1',
      x: 1035,
      y: 315,
      radius: 52,
      initialStep: 0,
      active: true,
      linkedSwitchId: 'h2-switch-1'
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
      id: 'h2-slag-1',
      label: 'SLAG-1',
      x: 904,
      y: 184,
      radius: 38,
      width: 76,
      height: 76,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.2,
      moltenDuration: 2.6,
      coolingDuration: 3.0,
      requiredHeat: 1.8,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    }),
    Object.freeze({
      id: 'h2-slag-2',
      label: 'SLAG-2',
      x: 774,
      y: 54,
      radius: 38,
      width: 76,
      height: 76,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.2,
      moltenDuration: 2.6,
      coolingDuration: 3.0,
      requiredHeat: 2.0,
      heatRate: 1.0,
      badgePosition: 'bottom',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({
      id: 'h2-establish-valid-dc',
      label: 'ESTABLISH VALID DC',
      type: ObjectiveTypes.VALID_DC
    }),
    Object.freeze({
      id: 'h2-clear-slag-1',
      label: 'CLEAR SLAG-1',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'h2-slag-1'
    }),
    Object.freeze({
      id: 'h2-clear-slag-2',
      label: 'CLEAR SLAG-2',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'h2-slag-2'
    })
  ])
});
