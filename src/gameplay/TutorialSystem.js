import { segmentIntersectsCircle } from '../core/MathUtils.js';
import { SlagStates } from './SlagSystem.js';
import { CircuitStates } from './CircuitSimulator.js';

export const TutorialStages = Object.freeze({
  WELCOME: 'WELCOME',
  BRUSH_CONTROLS: 'BRUSH_CONTROLS',
  DC_POWER: 'DC_POWER',
  MIRROR_CONTROLS: 'MIRROR_CONTROLS',
  BEAM_REFLECTION: 'BEAM_REFLECTION',
  SLAG_CLEARING: 'SLAG_CLEARING',
  OBJECTIVES: 'OBJECTIVES',
  COMPLETED: 'COMPLETED'
});

export class TutorialSystem {
  constructor({ enabled = true } = {}) {
    this.reset(enabled);
  }

  reset(enabled = true) {
    this.enabled = Boolean(enabled);
    this.stage = enabled ? TutorialStages.WELCOME : TutorialStages.COMPLETED;
    this.skipped = !enabled;
    this.completed = false;
    this._brushInteractions = new Set();
    this._mirrorInteractions = new Set();
  }

  start() {
    if (this.skipped) return false;
    this.enabled = true;
    this.completed = false;
    this.stage = TutorialStages.BRUSH_CONTROLS;
    return true;
  }

  skip() {
    this.enabled = false;
    this.skipped = true;
    this.stage = TutorialStages.COMPLETED;
  }

  replay() {
    this.reset(true);
  }

  recordBrushInteraction(id) {
    if (this.enabled && id) this._brushInteractions.add(id);
  }

  recordMirrorInteraction(id) {
    if (this.enabled && id) this._mirrorInteractions.add(id);
  }

  getProgress() {
    const stages = [
      TutorialStages.WELCOME,
      TutorialStages.BRUSH_CONTROLS,
      TutorialStages.DC_POWER,
      TutorialStages.MIRROR_CONTROLS,
      TutorialStages.BEAM_REFLECTION,
      TutorialStages.SLAG_CLEARING,
      TutorialStages.OBJECTIVES
    ];
    const index = stages.indexOf(this.stage);
    return {
      current: index >= 0 ? index + 1 : stages.length,
      total: stages.length,
      ratio: index >= 0 ? (index + 1) / stages.length : 1
    };
  }

  getState() {
    return {
      enabled: this.enabled,
      skipped: this.skipped,
      completed: this.completed,
      stage: this.stage,
      progress: this.getProgress()
    };
  }

  update({
    applicationState = null,
    circuitState = null,
    beamState = null,
    slagItems = null,
    objectiveProgress = null
  } = {}) {
    if (!this.enabled || this.completed || applicationState !== 'PLAYING') return;

    if (this.stage === TutorialStages.BRUSH_CONTROLS) {
      const brushes = this._brushInteractions;
      if (brushes.has('brush-1') && brushes.has('brush-2')) {
        this.stage = TutorialStages.DC_POWER;
      }
    } else if (this.stage === TutorialStages.DC_POWER) {
      if (circuitState?.state === CircuitStates.VALID_DC) {
        this.stage = TutorialStages.MIRROR_CONTROLS;
      }
    } else if (this.stage === TutorialStages.MIRROR_CONTROLS) {
      if (this._mirrorInteractions.has('switch-1') ||
          (beamState?.reflectionCount ?? 0) > 0) {
        this.stage = TutorialStages.BEAM_REFLECTION;
      }
    } else if (this.stage === TutorialStages.BEAM_REFLECTION) {
      if (beamState?.enabled && this._beamHitsSlag(beamState, slagItems)) {
        this.stage = TutorialStages.SLAG_CLEARING;
      }
    } else if (this.stage === TutorialStages.SLAG_CLEARING) {
      if ((slagItems ?? []).some((item) => item.state === SlagStates.CLEARED)) {
        this.stage = TutorialStages.OBJECTIVES;
      }
    } else if (this.stage === TutorialStages.OBJECTIVES) {
      if (objectiveProgress &&
          objectiveProgress.totalCount > 0 &&
          objectiveProgress.completedCount === objectiveProgress.totalCount) {
        this.completed = true;
        this.stage = TutorialStages.COMPLETED;
      }
    }
  }

  _beamHitsSlag(beamState, slagItems) {
    if (!Array.isArray(beamState.segments)) return false;
    for (const slag of slagItems ?? []) {
      if (!slag.active) continue;
      for (const segment of beamState.segments) {
        if (segmentIntersectsCircle(
          segment.x1,
          segment.y1,
          segment.x2,
          segment.y2,
          slag.x,
          slag.y,
          slag.radius
        )) {
          return true;
        }
      }
    }
    return false;
  }
}
