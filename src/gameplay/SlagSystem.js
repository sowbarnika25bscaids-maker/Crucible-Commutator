import { clamp, segmentIntersectsCircle } from '../core/MathUtils.js';
import { CircuitStates } from './CircuitSimulator.js';

export const SlagStates = Object.freeze({
  TELEGRAPH: 'TELEGRAPH',
  MOLTEN: 'MOLTEN',
  COOLING: 'COOLING',
  CRUSTED: 'CRUSTED',
  CLEARED: 'CLEARED'
});

const VALID_TRANSITIONS = Object.freeze({
  [SlagStates.TELEGRAPH]: SlagStates.MOLTEN,
  [SlagStates.MOLTEN]: SlagStates.COOLING,
  [SlagStates.COOLING]: SlagStates.CRUSTED,
  [SlagStates.CRUSTED]: SlagStates.CLEARED,
  [SlagStates.CLEARED]: null
});

/**
 * Reusable molten-slag hazard management system.
 * Drives deterministic delta-time lifecycle transitions:
 * TELEGRAPH -> MOLTEN -> COOLING -> CRUSTED -> CLEARED (via active DC beam heating).
 */
export class SlagSystem {
  /**
   * @param {Array<Object>} [slagConfigs=[]]
   */
  constructor(slagConfigs = []) {
    this._slagItems = slagConfigs.map((cfg, index) => {
      const radius = Math.max(12, Number(cfg.radius) || 42);
      const initialState = Object.values(SlagStates).includes(cfg.initialState)
        ? cfg.initialState
        : SlagStates.TELEGRAPH;
      const requiredHeat = Math.max(0.1, Number(cfg.requiredHeat) || 2.0);
      const heatRate = Math.max(0.05, Number(cfg.heatRate) || 1.0);

      const item = {
        id: cfg.id ?? `slag-${index + 1}`,
        label: cfg.label ?? `SLAG-${index + 1}`,
        x: cfg.x ?? 225,
        y: cfg.y ?? 515,
        radius,
        width: cfg.width ?? radius * 2,
        height: cfg.height ?? radius * 2,
        initialState,
        state: initialState,
        stateTimer: 0,
        telegraphDuration: Math.max(0.1, Number(cfg.telegraphDuration) || 2.5),
        moltenDuration: Math.max(0.1, Number(cfg.moltenDuration) || 3.0),
        coolingDuration: Math.max(0.1, Number(cfg.coolingDuration) || 3.5),
        requiredHeat,
        heatRate,
        heatProgress: 0,
        heatRatio: 0,
        isHeating: false,
        clearTimer: 0,
        active: cfg.active !== undefined ? Boolean(cfg.active) : true,
        intensity: 0,
        progress: 0,
        seed: cfg.seed ?? (index + 1) * 1.37,
        badgePosition: cfg.badgePosition === 'top' ? 'top' : 'bottom'
      };
      this._updateVisualMetrics(item);
      return item;
    });

    /** @type {Map<string, Object>} */
    this._slagMap = new Map(this._slagItems.map((item) => [item.id, item]));
  }

  _getDurationForState(item, state) {
    if (state === SlagStates.TELEGRAPH) return item.telegraphDuration;
    if (state === SlagStates.MOLTEN) return item.moltenDuration;
    if (state === SlagStates.COOLING) return item.coolingDuration;
    return Infinity;
  }

  _advanceState(item) {
    const nextState = VALID_TRANSITIONS[item.state];
    if (!nextState) {
      return false;
    }
    item.state = nextState;
    return true;
  }

  _updateVisualMetrics(item) {
    item.heatProgress = clamp(item.heatProgress, 0, item.requiredHeat);
    item.heatRatio = clamp(item.heatProgress / item.requiredHeat, 0, 1);

    if (item.state === SlagStates.TELEGRAPH) {
      item.progress = clamp(item.stateTimer / item.telegraphDuration, 0, 1);
      item.intensity = 0.25 + item.progress * 0.35;
    } else if (item.state === SlagStates.MOLTEN) {
      item.progress = clamp(item.stateTimer / item.moltenDuration, 0, 1);
      item.intensity = 1.0;
    } else if (item.state === SlagStates.COOLING) {
      item.progress = clamp(item.stateTimer / item.coolingDuration, 0, 1);
      item.intensity = clamp(1.0 - item.progress * 0.85, 0.15, 1.0);
    } else if (item.state === SlagStates.CRUSTED) {
      item.progress = 1;
      item.intensity = 0.05 + item.heatRatio * 0.85;
    } else {
      // CLEARED remains resolved and stable
      item.progress = 1;
      item.intensity = 0;
    }
  }

  _isBeamHeatingAllowed(beamState, circuitState) {
    if (!beamState || !beamState.enabled) return false;
    if (!Array.isArray(beamState.segments) || beamState.segments.length === 0) return false;
    if (circuitState && circuitState.state !== CircuitStates.VALID_DC) return false;
    return true;
  }

  _doesBeamIntersectSlag(beamState, item) {
    for (const seg of beamState.segments) {
      if (segmentIntersectsCircle(seg.x1, seg.y1, seg.x2, seg.y2, item.x, item.y, item.radius)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Advance all active slag lifecycles and apply beam heating to CRUSTED slag.
   * @param {number} dt Fixed simulation delta time in seconds
   * @param {Object | null} [beamState=null] Current BeamSystem snapshot
   * @param {Object | null} [circuitState=null] Current CircuitSimulator snapshot
   */
  update(dt, beamState = null, circuitState = null) {
    if (dt <= 0) return;

    const beamCanHeat = this._isBeamHeatingAllowed(beamState, circuitState);

    for (const item of this._slagItems) {
      if (!item.active) continue;

      item.isHeating = false;

      if (item.state === SlagStates.CLEARED) {
        item.stateTimer += dt;
        item.clearTimer += dt;
        this._updateVisualMetrics(item);
        continue;
      }

      let heatDt = dt;

      if (item.state !== SlagStates.CRUSTED) {
        let remainingDt = dt;
        while (
          remainingDt > 0 &&
          item.state !== SlagStates.CRUSTED &&
          item.state !== SlagStates.CLEARED
        ) {
          const duration = this._getDurationForState(item, item.state);
          const timeLeft = duration - item.stateTimer;

          if (remainingDt >= timeLeft) {
            remainingDt -= Math.max(0, timeLeft);
            const transitioned = this._advanceState(item);
            item.stateTimer = 0;
            if (!transitioned) break;
          } else {
            item.stateTimer += remainingDt;
            remainingDt = 0;
          }
        }

        // Only CRUSTED slag may accumulate heat; carry over only the post-transition remainder
        if (item.state !== SlagStates.CRUSTED) {
          this._updateVisualMetrics(item);
          continue;
        }
        heatDt = remainingDt;
      } else {
        item.stateTimer += dt;
      }

      // Apply beam heating strictly to CRUSTED slag intersected by an active VALID_DC beam
      if (
        item.state === SlagStates.CRUSTED &&
        heatDt > 0 &&
        beamCanHeat &&
        this._doesBeamIntersectSlag(beamState, item)
      ) {
        item.isHeating = true;
        item.heatProgress = clamp(item.heatProgress + item.heatRate * heatDt, 0, item.requiredHeat);

        if (item.heatProgress >= item.requiredHeat) {
          this._advanceState(item);
          item.stateTimer = 0;
          item.clearTimer = 0;
          item.isHeating = false;
        }
      }

      this._updateVisualMetrics(item);
    }
  }

  /**
   * Return shallow snapshot of a single slag obstacle by ID.
   * @param {string} id
   */
  getSlagState(id) {
    const item = this._slagMap.get(id);
    return item ? { ...item } : null;
  }

  /** Return shallow snapshots of all slag obstacles. */
  getAllSlag() {
    return this._slagItems.map((item) => ({ ...item }));
  }

  /** Reset all slag obstacles back to their initial lifecycle state and zero heat. */
  reset() {
    for (const item of this._slagItems) {
      item.state = item.initialState;
      item.stateTimer = 0;
      item.heatProgress = 0;
      item.heatRatio = 0;
      item.isHeating = false;
      item.clearTimer = 0;
      this._updateVisualMetrics(item);
    }
  }

  /**
   * Level 1 configuration: one slag hazard at (950, 230) along the 270°
   * reflected beam path from Mirror M1 (1035, 315) -> (774, 54), clear of
   * rotor, brushes, mirror, switch, emitter, and HUD panels.
   * @returns {SlagSystem}
   */
  static createLevel1Default() {
    return new SlagSystem([
      {
        id: 'slag-1',
        label: 'SLAG-1',
        x: 950,
        y: 230,
        radius: 44,
        initialState: SlagStates.TELEGRAPH,
        telegraphDuration: 2.5,
        moltenDuration: 3.0,
        coolingDuration: 3.5,
        requiredHeat: 2.0,
        heatRate: 1.0,
        badgePosition: 'top',
        active: true
      }
    ]);
  }
}
