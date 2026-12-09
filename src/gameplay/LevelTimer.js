import { AppStates } from '../core/StateMachine.js';

export const DEFAULT_LEVEL_TIME_LIMIT_SEC = 120;
export const DEFAULT_LOW_TIME_THRESHOLD_SEC = 20;

/**
 * Reusable countdown shift timer.
 * Counts down strictly while in AppStates.PLAYING, freezes in PAUSED/WIN/LOSE/menus,
 * never goes negative, and fires expiration at most once per run.
 */
export class LevelTimer {
  /**
   * @param {Object} [config]
   * @param {number} [config.durationSec=120] Starting countdown time in seconds
   * @param {number} [config.lowTimeThresholdSec=20] Threshold for low-time HUD warning
   * @param {import('../core/EventBus.js').EventBus | null} [config.eventBus=null]
   */
  constructor({
    durationSec = DEFAULT_LEVEL_TIME_LIMIT_SEC,
    lowTimeThresholdSec = DEFAULT_LOW_TIME_THRESHOLD_SEC,
    eventBus = null
  } = {}) {
    this.durationSec = Math.max(0.1, Number(durationSec) || DEFAULT_LEVEL_TIME_LIMIT_SEC);
    this.lowTimeThresholdSec = Math.max(0, Number(lowTimeThresholdSec) || DEFAULT_LOW_TIME_THRESHOLD_SEC);
    this.eventBus = eventBus;

    this.remainingSec = this.durationSec;
    this.elapsedSec = 0;
    this.expired = false;
    this.expirationTriggered = false;
  }

  /**
   * Advance countdown by dt seconds ONLY when state === AppStates.PLAYING.
   * @param {number} dt Fixed simulation delta time in seconds
   * @param {string} [currentState=AppStates.PLAYING]
   * @returns {boolean} True only on the single tick when timer expires
   */
  update(dt, currentState = AppStates.PLAYING) {
    if (currentState !== AppStates.PLAYING || this.expired || dt <= 0) {
      return false;
    }

    this.remainingSec = Math.max(0, this.remainingSec - dt);
    this.elapsedSec = Math.max(0, this.durationSec - this.remainingSec);

    if (this.remainingSec <= 0) {
      this.remainingSec = 0;
      this.expired = true;
      if (!this.expirationTriggered) {
        this.expirationTriggered = true;
        this.eventBus?.emit('timer:expired', {
          durationSec: this.durationSec,
          elapsedSec: this.elapsedSec
        });
        return true;
      }
    }

    return false;
  }

  /** Return true when remaining time is within the low-time warning threshold. */
  isLowTime() {
    return this.remainingSec <= this.lowTimeThresholdSec + 1e-6;
  }

  /** Return snapshot of timer telemetry. */
  getState() {
    return {
      durationSec: this.durationSec,
      remainingSec: this.remainingSec,
      elapsedSec: this.elapsedSec,
      isLowTime: this.isLowTime(),
      isExpired: this.expired
    };
  }

  /** Restore countdown to full duration and clear expiration flags. */
  reset(newDurationSec = this.durationSec) {
    this.durationSec = Math.max(0.1, Number(newDurationSec) || DEFAULT_LEVEL_TIME_LIMIT_SEC);
    this.remainingSec = this.durationSec;
    this.elapsedSec = 0;
    this.expired = false;
    this.expirationTriggered = false;
  }
}
