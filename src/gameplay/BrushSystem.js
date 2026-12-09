import { degToRad, normalizeAngle, pointInCircle } from '../core/MathUtils.js';
import { SegmentTypes } from './CommutatorRotor.js';

export const BrushContactStatus = Object.freeze({
  NONE: 'NONE',
  POSITIVE: 'POSITIVE',
  NEGATIVE: 'NEGATIVE',
  DEAD_GAP: 'DEAD_GAP',
  COOLING_VENT: 'COOLING_VENT'
});

const SEGMENT_TO_CONTACT_STATUS = Object.freeze({
  [SegmentTypes.CONDUCTIVE_POS]: BrushContactStatus.POSITIVE,
  [SegmentTypes.CONDUCTIVE_NEG]: BrushContactStatus.NEGATIVE,
  [SegmentTypes.DEAD_GAP]: BrushContactStatus.DEAD_GAP,
  [SegmentTypes.COOLING_VENT]: BrushContactStatus.COOLING_VENT
});

/**
 * Manages brush contact stations around a commutator rotor, handling
 * engage/lift state transitions and delegating segment lookup to the rotor.
 */
export class BrushSystem {
  /**
   * @param {Array<Object>} [brushConfigs=[]]
   */
  constructor(brushConfigs = []) {
    this._brushes = brushConfigs.map((cfg, index) => {
      const engaged = cfg.engaged !== undefined ? Boolean(cfg.engaged) : true;
      const stationAngle = normalizeAngle(cfg.stationAngle ?? 0);
      return {
        id: cfg.id ?? `brush-${index + 1}`,
        label: cfg.label ?? `B${index + 1}`,
        stationAngle,
        active: cfg.active !== undefined ? Boolean(cfg.active) : true,
        engaged,
        initialEngaged: engaged,
        liftProgress: engaged ? 0 : 1,
        inContact: false,
        contactStatus: BrushContactStatus.NONE,
        currentSegmentId: null,
        currentSegmentType: null,
        contactX: 0,
        contactY: 0,
        mountX: 0,
        mountY: 0
      };
    });

    /** @type {Map<string, Object>} */
    this._brushMap = new Map(this._brushes.map((b) => [b.id, b]));
  }

  /**
   * Engage a brush so it presses onto the commutator ring.
   * @param {string} id
   * @returns {boolean} True if brush exists and is active
   */
  engageBrush(id) {
    const brush = this._brushMap.get(id);
    if (!brush || !brush.active) return false;
    brush.engaged = true;
    return true;
  }

  /**
   * Lift a brush off the commutator ring and clear active contact immediately.
   * @param {string} id
   * @returns {boolean} True if brush exists
   */
  liftBrush(id) {
    const brush = this._brushMap.get(id);
    if (!brush) return false;
    brush.engaged = false;
    this._clearContact(brush);
    return true;
  }

  /**
   * Toggle a brush between engaged and lifted states.
   * @param {string} id
   * @returns {boolean | null} New engaged state, or null if unavailable
   */
  toggleBrush(id) {
    const brush = this._brushMap.get(id);
    if (!brush || !brush.active) return null;
    if (brush.engaged) {
      this.liftBrush(id);
    } else {
      this.engageBrush(id);
    }
    return brush.engaged;
  }

  /**
   * Update all brush kinematics and detect commutator segment contact.
   * @param {import('./CommutatorRotor.js').CommutatorRotor | null} rotor
   * @param {number} [dt=0] Fixed simulation delta time in seconds
   */
  update(rotor, dt = 0) {
    const animSpeed = 12;

    for (const brush of this._brushes) {
      // Smooth mechanical arm retract/engage interpolation
      const targetLift = brush.engaged ? 0 : 1;
      if (dt > 0) {
        const step = Math.min(1, dt * animSpeed);
        brush.liftProgress += (targetLift - brush.liftProgress) * step;
        if (Math.abs(targetLift - brush.liftProgress) < 0.005) {
          brush.liftProgress = targetLift;
        }
      } else {
        brush.liftProgress = targetLift;
      }

      if (!rotor) {
        this._clearContact(brush);
        continue;
      }

      // Compute world-space geometry aligned to the rotor center
      const worldAngle = normalizeAngle(brush.stationAngle);
      const trackRadius = rotor.radius * 0.74;
      const mountRadius = rotor.radius + 36;
      const cos = Math.cos(worldAngle);
      const sin = Math.sin(worldAngle);

      brush.contactX = rotor.x + cos * trackRadius;
      brush.contactY = rotor.y + sin * trackRadius;
      brush.mountX = rotor.x + cos * mountRadius;
      brush.mountY = rotor.y + sin * mountRadius;

      // Lifted or inactive brushes must not make contact
      if (!brush.active || !brush.engaged) {
        this._clearContact(brush);
        continue;
      }

      // Reuse rotor's segment lookup (handles [0, 2π) wrap-around consistently)
      const segment = rotor.getSegmentAtWorldAngle(worldAngle);
      if (!segment) {
        this._clearContact(brush);
        continue;
      }

      brush.inContact = true;
      brush.currentSegmentId = segment.id;
      brush.currentSegmentType = segment.type;
      brush.contactStatus = SEGMENT_TO_CONTACT_STATUS[segment.type] ?? BrushContactStatus.NONE;
    }
  }

  _clearContact(brush) {
    brush.inContact = false;
    brush.currentSegmentId = null;
    brush.currentSegmentType = null;
    brush.contactStatus = BrushContactStatus.NONE;
  }

  /**
   * Return a shallow snapshot of a single brush's state.
   * @param {string} id
   */
  getBrushState(id) {
    const brush = this._brushMap.get(id);
    return brush ? { ...brush } : null;
  }

  /** Return shallow snapshots of all brushes. */
  getAllBrushes() {
    return this._brushes.map((b) => ({ ...b }));
  }

  /**
   * Hit-test a logical (1280x720) pointer position against brush mounts and arms.
   * @param {number} px
   * @param {number} py
   * @param {number} [hitRadius=34]
   */
  getBrushAtPoint(px, py, hitRadius = 34) {
    for (const brush of this._brushes) {
      if (!brush.active) continue;
      // Check both outer mount housing and midpoint of arm/contact shoe
      const midX = (brush.mountX + brush.contactX) * 0.5;
      const midY = (brush.mountY + brush.contactY) * 0.5;
      if (
        pointInCircle(px, py, brush.mountX, brush.mountY, hitRadius) ||
        pointInCircle(px, py, midX, midY, hitRadius * 0.85) ||
        pointInCircle(px, py, brush.contactX, brush.contactY, hitRadius * 0.7)
      ) {
        return { ...brush };
      }
    }
    return null;
  }

  /** Reset all brushes to initial configuration (for instant restart). */
  reset() {
    for (const brush of this._brushes) {
      brush.engaged = brush.initialEngaged;
      brush.liftProgress = brush.initialEngaged ? 0 : 1;
      this._clearContact(brush);
    }
  }

  /**
   * Level 1 configuration: two brushes mounted on the upper-left (220°)
   * and upper-right (320°) flanks of the central commutator rotor.
   * @param {import('./CommutatorRotor.js').CommutatorRotor | null} [rotor=null]
   * @returns {BrushSystem}
   */
  static createLevel1Default(rotor = null) {
    const system = new BrushSystem([
      {
        id: 'brush-1',
        label: 'B1',
        stationAngle: degToRad(220),
        active: true,
        engaged: true
      },
      {
        id: 'brush-2',
        label: 'B2',
        stationAngle: degToRad(320),
        active: true,
        engaged: true
      }
    ]);
    if (rotor) {
      system.update(rotor, 0);
    }
    return system;
  }
}
