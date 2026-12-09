/**
 * Shared math, angular normalization, and 2D geometric utilities
 * supporting the 1280x720 coordinate space and future rotor/mirror mechanics.
 */

export const TAU = Math.PI * 2;
export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

/** Clamp value within [min, max]. */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Linear interpolation between a and b by t in [0, 1]. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Normalize an angle in radians into [0, 2π). */
export function normalizeAngle(rad) {
  const mod = rad % TAU;
  return mod < 0 ? mod + TAU : mod;
}

/** Shortest signed angular difference (target - current) in [-π, π]. */
export function angleDiff(current, target) {
  let diff = normalizeAngle(target) - normalizeAngle(current);
  if (diff > Math.PI) diff -= TAU;
  if (diff < -Math.PI) diff += TAU;
  return diff;
}

/** Convert degrees to radians. */
export function degToRad(deg) {
  return deg * DEG_TO_RAD;
}

/** Convert radians to degrees. */
export function radToDeg(rad) {
  return rad * RAD_TO_DEG;
}

/**
 * Determine if testAngle lies within the clockwise arc [startAngle, endAngle].
 */
export function isAngleInArc(testAngle, startAngle, endAngle) {
  const t = normalizeAngle(testAngle);
  const s = normalizeAngle(startAngle);
  const e = normalizeAngle(endAngle);
  if (s <= e) {
    return t >= s && t <= e;
  }
  return t >= s || t <= e;
}

/** Check whether point (px, py) falls inside a circle. */
export function pointInCircle(px, py, cx, cy, radius) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= radius * radius;
}

/** Check whether point (px, py) falls inside an axis-aligned rectangle. */
export function pointInRect(px, py, rx, ry, rw, rh) {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}
