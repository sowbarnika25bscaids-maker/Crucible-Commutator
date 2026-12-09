import { clamp } from '../core/MathUtils.js';

export const SlagStates = Object.freeze({
  TELEGRAPH: 'TELEGRAPH',
  MOLTEN: 'MOLTEN',
  COOLING: 'COOLING',
  CRUSTED: 'CRUSTED'
});

const VALID_TRANSITIONS = Object.freeze({
  [SlagStates.TELEGRAPH]: SlagStates.MOLTEN,
  [SlagStates.MOLTEN]: SlagStates.COOLING,
  [SlagStates.COOLING]: SlagStates.CRUSTED,
  [SlagStates.CRUSTED]: null
});

/**
 * Reusable molten-slag hazard management system.
 * Drives deterministic delta-time lifecycle transitions:
 * TELEGRAPH -> MOLTEN -> COOLING -> CRUSTED.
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
        active: cfg.active !== undefined ? Boolean(cfg.active) : true,
        intensity: 0,
        progress: 0,
        seed: cfg.seed ?? (index + 1) * 1.37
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
    if (item.state === SlagStates.TELEGRAPH) {
      item.progress = clamp(item.stateTimer / item.telegraphDuration, 0, 1);
      item.intensity = 0.25 + item.progress * 0.35;
    } else if (item.state === SlagStates.MOLTEN) {
      item.progress = clamp(item.stateTimer / item.moltenDuration, 0, 1);
      item.intensity = 1.0;
    } else if (item.state === SlagStates.COOLING) {
      item.progress = clamp(item.stateTimer / item.coolingDuration, 0, 1);
      item.intensity = clamp(1.0 - item.progress * 0.85, 0.15, 1.0);
    } else {
      // CRUSTED remains solid and stable
      item.progress = 1;
      item.intensity = 0.05;
    }
  }

  /**
   * Advance all active slag lifecycles using delta time (seconds).
   * @param {number} dt Fixed simulation delta time in seconds
   */
  update(dt) {
    if (dt <= 0) return;

    for (const item of this._slagItems) {
      if (!item.active) continue;

      if (item.state === SlagStates.CRUSTED) {
        item.stateTimer += dt;
        this._updateVisualMetrics(item);
        continue;
      }

      let remainingDt = dt;
      while (remainingDt > 0 && item.state !== SlagStates.CRUSTED) {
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

  /** Reset all slag obstacles back to their initial lifecycle state. */
  reset() {
    for (const item of this._slagItems) {
      item.state = item.initialState;
      item.stateTimer = 0;
      this._updateVisualMetrics(item);
    }
  }

  /**
   * Level 1 test configuration: one slag hazard in the open lower-left foundry bay,
   * clear of rotor, brushes, mirror, switch, emitter, and HUD panels.
   * @returns {SlagSystem}
   */
  static createLevel1Default() {
    return new SlagSystem([
      {
        id: 'slag-1',
        label: 'SLAG-1',
        x: 225,
        y: 515,
        radius: 44,
        initialState: SlagStates.TELEGRAPH,
        telegraphDuration: 2.5,
        moltenDuration: 3.0,
        coolingDuration: 3.5,
        active: true
      }
    ]);
  }
}
