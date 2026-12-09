import { CircuitStates } from './CircuitSimulator.js';
import { degToRad } from '../core/MathUtils.js';

const DEFAULT_STAGE_BOUNDS = Object.freeze({
  minX: 38,
  minY: 54,
  maxX: 1242,
  maxY: 720
});

const EPSILON = 1e-4;

/** Normalize a 2D vector { x, y }. Falls back to { x: -1, y: 0 } if zero-length. */
export function normalizeVector(vx, vy) {
  const len = Math.hypot(vx, vy);
  if (len <= 1e-9) {
    return { x: -1, y: 0 };
  }
  return { x: vx / len, y: vy / len };
}

/** 2D dot product of two vectors. */
export function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

/**
 * Compute 2D ray reflection r = d - 2 * dot(d, n) * n
 * using normalized incoming direction d and surface normal n.
 */
export function reflectDirection(dir, normal) {
  const d = normalizeVector(dir.x, dir.y);
  const n = normalizeVector(normal.x, normal.y);
  const dn = dot(d, n);
  return normalizeVector(d.x - 2 * dn * n.x, d.y - 2 * dn * n.y);
}

/**
 * Reusable energy beam simulation with 2D ray-mirror intersection,
 * vector reflection across all mirror orientations, bounce limits, and
 * circuit-state gating.
 */
export class BeamSystem {
  /**
   * @param {Object} [config]
   * @param {{ x: number, y: number, direction: { x: number, y: number }, active?: boolean }} [config.emitter]
   * @param {number} [config.maxReflections=8]
   * @param {number} [config.maxDistance=1800]
   * @param {{ minX: number, minY: number, maxX: number, maxY: number }} [config.bounds]
   */
  constructor({
    emitter = { x: 1185, y: 165, direction: { x: -1, y: 1 }, active: true },
    maxReflections = 8,
    maxDistance = 1800,
    bounds = DEFAULT_STAGE_BOUNDS
  } = {}) {
    const normDir = normalizeVector(emitter.direction?.x ?? -1, emitter.direction?.y ?? 0);
    this._initialEmitter = {
      x: emitter.x ?? 1185,
      y: emitter.y ?? 165,
      direction: normDir,
      active: emitter.active !== undefined ? Boolean(emitter.active) : true
    };

    this.emitter = {
      x: this._initialEmitter.x,
      y: this._initialEmitter.y,
      direction: { ...this._initialEmitter.direction },
      active: this._initialEmitter.active
    };

    this.maxReflections = Math.max(0, Math.floor(Number(maxReflections) || 0));
    this.maxDistance = Math.max(10, Number(maxDistance) || 1800);
    this.bounds = { ...bounds };

    this.enabled = false;
    this.segments = [];
    this.reflectionPoints = [];
    this.reflectionCount = 0;
    this.totalLength = 0;
  }

  /**
   * Update beam active state and trace beam path according to circuit and mirrors.
   * Beam is active only while circuitState.state === CircuitStates.VALID_DC.
   * @param {import('./MirrorSystem.js').MirrorSystem | null} mirrorSystem
   * @param {Object | null} circuitState
   */
  update(mirrorSystem, circuitState) {
    const isValidDc = Boolean(
      this.emitter.active && circuitState && circuitState.state === CircuitStates.VALID_DC
    );

    if (!isValidDc) {
      this.enabled = false;
      this.segments = [];
      this.reflectionPoints = [];
      this.reflectionCount = 0;
      this.totalLength = 0;
      return;
    }

    this.enabled = true;
    const mirrors = mirrorSystem ? mirrorSystem.getAllMirrors() : [];
    this.calculateBeamPath(mirrors);
  }

  /**
   * Trace the beam from emitter through active mirrors up to maxReflections / maxDistance / bounds.
   * @param {Array<Object>} [mirrors=[]]
   * @returns {Array<Object>} Computed beam segments
   */
  calculateBeamPath(mirrors = []) {
    this.segments = [];
    this.reflectionPoints = [];
    this.reflectionCount = 0;
    this.totalLength = 0;

    if (!this.emitter.active) {
      return this.segments;
    }

    let origin = { x: this.emitter.x, y: this.emitter.y };
    let dir = normalizeVector(this.emitter.direction.x, this.emitter.direction.y);
    let remainingDist = this.maxDistance;
    let lastMirrorId = null;

    // At most maxReflections bounces -> up to maxReflections + 1 segments
    const maxSteps = this.maxReflections + 1;

    for (let step = 0; step < maxSteps; step += 1) {
      if (remainingDist <= EPSILON) break;

      const mirrorHit = this._findClosestMirrorHit(origin, dir, mirrors, lastMirrorId);
      const boundaryDist = this._intersectBounds(origin, dir);
      const maxAllowedDist = Math.min(remainingDist, boundaryDist);

      if (!mirrorHit || mirrorHit.t > maxAllowedDist) {
        const endX = origin.x + dir.x * maxAllowedDist;
        const endY = origin.y + dir.y * maxAllowedDist;
        this.segments.push({
          x1: origin.x,
          y1: origin.y,
          x2: endX,
          y2: endY,
          hitType: boundaryDist <= remainingDist ? 'BOUNDARY' : 'MAX_DISTANCE',
          mirrorId: null,
          reflectionIndex: step
        });
        this.totalLength += maxAllowedDist;
        break;
      }

      // Hit a mirror surface within bounds and remaining distance
      const hitX = mirrorHit.x;
      const hitY = mirrorHit.y;
      const dn = dot(dir, mirrorHit.normal);
      const hitsFrontFace = dn < -1e-6;

      this.segments.push({
        x1: origin.x,
        y1: origin.y,
        x2: hitX,
        y2: hitY,
        hitType: hitsFrontFace ? 'MIRROR' : 'MIRROR_BACK',
        mirrorId: mirrorHit.mirror.id,
        reflectionIndex: step
      });
      this.totalLength += mirrorHit.t;
      remainingDist -= mirrorHit.t;

      // Stop if beam hits armored backing or bounce limit has been reached
      if (!hitsFrontFace || this.reflectionCount >= this.maxReflections) {
        this.reflectionPoints.push({
          x: hitX,
          y: hitY,
          mirrorId: mirrorHit.mirror.id,
          normal: mirrorHit.normal,
          reflected: false
        });
        break;
      }

      // Reflect using exact vector reflection r = d - 2 * dot(d, n) * n
      const reflectedDir = reflectDirection(dir, mirrorHit.normal);
      this.reflectionPoints.push({
        x: hitX,
        y: hitY,
        mirrorId: mirrorHit.mirror.id,
        normal: mirrorHit.normal,
        reflected: true
      });
      this.reflectionCount += 1;

      // Advance slightly along reflected ray and exclude the struck mirror on next immediate step
      origin = {
        x: hitX + reflectedDir.x * 0.05,
        y: hitY + reflectedDir.y * 0.05
      };
      dir = reflectedDir;
      lastMirrorId = mirrorHit.mirror.id;
    }

    return this.segments;
  }

  _findClosestMirrorHit(origin, dir, mirrors, ignoreMirrorId) {
    let bestHit = null;

    for (const mirror of mirrors) {
      if (!mirror || !mirror.active || mirror.id === ignoreMirrorId) {
        continue;
      }

      const angle = mirror.currentAngle !== undefined
        ? mirror.currentAngle
        : degToRad(mirror.currentAngleDeg ?? 0);

      // MirrorRenderer places reflective face along local +X normal and surface along local Y
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      const tx = -ny;
      const ty = nx;
      const halfLen = (mirror.radius ?? 48) * 0.68;

      const ax = mirror.x - tx * halfLen;
      const ay = mirror.y - ty * halfLen;
      const bx = mirror.x + tx * halfLen;
      const by = mirror.y + ty * halfLen;

      const hit = this._intersectRaySegment(origin, dir, ax, ay, bx, by);
      if (hit && hit.t > EPSILON && (!bestHit || hit.t < bestHit.t)) {
        bestHit = {
          ...hit,
          mirror,
          normal: { x: nx, y: ny }
        };
      }
    }

    return bestHit;
  }

  _intersectRaySegment(origin, dir, ax, ay, bx, by) {
    const sx = bx - ax;
    const sy = by - ay;
    const denom = dir.x * sy - dir.y * sx;
    if (Math.abs(denom) <= 1e-8) {
      return null;
    }

    const qpx = ax - origin.x;
    const qpy = ay - origin.y;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dir.y - qpy * dir.x) / denom;

    if (t > EPSILON && u >= 0 && u <= 1) {
      return {
        t,
        u,
        x: origin.x + dir.x * t,
        y: origin.y + dir.y * t
      };
    }
    return null;
  }

  _intersectBounds(origin, dir) {
    const { minX, minY, maxX, maxY } = this.bounds;
    let minT = Infinity;

    if (dir.x > 1e-8) minT = Math.min(minT, (maxX - origin.x) / dir.x);
    else if (dir.x < -1e-8) minT = Math.min(minT, (minX - origin.x) / dir.x);

    if (dir.y > 1e-8) minT = Math.min(minT, (maxY - origin.y) / dir.y);
    else if (dir.y < -1e-8) minT = Math.min(minT, (minY - origin.y) / dir.y);

    return Math.max(0, minT);
  }

  /** Return shallow copies of active beam segments. */
  getBeamSegments() {
    return this.segments.map((seg) => ({ ...seg }));
  }

  /** Return complete read-only snapshot of beam state. */
  getBeamState() {
    return {
      enabled: this.enabled,
      emitter: {
        x: this.emitter.x,
        y: this.emitter.y,
        direction: { ...this.emitter.direction },
        active: this.emitter.active
      },
      segments: this.getBeamSegments(),
      reflectionPoints: this.reflectionPoints.map((pt) => ({
        ...pt,
        normal: { ...pt.normal }
      })),
      reflectionCount: this.reflectionCount,
      totalLength: this.totalLength,
      maxReflections: this.maxReflections,
      maxDistance: this.maxDistance
    };
  }

  /** Reset emitter configuration and clear active beam segments. */
  reset() {
    this.emitter.x = this._initialEmitter.x;
    this.emitter.y = this._initialEmitter.y;
    this.emitter.direction = { ...this._initialEmitter.direction };
    this.emitter.active = this._initialEmitter.active;

    this.enabled = false;
    this.segments = [];
    this.reflectionPoints = [];
    this.reflectionCount = 0;
    this.totalLength = 0;
  }

  /**
   * Level 1 beam emitter positioned in the upper-right foundry bay (1185, 165),
   * aiming SW (-1, +1) directly toward Mirror M1 (1035, 315).
   * @returns {BeamSystem}
   */
  static createLevel1Default() {
    return new BeamSystem({
      emitter: {
        x: 1185,
        y: 165,
        direction: { x: -1, y: 1 },
        active: true
      },
      maxReflections: 8,
      maxDistance: 1800
    });
  }
}
