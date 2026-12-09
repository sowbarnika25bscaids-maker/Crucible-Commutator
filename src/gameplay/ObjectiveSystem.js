import { CircuitStates } from './CircuitSimulator.js';
import { SlagStates } from './SlagSystem.js';

export const ObjectiveTypes = Object.freeze({
  VALID_DC: 'VALID_DC',
  CLEAR_SLAG: 'CLEAR_SLAG'
});

/**
 * Reusable level objective tracker.
 * Evaluates existing CircuitSimulator and SlagSystem snapshots without
 * duplicating electrical, beam, or slag calculations, and latches completion once.
 */
export class ObjectiveSystem {
  /**
   * @param {Object} [config]
   * @param {Array<Object>} [config.objectives=[]]
   * @param {import('../core/EventBus.js').EventBus | null} [config.eventBus=null]
   */
  constructor({ objectives = [], eventBus = null } = {}) {
    this.eventBus = eventBus;
    this._objectives = objectives.map((cfg, index) => ({
      id: cfg.id ?? `obj-${index + 1}`,
      label: cfg.label ?? `OBJECTIVE ${index + 1}`,
      type: cfg.type ?? ObjectiveTypes.VALID_DC,
      targetId: cfg.targetId ?? null,
      completed: false
    }));

    this._completed = false;
    this._completionTriggered = false;
  }

  /**
   * Evaluate current objective states against circuit and slag snapshots.
   * Latches level completion once all objectives are simultaneously satisfied.
   * @param {Object} context
   * @param {Object | null} [context.circuitState=null]
   * @param {Array<Object> | null} [context.slagItems=null]
   */
  update({ circuitState = null, slagItems = null } = {}) {
    if (this._completed || this._objectives.length === 0) {
      return this._completed;
    }

    const slagMap = new Map((slagItems ?? []).map((item) => [item.id, item]));
    let changed = false;

    for (const obj of this._objectives) {
      let nextCompleted = false;

      if (obj.type === ObjectiveTypes.VALID_DC) {
        nextCompleted = Boolean(circuitState && circuitState.state === CircuitStates.VALID_DC);
      } else if (obj.type === ObjectiveTypes.CLEAR_SLAG) {
        if (obj.targetId) {
          const target = slagMap.get(obj.targetId);
          nextCompleted = Boolean(target && target.state === SlagStates.CLEARED);
        } else if (slagItems && slagItems.length > 0) {
          nextCompleted = slagItems.every((item) => item.state === SlagStates.CLEARED);
        }
      }

      if (obj.completed !== nextCompleted) {
        obj.completed = nextCompleted;
        changed = true;
      }
    }

    if (changed && this.eventBus) {
      this.eventBus.emit('objectives:updated', {
        objectives: this.getObjectives(),
        progress: this.getProgress()
      });
    }

    const allDone = this._objectives.every((obj) => obj.completed);
    if (allDone) {
      this._completed = true;
      if (!this._completionTriggered) {
        this._completionTriggered = true;
        this.eventBus?.emit('objectives:completed', {
          objectives: this.getObjectives(),
          progress: this.getProgress()
        });
      }
    }

    return this._completed;
  }

  /** Return shallow snapshots of all tracked objectives. */
  getObjectives() {
    return this._objectives.map((obj) => ({ ...obj }));
  }

  /** Return aggregate completion counts and ratio. */
  getProgress() {
    const totalCount = this._objectives.length;
    const completedCount = this._objectives.filter((obj) => obj.completed).length;
    return {
      completedCount,
      totalCount,
      ratio: totalCount > 0 ? completedCount / totalCount : 0
    };
  }

  /** Return true once all required objectives have completed. */
  isComplete() {
    return this._completed;
  }

  /** Reset all objective progress and completion latch (for instant restart). */
  reset() {
    this._completed = false;
    this._completionTriggered = false;
    for (const obj of this._objectives) {
      obj.completed = false;
    }
  }

  /**
   * Level 1 objective set: establish VALID_DC and clear SLAG-1.
   * @param {import('../core/EventBus.js').EventBus | null} [eventBus=null]
   * @returns {ObjectiveSystem}
   */
  static createLevel1Default(eventBus = null) {
    return new ObjectiveSystem({
      eventBus,
      objectives: [
        {
          id: 'establish-valid-dc',
          label: 'ESTABLISH VALID DC',
          type: ObjectiveTypes.VALID_DC
        },
        {
          id: 'clear-slag-1',
          label: 'CLEAR SLAG-1',
          type: ObjectiveTypes.CLEAR_SLAG,
          targetId: 'slag-1'
        }
      ]
    });
  }
}
