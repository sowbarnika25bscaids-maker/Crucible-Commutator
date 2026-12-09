import { TAU, angleDiff, degToRad, isAngleInArc, normalizeAngle } from '../core/MathUtils.js';

export const SegmentTypes = Object.freeze({
  CONDUCTIVE_POS: 'CONDUCTIVE_POS',
  CONDUCTIVE_NEG: 'CONDUCTIVE_NEG',
  DEAD_GAP: 'DEAD_GAP',
  COOLING_VENT: 'COOLING_VENT'
});

export const RotationDirection = Object.freeze({
  CLOCKWISE: 1,
  COUNTERCLOCKWISE: -1
});

const SEGMENT_VISUAL_DEFAULTS = Object.freeze({
  [SegmentTypes.CONDUCTIVE_POS]: Object.freeze({
    primaryColor: '#e09f3e',
    secondaryColor: '#9e6223',
    glowColor: 'rgba(255, 159, 28, 0.35)',
    strokeColor: '#ffd089',
    label: '+',
    pattern: 'solid'
  }),
  [SegmentTypes.CONDUCTIVE_NEG]: Object.freeze({
    primaryColor: '#2d8da8',
    secondaryColor: '#1a4c5e',
    glowColor: 'rgba(56, 232, 255, 0.32)',
    strokeColor: '#7befff',
    label: '−',
    pattern: 'solid'
  }),
  [SegmentTypes.DEAD_GAP]: Object.freeze({
    primaryColor: '#11151d',
    secondaryColor: '#090b10',
    glowColor: 'rgba(0, 0, 0, 0)',
    strokeColor: '#2b3444',
    label: '',
    pattern: 'insulated'
  }),
  [SegmentTypes.COOLING_VENT]: Object.freeze({
    primaryColor: '#222a36',
    secondaryColor: '#131820',
    glowColor: 'rgba(255, 107, 26, 0.25)',
    strokeColor: '#ff7a29',
    label: '',
    pattern: 'louver'
  })
});

/**
 * Reusable commutator rotor simulation entity.
 * Manages continuous delta-time rotation, normalized [0, 2π) orientation,
 * direction control, and segmented commutator tracks.
 */
export class CommutatorRotor {
  /**
   * @param {Object} config
   * @param {number} config.x Center X in 1280x720 logical coordinates
   * @param {number} config.y Center Y in 1280x720 logical coordinates
   * @param {number} config.radius Outer rotor radius in logical pixels
   * @param {number} [config.angle=0] Initial rotation angle in radians
   * @param {number} [config.angularVelocity=0.75] Rotation speed magnitude in rad/s
   * @param {number} [config.direction=RotationDirection.CLOCKWISE] 1 (CW) or -1 (CCW)
   * @param {boolean} [config.active=true] Whether the rotor actively spins
   * @param {Array<Object>} [config.segments=[]] Segment definitions around [0, 2π)
   */
  constructor({
    x,
    y,
    radius,
    angle = 0,
    angularVelocity = 0.75,
    direction = RotationDirection.CLOCKWISE,
    active = true,
    segments = []
  }) {
    this.x = x;
    this.y = y;
    this.radius = radius;

    this.initialAngle = normalizeAngle(angle);
    this.angle = this.initialAngle;
    this.previousAngle = this.initialAngle;

    this.angularVelocity = Math.max(0, Number(angularVelocity) || 0);
    this.direction = direction < 0
      ? RotationDirection.COUNTERCLOCKWISE
      : RotationDirection.CLOCKWISE;
    this.active = Boolean(active);

    this.segments = this._normalizeSegments(segments);
    this.conductiveSegmentCount = this.segments.filter(
      (seg) => seg.type === SegmentTypes.CONDUCTIVE_POS || seg.type === SegmentTypes.CONDUCTIVE_NEG
    ).length;
  }

  _normalizeSegments(rawSegments) {
    return rawSegments.map((seg, index) => {
      const type = Object.values(SegmentTypes).includes(seg.type)
        ? seg.type
        : SegmentTypes.DEAD_GAP;
      const defaults = SEGMENT_VISUAL_DEFAULTS[type];

      return {
        id: seg.id ?? `seg-${index}`,
        type,
        startAngle: normalizeAngle(seg.startAngle),
        endAngle: seg.endAngle === TAU ? TAU : normalizeAngle(seg.endAngle),
        visual: {
          ...defaults,
          ...(seg.visual ?? {})
        }
      };
    });
  }

  /**
   * Advance rotor orientation using fixed simulation delta time (seconds).
   * Keeps rotation speed independent of display refresh rate.
   * @param {number} dt Delta time in seconds
   */
  update(dt) {
    this.previousAngle = this.angle;
    if (!this.active || dt <= 0 || this.angularVelocity === 0) {
      return;
    }

    const deltaAngle = this.angularVelocity * this.direction * dt;
    this.angle = normalizeAngle(this.angle + deltaAngle);
  }

  /**
   * Return smoothly interpolated angle in [0, 2π) for rendering between fixed ticks.
   * @param {number} alpha Interpolation factor in [0, 1]
   */
  getInterpolatedAngle(alpha = 0) {
    if (!this.active || alpha <= 0) {
      return this.angle;
    }
    const step = angleDiff(this.previousAngle, this.angle);
    return normalizeAngle(this.previousAngle + step * alpha);
  }

  /**
   * Compute a segment's current world-space [startAngle, endAngle] rotated by rotor angle.
   * @param {Object} segment
   * @param {number} [rotorAngle=this.angle]
   */
  getWorldSegmentAngles(segment, rotorAngle = this.angle) {
    return {
      startAngle: normalizeAngle(segment.startAngle + rotorAngle),
      endAngle: normalizeAngle(segment.endAngle + rotorAngle)
    };
  }

  /**
   * Find the segment located at a world-space angle around the rotor center.
   * @param {number} worldAngle Angle in radians
   */
  getSegmentAtWorldAngle(worldAngle) {
    const localAngle = normalizeAngle(worldAngle - this.angle);
    for (const seg of this.segments) {
      if (seg.endAngle >= TAU) {
        if (localAngle >= seg.startAngle) return seg;
        continue;
      }
      if (isAngleInArc(localAngle, seg.startAngle, seg.endAngle)) {
        return seg;
      }
    }
    return null;
  }

  /** Set rotation direction (1 for clockwise, -1 for counterclockwise). */
  setDirection(direction) {
    this.direction = direction < 0
      ? RotationDirection.COUNTERCLOCKWISE
      : RotationDirection.CLOCKWISE;
  }

  /** Reverse current rotation direction. */
  reverseDirection() {
    this.direction = this.direction === RotationDirection.CLOCKWISE
      ? RotationDirection.COUNTERCLOCKWISE
      : RotationDirection.CLOCKWISE;
  }

  /** Update rotation speed magnitude in radians per second. */
  setAngularVelocity(radPerSec) {
    this.angularVelocity = Math.max(0, Number(radPerSec) || 0);
  }

  /** Enable or pause rotor spin. */
  setActive(active) {
    this.active = Boolean(active);
  }

  /** Reset orientation cleanly to initial angle (for instant level restart). */
  reset(angle = this.initialAngle) {
    const normalized = normalizeAngle(angle);
    this.angle = normalized;
    this.previousAngle = normalized;
  }

  /**
   * Temporary Level 1 rotor configuration (Hall 01 — Crucible Bay Alpha).
   * Spans all 4 segment types cleanly around the 360-degree circumference.
   * @param {number} [x=640]
   * @param {number} [y=374]
   * @returns {CommutatorRotor}
   */
  static createLevel1Default(x = 640, y = 374) {
    const layout = [
      { id: 'h1-pos-a', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 0, endDeg: 65 },
      { id: 'h1-gap-a', type: SegmentTypes.DEAD_GAP, startDeg: 65, endDeg: 90 },
      { id: 'h1-neg-a', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 90, endDeg: 155 },
      { id: 'h1-vent-a', type: SegmentTypes.COOLING_VENT, startDeg: 155, endDeg: 180 },
      { id: 'h1-pos-b', type: SegmentTypes.CONDUCTIVE_POS, startDeg: 180, endDeg: 245 },
      { id: 'h1-gap-b', type: SegmentTypes.DEAD_GAP, startDeg: 245, endDeg: 270 },
      { id: 'h1-neg-b', type: SegmentTypes.CONDUCTIVE_NEG, startDeg: 270, endDeg: 335 },
      { id: 'h1-vent-b', type: SegmentTypes.COOLING_VENT, startDeg: 335, endDeg: 360 }
    ];

    const segments = layout.map((item) => ({
      id: item.id,
      type: item.type,
      startAngle: degToRad(item.startDeg),
      endAngle: item.endDeg === 360 ? TAU : degToRad(item.endDeg)
    }));

    return new CommutatorRotor({
      x,
      y,
      radius: 174,
      angle: 0,
      angularVelocity: 0.78,
      direction: RotationDirection.CLOCKWISE,
      active: true,
      segments
    });
  }
}
