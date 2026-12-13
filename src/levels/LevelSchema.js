import { TAU, degToRad } from '../core/MathUtils.js';
import { SegmentTypes, RotationDirection } from '../gameplay/CommutatorRotor.js';
import { SlagStates } from '../gameplay/SlagSystem.js';
import { ObjectiveTypes } from '../gameplay/ObjectiveSystem.js';

export const STAGE_BOUNDS = Object.freeze({
  width: 1280,
  height: 720
});

const SEGMENT_TYPE_SET = new Set(Object.values(SegmentTypes));
const SLAG_STATE_SET = new Set(Object.values(SlagStates));
const OBJECTIVE_TYPE_SET = new Set(Object.values(ObjectiveTypes));
const BADGE_POSITION_SET = new Set(['top', 'bottom']);

/**
 * Structured error thrown when a level configuration violates schema rules.
 */
export class LevelValidationError extends Error {
  /**
   * @param {number|string|null} levelId
   * @param {string[]} errors
   */
  constructor(levelId, errors) {
    const label = levelId !== undefined && levelId !== null ? `Level ${levelId}` : 'Unknown level';
    const summary = errors.join('; ');
    super(`Invalid level configuration (${label}): ${summary}`);
    this.name = 'LevelValidationError';
    this.levelId = levelId;
    this.errors = [...errors];
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPositiveFinite(value) {
  return isFiniteNumber(value) && value > 0;
}

function isNonNegativeFinite(value) {
  return isFiniteNumber(value) && value >= 0;
}

function validateUniqueId(id, label, seenGlobalIds, seenLocalIds, errors) {
  if (!isNonEmptyString(id)) {
    errors.push(`${label}.id must be a non-empty string`);
    return false;
  }
  const cleanId = id.trim();
  if (seenLocalIds.has(cleanId)) {
    errors.push(`Duplicate ${label} id "${cleanId}"`);
    return false;
  }
  if (seenGlobalIds.has(cleanId)) {
    errors.push(`Entity id "${cleanId}" collides with another entity in the level`);
    return false;
  }
  seenLocalIds.add(cleanId);
  seenGlobalIds.add(cleanId);
  return true;
}

function validateStageCoord(x, y, label, errors) {
  if (!isFiniteNumber(x) || x < 0 || x > STAGE_BOUNDS.width) {
    errors.push(`${label}.x must be between 0 and ${STAGE_BOUNDS.width}`);
  }
  if (!isFiniteNumber(y) || y < 0 || y > STAGE_BOUNDS.height) {
    errors.push(`${label}.y must be between 0 and ${STAGE_BOUNDS.height}`);
  }
}

function normalizeSegments(segments, errors, seenGlobalIds) {
  if (!Array.isArray(segments) || segments.length === 0) {
    errors.push('rotor.segments must be a non-empty array');
    return [];
  }

  const seenSegIds = new Set();
  const normalized = [];

  segments.forEach((seg, index) => {
    const label = `rotor.segments[${index}]`;
    if (!isPlainObject(seg)) {
      errors.push(`${label} must be an object`);
      return;
    }

    validateUniqueId(seg.id, label, seenGlobalIds, seenSegIds, errors);

    if (!SEGMENT_TYPE_SET.has(seg.type)) {
      errors.push(`${label}.type "${seg.type}" is not a valid SegmentType`);
    }

    let startAngle;
    let endAngle;
    if (isFiniteNumber(seg.startDeg) && isFiniteNumber(seg.endDeg)) {
      if (seg.startDeg < 0 || seg.startDeg >= 360) {
        errors.push(`${label}.startDeg must be in [0, 360)`);
      }
      if (seg.endDeg <= seg.startDeg || seg.endDeg > 360) {
        errors.push(`${label}.endDeg must be > startDeg and <= 360`);
      }
      startAngle = degToRad(seg.startDeg);
      endAngle = seg.endDeg === 360 ? TAU : degToRad(seg.endDeg);
    } else if (isFiniteNumber(seg.startAngle) && isFiniteNumber(seg.endAngle)) {
      if (seg.startAngle < 0 || seg.startAngle >= TAU) {
        errors.push(`${label}.startAngle must be in [0, 2π)`);
      }
      if (seg.endAngle <= seg.startAngle || seg.endAngle > TAU + 1e-6) {
        errors.push(`${label}.endAngle must be > startAngle and <= 2π`);
      }
      startAngle = seg.startAngle;
      endAngle = seg.endAngle;
    } else {
      errors.push(`${label} must specify valid startDeg/endDeg or startAngle/endAngle`);
      return;
    }

    normalized.push({
      id: seg.id,
      type: seg.type,
      startAngle,
      endAngle,
      ...(isPlainObject(seg.visual) ? { visual: { ...seg.visual } } : {})
    });
  });

  return normalized;
}

function normalizeRotor(rotor, errors, seenGlobalIds) {
  if (!isPlainObject(rotor)) {
    errors.push('rotor configuration must be an object');
    return null;
  }

  validateStageCoord(rotor.x, rotor.y, 'rotor', errors);
  if (!isPositiveFinite(rotor.radius)) {
    errors.push('rotor.radius must be a finite number > 0');
  }

  const angle = rotor.angle !== undefined ? rotor.angle : 0;
  if (!isFiniteNumber(angle)) {
    errors.push('rotor.angle must be a finite number');
  }

  if (!isNonNegativeFinite(rotor.angularVelocity)) {
    errors.push('rotor.angularVelocity must be a finite number >= 0');
  }

  if (
    rotor.direction !== RotationDirection.CLOCKWISE &&
    rotor.direction !== RotationDirection.COUNTERCLOCKWISE
  ) {
    errors.push('rotor.direction must be 1 (CLOCKWISE) or -1 (COUNTERCLOCKWISE)');
  }

  const active = rotor.active !== undefined ? Boolean(rotor.active) : true;
  if (rotor.active !== undefined && typeof rotor.active !== 'boolean') {
    errors.push('rotor.active must be a boolean');
  }

  const segments = normalizeSegments(rotor.segments, errors, seenGlobalIds);

  return {
    x: rotor.x,
    y: rotor.y,
    radius: rotor.radius,
    angle,
    angularVelocity: rotor.angularVelocity,
    direction: rotor.direction,
    active,
    segments
  };
}

function normalizeBrushes(brushes, errors, seenGlobalIds) {
  if (!Array.isArray(brushes) || brushes.length === 0) {
    errors.push('brushes must be a non-empty array');
    return [];
  }

  const seenBrushIds = new Set();
  const normalized = [];

  brushes.forEach((brush, index) => {
    const label = `brushes[${index}]`;
    if (!isPlainObject(brush)) {
      errors.push(`${label} must be an object`);
      return;
    }

    validateUniqueId(brush.id, label, seenGlobalIds, seenBrushIds, errors);

    if (!isNonEmptyString(brush.label)) {
      errors.push(`${label}.label must be a non-empty string`);
    }

    let stationAngle;
    if (isFiniteNumber(brush.stationDeg)) {
      stationAngle = degToRad(brush.stationDeg);
    } else if (isFiniteNumber(brush.stationAngle)) {
      stationAngle = brush.stationAngle;
    } else {
      errors.push(`${label} must specify finite stationDeg or stationAngle`);
      return;
    }

    if (brush.active !== undefined && typeof brush.active !== 'boolean') {
      errors.push(`${label}.active must be a boolean`);
    }
    if (brush.engaged !== undefined && typeof brush.engaged !== 'boolean') {
      errors.push(`${label}.engaged must be a boolean`);
    }

    normalized.push({
      id: brush.id,
      label: brush.label,
      stationAngle,
      active: brush.active !== undefined ? brush.active : true,
      engaged: brush.engaged !== undefined ? brush.engaged : true
    });
  });

  return normalized;
}

function normalizeSwitches(switches, errors, seenGlobalIds) {
  if (!Array.isArray(switches)) {
    errors.push('switches must be an array');
    return { normalized: [], switchIds: new Set() };
  }

  const seenSwitchIds = new Set();
  const normalized = [];

  switches.forEach((sw, index) => {
    const label = `switches[${index}]`;
    if (!isPlainObject(sw)) {
      errors.push(`${label} must be an object`);
      return;
    }

    validateUniqueId(sw.id, label, seenGlobalIds, seenSwitchIds, errors);

    if (!isNonEmptyString(sw.label)) {
      errors.push(`${label}.label must be a non-empty string`);
    }

    validateStageCoord(sw.x, sw.y, label, errors);

    if (!isPositiveFinite(sw.radius)) {
      errors.push(`${label}.radius must be a finite number > 0`);
    }
    if (sw.active !== undefined && typeof sw.active !== 'boolean') {
      errors.push(`${label}.active must be a boolean`);
    }

    normalized.push({
      id: sw.id,
      label: sw.label,
      x: sw.x,
      y: sw.y,
      radius: sw.radius,
      active: sw.active !== undefined ? sw.active : true
    });
  });

  return { normalized, switchIds: seenSwitchIds };
}

function normalizeMirrors(mirrors, switchIds, errors, seenGlobalIds) {
  if (!Array.isArray(mirrors)) {
    errors.push('mirrors must be an array');
    return [];
  }

  const seenMirrorIds = new Set();
  const normalized = [];

  mirrors.forEach((mirror, index) => {
    const label = `mirrors[${index}]`;
    if (!isPlainObject(mirror)) {
      errors.push(`${label} must be an object`);
      return;
    }

    validateUniqueId(mirror.id, label, seenGlobalIds, seenMirrorIds, errors);

    if (!isNonEmptyString(mirror.label)) {
      errors.push(`${label}.label must be a non-empty string`);
    }

    validateStageCoord(mirror.x, mirror.y, label, errors);

    if (!isPositiveFinite(mirror.radius)) {
      errors.push(`${label}.radius must be a finite number > 0`);
    }

    const initialStep = mirror.initialStep !== undefined ? mirror.initialStep : 0;
    if (!Number.isInteger(initialStep) || initialStep < 0 || initialStep > 7) {
      errors.push(`${label}.initialStep must be an integer between 0 and 7`);
    }

    if (mirror.active !== undefined && typeof mirror.active !== 'boolean') {
      errors.push(`${label}.active must be a boolean`);
    }

    if (mirror.linkedSwitchId !== null && mirror.linkedSwitchId !== undefined) {
      if (!isNonEmptyString(mirror.linkedSwitchId)) {
        errors.push(`${label}.linkedSwitchId must be null or a valid switch id`);
      } else if (!switchIds.has(mirror.linkedSwitchId)) {
        errors.push(`${label}.linkedSwitchId "${mirror.linkedSwitchId}" references unknown switch`);
      }
    }

    normalized.push({
      id: mirror.id,
      label: mirror.label,
      x: mirror.x,
      y: mirror.y,
      radius: mirror.radius,
      initialStep,
      active: mirror.active !== undefined ? mirror.active : true,
      linkedSwitchId: mirror.linkedSwitchId ?? null
    });
  });

  return normalized;
}

function normalizeCircuit(circuit, errors) {
  if (!isPlainObject(circuit)) {
    errors.push('circuit configuration must be an object');
    return null;
  }

  if (!isNonNegativeFinite(circuit.maxPowerOutput)) {
    errors.push('circuit.maxPowerOutput must be a finite number >= 0');
  }
  if (!isFiniteNumber(circuit.initialStability) || circuit.initialStability < 0 || circuit.initialStability > 100) {
    errors.push('circuit.initialStability must be in [0, 100]');
  }
  if (!isNonNegativeFinite(circuit.stabilityGainRate)) {
    errors.push('circuit.stabilityGainRate must be >= 0');
  }
  if (!isNonNegativeFinite(circuit.stabilityDecayRate)) {
    errors.push('circuit.stabilityDecayRate must be >= 0');
  }
  if (!isNonNegativeFinite(circuit.shortCircuitDecayRate)) {
    errors.push('circuit.shortCircuitDecayRate must be >= 0');
  }

  return {
    maxPowerOutput: circuit.maxPowerOutput,
    initialStability: circuit.initialStability,
    stabilityGainRate: circuit.stabilityGainRate,
    stabilityDecayRate: circuit.stabilityDecayRate,
    shortCircuitDecayRate: circuit.shortCircuitDecayRate
  };
}

function normalizeBeam(beam, errors) {
  if (!isPlainObject(beam)) {
    errors.push('beam configuration must be an object');
    return null;
  }

  if (!isPlainObject(beam.emitter)) {
    errors.push('beam.emitter must be an object');
    return null;
  }

  validateStageCoord(beam.emitter.x, beam.emitter.y, 'beam.emitter', errors);

  const dir = beam.emitter.direction;
  if (!isPlainObject(dir) || !isFiniteNumber(dir.x) || !isFiniteNumber(dir.y) || Math.hypot(dir.x, dir.y) <= 1e-6) {
    errors.push('beam.emitter.direction must have non-zero finite { x, y } components');
  }

  if (beam.emitter.active !== undefined && typeof beam.emitter.active !== 'boolean') {
    errors.push('beam.emitter.active must be a boolean');
  }

  if (!Number.isInteger(beam.maxReflections) || beam.maxReflections < 0) {
    errors.push('beam.maxReflections must be an integer >= 0');
  }

  if (!isPositiveFinite(beam.maxDistance)) {
    errors.push('beam.maxDistance must be a finite number > 0');
  }

  if (!isPlainObject(beam.bounds)) {
    errors.push('beam.bounds must be an object');
  } else {
    const { minX, minY, maxX, maxY } = beam.bounds;
    if (!isFiniteNumber(minX) || !isFiniteNumber(minY) || !isFiniteNumber(maxX) || !isFiniteNumber(maxY)) {
      errors.push('beam.bounds minX/minY/maxX/maxY must be finite numbers');
    } else if (minX >= maxX || minY >= maxY) {
      errors.push('beam.bounds requires minX < maxX and minY < maxY');
    }
  }

  return {
    emitter: {
      x: beam.emitter.x,
      y: beam.emitter.y,
      direction: dir ? { x: dir.x, y: dir.y } : { x: -1, y: 0 },
      active: beam.emitter.active !== undefined ? beam.emitter.active : true
    },
    maxReflections: beam.maxReflections,
    maxDistance: beam.maxDistance,
    bounds: beam.bounds ? { ...beam.bounds } : undefined
  };
}

function normalizeSlag(slagList, errors, seenGlobalIds) {
  if (!Array.isArray(slagList)) {
    errors.push('slag must be an array');
    return { normalized: [], slagIds: new Set() };
  }

  const seenSlagIds = new Set();
  const normalized = [];

  slagList.forEach((item, index) => {
    const label = `slag[${index}]`;
    if (!isPlainObject(item)) {
      errors.push(`${label} must be an object`);
      return;
    }

    validateUniqueId(item.id, label, seenGlobalIds, seenSlagIds, errors);

    if (!isNonEmptyString(item.label)) {
      errors.push(`${label}.label must be a non-empty string`);
    }

    validateStageCoord(item.x, item.y, label, errors);

    if (!isPositiveFinite(item.radius) || item.radius < 12) {
      errors.push(`${label}.radius must be a finite number >= 12`);
    }

    const width = item.width !== undefined ? item.width : item.radius * 2;
    const height = item.height !== undefined ? item.height : item.radius * 2;
    if (!isPositiveFinite(width)) {
      errors.push(`${label}.width must be a finite number > 0`);
    }
    if (!isPositiveFinite(height)) {
      errors.push(`${label}.height must be a finite number > 0`);
    }

    if (!SLAG_STATE_SET.has(item.initialState)) {
      errors.push(`${label}.initialState "${item.initialState}" is not a valid SlagState`);
    }

    if (!isPositiveFinite(item.telegraphDuration)) {
      errors.push(`${label}.telegraphDuration must be > 0`);
    }
    if (!isPositiveFinite(item.moltenDuration)) {
      errors.push(`${label}.moltenDuration must be > 0`);
    }
    if (!isPositiveFinite(item.coolingDuration)) {
      errors.push(`${label}.coolingDuration must be > 0`);
    }
    if (!isPositiveFinite(item.requiredHeat)) {
      errors.push(`${label}.requiredHeat must be > 0`);
    }
    if (!isPositiveFinite(item.heatRate)) {
      errors.push(`${label}.heatRate must be > 0`);
    }

    const badgePosition = item.badgePosition ?? 'bottom';
    if (!BADGE_POSITION_SET.has(badgePosition)) {
      errors.push(`${label}.badgePosition must be "top" or "bottom"`);
    }

    if (item.active !== undefined && typeof item.active !== 'boolean') {
      errors.push(`${label}.active must be a boolean`);
    }

    normalized.push({
      id: item.id,
      label: item.label,
      x: item.x,
      y: item.y,
      radius: item.radius,
      width,
      height,
      initialState: item.initialState,
      telegraphDuration: item.telegraphDuration,
      moltenDuration: item.moltenDuration,
      coolingDuration: item.coolingDuration,
      requiredHeat: item.requiredHeat,
      heatRate: item.heatRate,
      badgePosition,
      active: item.active !== undefined ? item.active : true
    });
  });

  return { normalized, slagIds: seenSlagIds };
}

function normalizeObjectives(objectives, slagIds, errors, seenGlobalIds) {
  if (!Array.isArray(objectives) || objectives.length === 0) {
    errors.push('objectives must be a non-empty array');
    return [];
  }

  const seenObjectiveIds = new Set();
  const normalized = [];

  objectives.forEach((obj, index) => {
    const label = `objectives[${index}]`;
    if (!isPlainObject(obj)) {
      errors.push(`${label} must be an object`);
      return;
    }

    validateUniqueId(obj.id, label, seenGlobalIds, seenObjectiveIds, errors);

    if (!isNonEmptyString(obj.label)) {
      errors.push(`${label}.label must be a non-empty string`);
    }

    if (!OBJECTIVE_TYPE_SET.has(obj.type)) {
      errors.push(`${label}.type "${obj.type}" is not a valid ObjectiveType`);
    }

    if (obj.type === ObjectiveTypes.CLEAR_SLAG && obj.targetId !== null && obj.targetId !== undefined) {
      if (!isNonEmptyString(obj.targetId)) {
        errors.push(`${label}.targetId must be a non-empty string when provided`);
      } else if (!slagIds.has(obj.targetId)) {
        errors.push(`${label}.targetId "${obj.targetId}" references unknown slag hazard`);
      }
    }

    normalized.push({
      id: obj.id,
      label: obj.label,
      type: obj.type,
      ...(obj.targetId !== undefined ? { targetId: obj.targetId } : {})
    });
  });

  return normalized;
}

/**
 * Validate and normalize a raw level configuration object against the level schema.
 * @param {Object} rawConfig
 * @returns {{ valid: boolean, errors: string[], normalized: Object | null }}
 */
export function validateLevelConfig(rawConfig) {
  const errors = [];

  if (!isPlainObject(rawConfig)) {
    return {
      valid: false,
      errors: ['Level configuration must be a plain object'],
      normalized: null
    };
  }

  if (!Number.isInteger(rawConfig.id) || rawConfig.id < 1) {
    errors.push('id must be an integer >= 1');
  }
  if (!isNonEmptyString(rawConfig.code)) {
    errors.push('code must be a non-empty string');
  }
  if (!isNonEmptyString(rawConfig.name)) {
    errors.push('name must be a non-empty string');
  }
  if (!isNonEmptyString(rawConfig.difficulty)) {
    errors.push('difficulty must be a non-empty string');
  }

  if (!isPositiveFinite(rawConfig.timeLimitSec)) {
    errors.push('timeLimitSec must be a finite number > 0');
  }

  const lowTimeThresholdSec =
    rawConfig.lowTimeThresholdSec !== undefined ? rawConfig.lowTimeThresholdSec : 20;
  if (!isNonNegativeFinite(lowTimeThresholdSec)) {
    errors.push('lowTimeThresholdSec must be a finite number >= 0');
  } else if (isPositiveFinite(rawConfig.timeLimitSec) && lowTimeThresholdSec > rawConfig.timeLimitSec) {
    errors.push('lowTimeThresholdSec cannot exceed timeLimitSec');
  }

  const mirrorAnimationDuration =
    rawConfig.mirrorAnimationDuration !== undefined ? rawConfig.mirrorAnimationDuration : 0.18;
  if (!isPositiveFinite(mirrorAnimationDuration)) {
    errors.push('mirrorAnimationDuration must be a finite number > 0');
  }

  const seenGlobalIds = new Set();

  const rotor = normalizeRotor(rawConfig.rotor, errors, seenGlobalIds);
  const brushes = normalizeBrushes(rawConfig.brushes, errors, seenGlobalIds);
  const { normalized: switches, switchIds } = normalizeSwitches(rawConfig.switches, errors, seenGlobalIds);
  const mirrors = normalizeMirrors(rawConfig.mirrors, switchIds, errors, seenGlobalIds);
  const circuit = normalizeCircuit(rawConfig.circuit, errors);
  const beam = normalizeBeam(rawConfig.beam, errors);
  const { normalized: slag, slagIds } = normalizeSlag(rawConfig.slag, errors, seenGlobalIds);
  const objectives = normalizeObjectives(rawConfig.objectives, slagIds, errors, seenGlobalIds);

  if (errors.length > 0) {
    return { valid: false, errors, normalized: null };
  }

  return {
    valid: true,
    errors: [],
    normalized: {
      id: rawConfig.id,
      code: rawConfig.code,
      name: rawConfig.name,
      difficulty: rawConfig.difficulty,
      ...(isNonEmptyString(rawConfig.summary) ? { summary: rawConfig.summary } : {}),
      timeLimitSec: rawConfig.timeLimitSec,
      lowTimeThresholdSec,
      mirrorAnimationDuration,
      rotor,
      brushes,
      switches,
      mirrors,
      circuit,
      beam,
      slag,
      objectives
    }
  };
}

/**
 * Validate a level configuration and return its normalized copy,
 * throwing LevelValidationError if invalid.
 * @param {Object} rawConfig
 * @returns {Object}
 */
export function assertValidLevelConfig(rawConfig) {
  const result = validateLevelConfig(rawConfig);
  if (!result.valid) {
    throw new LevelValidationError(rawConfig?.id ?? null, result.errors);
  }
  return result.normalized;
}
