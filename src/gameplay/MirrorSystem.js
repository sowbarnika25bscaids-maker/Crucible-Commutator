import { degToRad, pointInCircle } from '../core/MathUtils.js';

export const MIRROR_STEP_DEG = 45;
export const MIRROR_STEP_COUNT = 8;
export const VALID_ORIENTATIONS_DEG = Object.freeze([0, 45, 90, 135, 180, 225, 270, 315]);

function normalizeStepIndex(step) {
  return ((Math.round(step) % MIRROR_STEP_COUNT) + MIRROR_STEP_COUNT) % MIRROR_STEP_COUNT;
}

function easeOutCubic(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

/**
 * Reusable Mirror Panel & Switch System.
 * Each switch activation rotates linked mirror panels clockwise by exactly 45 degrees
 * across 8 discrete orientations (0°–315° wrapping to 0°), while animating smoothly.
 */
export class MirrorSystem {
  /**
   * @param {Object} [config]
   * @param {Array<Object>} [config.mirrors=[]]
   * @param {Array<Object>} [config.switches=[]]
   * @param {number} [config.animationDuration=0.18] Visual transition duration in seconds
   */
  constructor({ mirrors = [], switches = [], animationDuration = 0.18 } = {}) {
    this.animationDuration = Math.max(0.05, Number(animationDuration) || 0.18);

    this._mirrors = mirrors.map((cfg, index) => {
      const initialStep = cfg.initialStep !== undefined
        ? normalizeStepIndex(cfg.initialStep)
        : normalizeStepIndex((cfg.initialAngleDeg ?? 0) / MIRROR_STEP_DEG);
      const initialDeg = initialStep * MIRROR_STEP_DEG;

      return {
        id: cfg.id ?? `mirror-${index + 1}`,
        label: cfg.label ?? `M${index + 1}`,
        x: cfg.x ?? 0,
        y: cfg.y ?? 0,
        radius: cfg.radius ?? 48,
        rotationStepDeg: MIRROR_STEP_DEG,
        initialStep,
        stepIndex: initialStep,
        currentAngleDeg: initialDeg,
        targetAngleDeg: initialDeg,
        currentAngle: degToRad(initialDeg),
        targetAngle: degToRad(initialDeg),
        visualAngleDeg: initialDeg,
        visualAngle: degToRad(initialDeg),
        _animFromDeg: initialDeg,
        _animToDeg: initialDeg,
        _unwrappedVisualDeg: initialDeg,
        animationProgress: 1,
        rotationCount: 0,
        active: cfg.active !== undefined ? Boolean(cfg.active) : true,
        linkedSwitchId: cfg.linkedSwitchId ?? null
      };
    });

    this._switches = switches.map((cfg, index) => ({
      id: cfg.id ?? `switch-${index + 1}`,
      label: cfg.label ?? `SW-${index + 1}`,
      x: cfg.x ?? 0,
      y: cfg.y ?? 0,
      radius: cfg.radius ?? 28,
      active: cfg.active !== undefined ? Boolean(cfg.active) : true,
      activationCount: 0,
      pulseTimer: 0
    }));

    /** @type {Map<string, Object>} */
    this._mirrorMap = new Map(this._mirrors.map((m) => [m.id, m]));
    /** @type {Map<string, Object>} */
    this._switchMap = new Map(this._switches.map((s) => [s.id, s]));
  }

  /**
   * Rotate a mirror clockwise by exactly 45 degrees.
   * Logical orientation updates immediately while visual angle animates smoothly.
   * @param {string} id
   * @returns {Object | null} Updated mirror state snapshot, or null if inactive/missing
   */
  rotateMirror(id) {
    const mirror = this._mirrorMap.get(id);
    if (!mirror || !mirror.active) return null;

    const nextStep = (mirror.stepIndex + 1) % MIRROR_STEP_COUNT;
    const nextDeg = nextStep * MIRROR_STEP_DEG;

    // Keep continuous unwrapped visual target so 315° -> 0° animates +45° clockwise
    const currentVisual = mirror._unwrappedVisualDeg;
    const targetVisual = mirror._animToDeg + MIRROR_STEP_DEG;

    mirror.stepIndex = nextStep;
    mirror.currentAngleDeg = nextDeg;
    mirror.targetAngleDeg = nextDeg;
    mirror.currentAngle = degToRad(nextDeg);
    mirror.targetAngle = degToRad(nextDeg);
    mirror.rotationCount += 1;

    mirror._animFromDeg = currentVisual;
    mirror._animToDeg = targetVisual;
    mirror.animationProgress = 0;

    if (mirror.linkedSwitchId) {
      const sw = this._switchMap.get(mirror.linkedSwitchId);
      if (sw) {
        sw.pulseTimer = 0.4;
      }
    }

    return this._snapshotMirror(mirror);
  }

  /**
   * Toggle a mirror by ID (rotates clockwise by 45 degrees).
   * @param {string} id
   */
  toggleMirror(id) {
    return this.rotateMirror(id);
  }

  /**
   * Activate a mirror switch by ID, rotating all active mirrors linked to it by 45 degrees.
   * @param {string} switchId
   * @returns {Array<Object>} Updated mirror state snapshots
   */
  toggleSwitch(switchId) {
    const sw = this._switchMap.get(switchId);
    if (!sw || !sw.active) return [];

    sw.activationCount += 1;
    sw.pulseTimer = 0.45;

    const updated = [];
    for (const mirror of this._mirrors) {
      if (mirror.linkedSwitchId === switchId && mirror.active) {
        const result = this.rotateMirror(mirror.id);
        if (result) updated.push(result);
      }
    }
    return updated;
  }

  /**
   * Advance smooth visual mirror animations and switch activation feedback.
   * @param {number} dt Fixed simulation delta time in seconds
   */
  update(dt) {
    if (dt <= 0) return;

    for (const mirror of this._mirrors) {
      if (mirror.animationProgress < 1) {
        mirror.animationProgress = Math.min(
          1,
          mirror.animationProgress + dt / this.animationDuration
        );
        const eased = easeOutCubic(mirror.animationProgress);
        const interpDeg = mirror._animFromDeg + (mirror._animToDeg - mirror._animFromDeg) * eased;

        if (mirror.animationProgress >= 1) {
          mirror._animFromDeg = mirror.targetAngleDeg;
          mirror._animToDeg = mirror.targetAngleDeg;
          mirror._unwrappedVisualDeg = mirror.targetAngleDeg;
          mirror.visualAngleDeg = mirror.targetAngleDeg;
        } else {
          mirror._unwrappedVisualDeg = interpDeg;
          mirror.visualAngleDeg = ((interpDeg % 360) + 360) % 360;
        }
        mirror.visualAngle = degToRad(mirror.visualAngleDeg);
      }
    }

    for (const sw of this._switches) {
      if (sw.pulseTimer > 0) {
        sw.pulseTimer = Math.max(0, sw.pulseTimer - dt);
      }
    }
  }

  _snapshotMirror(mirror) {
    return {
      id: mirror.id,
      label: mirror.label,
      x: mirror.x,
      y: mirror.y,
      radius: mirror.radius,
      stepIndex: mirror.stepIndex,
      rotationStepDeg: mirror.rotationStepDeg,
      currentAngleDeg: mirror.currentAngleDeg,
      targetAngleDeg: mirror.targetAngleDeg,
      currentAngle: mirror.currentAngle,
      targetAngle: mirror.targetAngle,
      visualAngleDeg: mirror.visualAngleDeg,
      visualAngle: mirror.visualAngle,
      rotationCount: mirror.rotationCount,
      active: mirror.active,
      linkedSwitchId: mirror.linkedSwitchId,
      animationProgress: mirror.animationProgress
    };
  }

  /** Return snapshot of a single mirror by ID. */
  getMirrorState(id) {
    const mirror = this._mirrorMap.get(id);
    return mirror ? this._snapshotMirror(mirror) : null;
  }

  /** Return snapshots of all mirrors. */
  getAllMirrors() {
    return this._mirrors.map((m) => this._snapshotMirror(m));
  }

  /** Return snapshots of all switches. */
  getAllSwitches() {
    return this._switches.map((s) => ({ ...s }));
  }

  /**
   * Hit-test a logical (1280x720) pointer position against active mirror switches.
   * @param {number} px
   * @param {number} py
   * @param {number} [padding=8]
   */
  getSwitchAtPoint(px, py, padding = 8) {
    for (const sw of this._switches) {
      if (!sw.active) continue;
      if (pointInCircle(px, py, sw.x, sw.y, sw.radius + padding)) {
        return { ...sw };
      }
    }
    return null;
  }

  /** Reset all mirrors and switches to their initial state (for instant restart). */
  reset() {
    for (const mirror of this._mirrors) {
      const initialDeg = mirror.initialStep * MIRROR_STEP_DEG;
      mirror.stepIndex = mirror.initialStep;
      mirror.currentAngleDeg = initialDeg;
      mirror.targetAngleDeg = initialDeg;
      mirror.currentAngle = degToRad(initialDeg);
      mirror.targetAngle = degToRad(initialDeg);
      mirror.visualAngleDeg = initialDeg;
      mirror.visualAngle = degToRad(initialDeg);
      mirror._animFromDeg = initialDeg;
      mirror._animToDeg = initialDeg;
      mirror._unwrappedVisualDeg = initialDeg;
      mirror.animationProgress = 1;
      mirror.rotationCount = 0;
    }

    for (const sw of this._switches) {
      sw.activationCount = 0;
      sw.pulseTimer = 0;
    }
  }

  /**
   * Level 1 configuration: one mirror panel and one linked switch mounted
   * cleanly in the right foundry bay without overlapping rotor or brushes.
   * @returns {MirrorSystem}
   */
  static createLevel1Default() {
    return new MirrorSystem({
      mirrors: [
        {
          id: 'mirror-1',
          label: 'M1',
          x: 1035,
          y: 315,
          radius: 52,
          initialStep: 0,
          active: true,
          linkedSwitchId: 'switch-1'
        }
      ],
      switches: [
        {
          id: 'switch-1',
          label: 'SW-1',
          x: 1035,
          y: 500,
          radius: 30,
          active: true
        }
      ]
    });
  }
}
