import {
  clamp,
  pointInCircle as mathPointInCircle,
  pointInRect as mathPointInRect,
  segmentIntersectsCircle as mathSegmentIntersectsCircle
} from '../core/MathUtils.js';

export const CollisionTypes = Object.freeze({
  CIRCLE_CIRCLE: 'CIRCLE_CIRCLE',
  RECT_RECT: 'RECT_RECT',
  CIRCLE_RECT: 'CIRCLE_RECT',
  SEGMENT_CIRCLE: 'SEGMENT_CIRCLE',
  POINT_CIRCLE: 'POINT_CIRCLE',
  POINT_RECT: 'POINT_RECT'
});

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeCircle(c) {
  if (!c || typeof c !== 'object') return null;
  const x = isFiniteNum(c.x) ? c.x : (isFiniteNum(c.cx) ? c.cx : NaN);
  const y = isFiniteNum(c.y) ? c.y : (isFiniteNum(c.cy) ? c.cy : NaN);
  const radius = isFiniteNum(c.radius) ? c.radius : (isFiniteNum(c.r) ? c.r : NaN);
  if (!isFiniteNum(x) || !isFiniteNum(y) || !isFiniteNum(radius) || radius <= 0) {
    return null;
  }
  return { x, y, radius };
}

function normalizeRect(r) {
  if (!r || typeof r !== 'object') return null;
  const x = r.x;
  const y = r.y;
  const width = isFiniteNum(r.width) ? r.width : r.w;
  const height = isFiniteNum(r.height) ? r.height : r.h;
  if (!isFiniteNum(x) || !isFiniteNum(y) || !isFiniteNum(width) || !isFiniteNum(height)) {
    return null;
  }
  if (width <= 0 || height <= 0) {
    return null;
  }
  return { x, y, width, height };
}

function normalizePoint(p) {
  if (!p || typeof p !== 'object') return null;
  if (!isFiniteNum(p.x) || !isFiniteNum(p.y)) return null;
  return { x: p.x, y: p.y };
}

function normalizeSegment(s) {
  if (!s || typeof s !== 'object') return null;
  if (!isFiniteNum(s.x1) || !isFiniteNum(s.y1) || !isFiniteNum(s.x2) || !isFiniteNum(s.y2)) {
    return null;
  }
  return { x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 };
}

function isObjectActive(obj) {
  return Boolean(obj && obj.active !== false);
}

function isSameEntity(a, b) {
  if (a === b) return true;
  if (a.id !== undefined && a.id !== null && b.id !== undefined && b.id !== null) {
    return a.id === b.id;
  }
  return false;
}

/**
 * Reusable 2D collision detection system operating in 1280x720 logical coordinates.
 * Edge-touching is treated consistently as intersecting/contained (inclusive <=).
 * Zero-size, negative, non-finite, or inactive shapes safely evaluate to false.
 */
export class CollisionSystem {
  constructor() {
    this._lastCollisions = [];
  }

  circleCircle(circleA, circleB) {
    return this.circleIntersectsCircle(circleA, circleB);
  }

  rectRect(rectA, rectB) {
    return this.rectIntersectsRect(rectA, rectB);
  }

  circleRect(circle, rect) {
    return this.circleIntersectsRect(circle, rect);
  }

  rectangleRectangle(rectA, rectB) {
    return this.rectIntersectsRect(rectA, rectB);
  }

  circleRectangle(circle, rect) {
    return this.circleIntersectsRect(circle, rect);
  }

  lineSegmentCircle(segment, circle) {
    return this.segmentIntersectsCircle(segment, circle);
  }

  detectPair(objA, objB) {
    return this.checkPair(objA, objB);
  }

  detectCollisions(objects = []) {
    return this.detectAll(objects);
  }

  /** Circle-circle overlap test (inclusive edge-touching). */
  circleIntersectsCircle(circleA, circleB) {
    const a = normalizeCircle(circleA);
    const b = normalizeCircle(circleB);
    if (!a || !b) return false;

    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const radiusSum = a.radius + b.radius;
    return dx * dx + dy * dy <= radiusSum * radiusSum;
  }

  /** Axis-aligned rectangle-rectangle overlap test (inclusive edge-touching). */
  rectIntersectsRect(rectA, rectB) {
    const a = normalizeRect(rectA);
    const b = normalizeRect(rectB);
    if (!a || !b) return false;

    return (
      a.x <= b.x + b.width &&
      a.x + a.width >= b.x &&
      a.y <= b.y + b.height &&
      a.y + a.height >= b.y
    );
  }

  /** Circle vs axis-aligned rectangle overlap test (inclusive edge-touching). */
  circleIntersectsRect(circle, rect) {
    const c = normalizeCircle(circle);
    const r = normalizeRect(rect);
    if (!c || !r) return false;

    const closestX = clamp(c.x, r.x, r.x + r.width);
    const closestY = clamp(c.y, r.y, r.y + r.height);
    const dx = c.x - closestX;
    const dy = c.y - closestY;
    return dx * dx + dy * dy <= c.radius * c.radius;
  }

  /** Point containment inside a circle (reuses MathUtils.pointInCircle with validation). */
  pointInCircle(px, py, circle) {
    if (!isFiniteNum(px) || !isFiniteNum(py)) return false;
    const c = normalizeCircle(circle);
    if (!c) return false;
    return mathPointInCircle(px, py, c.x, c.y, c.radius);
  }

  /** Point containment inside an axis-aligned rectangle (reuses MathUtils.pointInRect with validation). */
  pointInRect(px, py, rect) {
    if (!isFiniteNum(px) || !isFiniteNum(py)) return false;
    const r = normalizeRect(rect);
    if (!r) return false;
    return mathPointInRect(px, py, r.x, r.y, r.width, r.height);
  }

  /** Line-segment vs circle intersection (reuses MathUtils.segmentIntersectsCircle with validation). */
  segmentIntersectsCircle(segment, circle) {
    const seg = normalizeSegment(segment);
    const c = normalizeCircle(circle);
    if (!seg || !c) return false;
    return mathSegmentIntersectsCircle(seg.x1, seg.y1, seg.x2, seg.y2, c.x, c.y, c.radius);
  }

  /**
   * Extract validated read-only shape descriptor from a geometry object or game snapshot.
   * Never mutates the input object.
   * @param {Object} obj
   */
  extractShape(obj) {
    if (!isObjectActive(obj)) return null;

    if (obj.shape === 'point') {
      const point = normalizePoint(obj);
      return point ? { kind: 'point', geom: point } : null;
    }

    if (obj.shape === 'rect') {
      const rect = normalizeRect(obj);
      return rect ? { kind: 'rect', geom: rect } : null;
    }

    if (obj.shape === 'circle') {
      const circle = normalizeCircle(obj);
      return circle ? { kind: 'circle', geom: circle } : null;
    }

    if (obj.shape === 'segment' || (isFiniteNum(obj.x1) && isFiniteNum(obj.y1))) {
      const seg = normalizeSegment(obj);
      return seg ? { kind: 'segment', geom: seg } : null;
    }

    const circle = normalizeCircle(obj);
    if (circle) {
      return { kind: 'circle', geom: circle };
    }

    const rect = normalizeRect(obj);
    if (rect) {
      return { kind: 'rect', geom: rect };
    }

    return null;
  }

  /**
   * Check collision between two supported objects or geometry descriptors.
   * Returns { collided: true, type, idA, idB } or null.
   */
  checkPair(objA, objB) {
    if (!objA || !objB || isSameEntity(objA, objB)) {
      return null;
    }

    const shapeA = this.extractShape(objA);
    const shapeB = this.extractShape(objB);
    if (!shapeA || !shapeB) {
      return null;
    }

    let type = null;
    let collided = false;

    if (shapeA.kind === 'circle' && shapeB.kind === 'circle') {
      type = CollisionTypes.CIRCLE_CIRCLE;
      collided = this.circleIntersectsCircle(shapeA.geom, shapeB.geom);
    } else if (shapeA.kind === 'rect' && shapeB.kind === 'rect') {
      type = CollisionTypes.RECT_RECT;
      collided = this.rectIntersectsRect(shapeA.geom, shapeB.geom);
    } else if (shapeA.kind === 'circle' && shapeB.kind === 'rect') {
      type = CollisionTypes.CIRCLE_RECT;
      collided = this.circleIntersectsRect(shapeA.geom, shapeB.geom);
    } else if (shapeA.kind === 'rect' && shapeB.kind === 'circle') {
      type = CollisionTypes.CIRCLE_RECT;
      collided = this.circleIntersectsRect(shapeB.geom, shapeA.geom);
    } else if (shapeA.kind === 'point' && shapeB.kind === 'circle') {
      type = CollisionTypes.POINT_CIRCLE;
      collided = this.pointInCircle(shapeA.geom.x, shapeA.geom.y, shapeB.geom);
    } else if (shapeA.kind === 'circle' && shapeB.kind === 'point') {
      type = CollisionTypes.POINT_CIRCLE;
      collided = this.pointInCircle(shapeB.geom.x, shapeB.geom.y, shapeA.geom);
    } else if (shapeA.kind === 'point' && shapeB.kind === 'rect') {
      type = CollisionTypes.POINT_RECT;
      collided = this.pointInRect(shapeA.geom.x, shapeA.geom.y, shapeB.geom);
    } else if (shapeA.kind === 'rect' && shapeB.kind === 'point') {
      type = CollisionTypes.POINT_RECT;
      collided = this.pointInRect(shapeB.geom.x, shapeB.geom.y, shapeA.geom);
    } else if (shapeA.kind === 'segment' && shapeB.kind === 'circle') {
      type = CollisionTypes.SEGMENT_CIRCLE;
      collided = this.segmentIntersectsCircle(shapeA.geom, shapeB.geom);
    } else if (shapeA.kind === 'circle' && shapeB.kind === 'segment') {
      type = CollisionTypes.SEGMENT_CIRCLE;
      collided = this.segmentIntersectsCircle(shapeB.geom, shapeA.geom);
    }

    if (!collided || !type) {
      return null;
    }

    return {
      collided: true,
      type,
      idA: objA.id ?? null,
      idB: objB.id ?? null
    };
  }

  /**
   * Evaluate all unique unordered pairs within an object list.
   * Skips inactive, invalid, and self-paired entries.
   * @param {Array<Object>} [objects=[]]
   */
  detectAll(objects = []) {
    const results = [];
    for (let i = 0; i < objects.length; i += 1) {
      for (let j = i + 1; j < objects.length; j += 1) {
        const hit = this.checkPair(objects[i], objects[j]);
        if (hit) {
          results.push(hit);
        }
      }
    }
    return results;
  }

  /**
   * Evaluate collisions between two object groups (e.g. beam segments vs hazards).
   * @param {Array<Object>} [groupA=[]]
   * @param {Array<Object>} [groupB=[]]
   */
  queryBetween(groupA = [], groupB = []) {
    const results = [];
    for (const a of groupA) {
      for (const b of groupB) {
        const hit = this.checkPair(a, b);
        if (hit) {
          results.push(hit);
        }
      }
    }
    return results;
  }

  /**
   * Non-mutating read-only collision pass across live gameplay snapshots.
   * Does not trigger damage, scoring, heating, or state transitions.
   */
  detectGameplayCollisions({
    rotor = null,
    brushes = null,
    mirrors = null,
    switches = null,
    slagItems = null,
    beamState = null
  } = {}) {
    const entities = [];

    if (rotor && rotor.active !== false) {
      entities.push({
        id: 'rotor-main',
        shape: 'circle',
        x: rotor.x,
        y: rotor.y,
        radius: rotor.radius,
        active: true
      });
    }

    for (const brush of brushes ?? []) {
      if (!brush.active || !brush.engaged) continue;
      entities.push({
        id: brush.id,
        shape: 'circle',
        x: brush.contactX,
        y: brush.contactY,
        radius: 12,
        active: true
      });
    }

    for (const mirror of mirrors ?? []) {
      if (!mirror.active) continue;
      entities.push({
        id: mirror.id,
        shape: 'circle',
        x: mirror.x,
        y: mirror.y,
        radius: mirror.radius,
        active: true
      });
    }

    for (const sw of switches ?? []) {
      if (!sw.active) continue;
      entities.push({
        id: sw.id,
        shape: 'circle',
        x: sw.x,
        y: sw.y,
        radius: sw.radius,
        active: true
      });
    }

    for (const slag of slagItems ?? []) {
      if (!slag.active) continue;
      entities.push({
        id: slag.id,
        shape: 'circle',
        x: slag.x,
        y: slag.y,
        radius: slag.radius,
        active: true
      });
    }

    const collisions = this.detectAll(entities);

    if (beamState && beamState.enabled && Array.isArray(beamState.segments)) {
      const beamSegments = beamState.segments.map((seg, idx) => ({
        id: `beam-seg-${idx}`,
        shape: 'segment',
        x1: seg.x1,
        y1: seg.y1,
        x2: seg.x2,
        y2: seg.y2,
        active: true
      }));
      const beamHits = this.queryBetween(beamSegments, entities);
      collisions.push(...beamHits);
    }

    this._lastCollisions = collisions;
    return collisions.map((c) => ({ ...c }));
  }

  /** Return shallow copy of most recent collision pass results. */
  getLastCollisions() {
    return this._lastCollisions.map((c) => ({ ...c }));
  }

  /** Clear recorded collision results (for restart/exit). */
  reset() {
    this._lastCollisions = [];
  }
}

export function circleIntersectsCircle(circleA, circleB) {
  return new CollisionSystem().circleIntersectsCircle(circleA, circleB);
}

export function rectIntersectsRect(rectA, rectB) {
  return new CollisionSystem().rectIntersectsRect(rectA, rectB);
}

export function circleIntersectsRect(circle, rect) {
  return new CollisionSystem().circleIntersectsRect(circle, rect);
}

export function pointInCircle(px, py, circle) {
  return new CollisionSystem().pointInCircle(px, py, circle);
}

export function pointInRect(px, py, rect) {
  return new CollisionSystem().pointInRect(px, py, rect);
}

export function segmentIntersectsCircle(segment, circle) {
  return new CollisionSystem().segmentIntersectsCircle(segment, circle);
}

export function lineSegmentIntersectsCircle(segment, circle) {
  return new CollisionSystem().segmentIntersectsCircle(segment, circle);
}
