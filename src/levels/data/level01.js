import { SegmentTypes, RotationDirection } from '../../gameplay/CommutatorRotor.js';
import { SlagStates } from '../../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../../gameplay/ObjectiveSystem.js';

/**
 * Declarative Level 1 configuration (Hall 01 — Crucible Bay Alpha).
 * Preserves exact geometry, timings, electrical defaults, and objectives
 * migrated from the legacy hardcoded Level 1 setup.
 */
export const LEVEL_01_CONFIG = Object.freeze({
  id: 1,
  code: 'HALL 01',
  name: 'Crucible Bay Alpha',
  difficulty: 'Standard',
  summary: 'Single slow commutator ring, primary brush switching, and 45° mirror relay alignment.',
  timeLimitSec: 120,
  lowTimeThresholdSec: 20,
  mirrorAnimationDuration: 0.18,
  rotor: Object.freeze({
    x: 640,
    y: 374,
    radius: 174,
    angle: 0,
    angularVelocity: 0.78,
    direction: RotationDirection.CLOCKWISE,
    active: true,
    segments: Object.freeze([
      Object.freeze({ id: 'h1-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 65 }),
      Object.freeze({ id: 'h1-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 65, endDeg: 90 }),
      Object.freeze({ id: 'h1-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 90, endDeg: 155 }),
      Object.freeze({ id: 'h1-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 155, endDeg: 180 }),
      Object.freeze({ id: 'h1-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 245 }),
      Object.freeze({ id: 'h1-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 245, endDeg: 270 }),
      Object.freeze({ id: 'h1-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 270, endDeg: 335 }),
      Object.freeze({ id: 'h1-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 335, endDeg: 360 })
    ])
  }),
  brushes: Object.freeze([
    Object.freeze({
      id: 'brush-1',
      label: 'B1',
      stationDeg: 220,
      active: true,
      engaged: true
    }),
    Object.freeze({
      id: 'brush-2',
      label: 'B2',
      stationDeg: 320,
      active: true,
      engaged: true
    })
  ]),
  switches: Object.freeze([
    Object.freeze({
      id: 'switch-1',
      label: 'SW-1',
      x: 1035,
      y: 500,
      radius: 30,
      active: true
    })
  ]),
  mirrors: Object.freeze([
    Object.freeze({
      id: 'mirror-1',
      label: 'M1',
      x: 1035,
      y: 315,
      radius: 52,
      initialStep: 0,
      active: true,
      linkedSwitchId: 'switch-1'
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
      id: 'slag-1',
      label: 'SLAG-1',
      x: 950,
      y: 230,
      radius: 44,
      width: 88,
      height: 88,
      initialState: SlagStates.TELEGRAPH,
      telegraphDuration: 2.5,
      moltenDuration: 3.0,
      coolingDuration: 3.5,
      requiredHeat: 2.0,
      heatRate: 1.0,
      badgePosition: 'top',
      active: true
    })
  ]),
  objectives: Object.freeze([
    Object.freeze({
      id: 'establish-valid-dc',
      label: 'ESTABLISH VALID DC',
      type: ObjectiveTypes.VALID_DC
    }),
    Object.freeze({
      id: 'clear-slag-1',
      label: 'CLEAR SLAG-1',
      type: ObjectiveTypes.CLEAR_SLAG,
      targetId: 'slag-1'
    })
  ])
});
