import { clamp } from '../core/MathUtils.js';
import { SlagStates } from './SlagSystem.js';

export const MAX_LEVEL_SCORE = 99999;

/**
 * Scoring weights (deterministic, zero RNG):
 * - Completion Base:     500 + levelId * 100   (600..1500)
 * - Slag Cleared:        clearedSlagCount * 150
 * - Valid DC Delivery:   min(600, round(validDcDurationSec * 10))
 * - Time Remaining:      round(remainingSec * 15)  [strictly > DC rate so stalling never pays]
 * - Efficiency Bonus:    round(efficiencyRatio * 400)  [based on stability + action parsimony]
 */
export const SCORE_WEIGHTS = Object.freeze({
  BASE_FIXED: 500,
  BASE_PER_LEVEL: 100,
  PER_SLAG_CLEARED: 150,
  PER_VALID_DC_SEC: 10,
  MAX_VALID_DC_SCORE: 600,
  PER_SECOND_REMAINING: 15,
  MAX_EFFICIENCY_BONUS: 400
});

export const STAR_THRESHOLDS = Object.freeze({
  ONE_STAR: 0,
  TWO_STARS: 55,
  THREE_STARS: 82
});

/**
 * Evaluates live gameplay score, final completion score, performance %, and
 * 3-star ratings strictly from actual runtime telemetry.
 */
export class ScoringSystem {
  constructor() {
    this._brushToggles = 0;
    this._switchToggles = 0;
    this._liveScore = 0;
    this._completionEvaluated = false;
    this._lastEvaluation = null;
  }

  reset() {
    this._brushToggles = 0;
    this._switchToggles = 0;
    this._liveScore = 0;
    this._completionEvaluated = false;
    this._lastEvaluation = null;
  }

  recordBrushToggle() {
    this._brushToggles += 1;
  }

  recordSwitchToggle() {
    this._switchToggles += 1;
  }

  getActionCounts() {
    return {
      brushRepositions: this._brushToggles,
      switchesToggled: this._switchToggles
    };
  }

  /**
   * Compute live in-run HUD score from slag cleared + active valid DC time.
   * Never increments when paused because simulation telemetry freezes in PAUSED.
   * @param {Object} params
   * @returns {number}
   */
  computeLiveScore({ slagItems = [], circuitState = null } = {}) {
    const clearedCount = Array.isArray(slagItems)
      ? slagItems.filter((item) => item.state === SlagStates.CLEARED).length
      : 0;
    const validDcDuration = Math.max(0, Number(circuitState?.validDcDuration) || 0);

    const slagScore = clearedCount * SCORE_WEIGHTS.PER_SLAG_CLEARED;
    const dcScore = Math.min(
      SCORE_WEIGHTS.MAX_VALID_DC_SCORE,
      Math.round(validDcDuration * SCORE_WEIGHTS.PER_VALID_DC_SEC)
    );

    this._liveScore = clamp(slagScore + dcScore, 0, MAX_LEVEL_SCORE);
    return this._liveScore;
  }

  getLiveScore() {
    return this._liveScore;
  }

  /**
   * Expected 3-star remaining-time ratio par for Hall 1..10.
   * Calibrated across measured Level 1..10 completion profiles so Efficient (~84% pace)
   * and Excellent play earn 3 stars while Slow stays 1 star and Average lands cleanly in 2 stars.
   * @param {number} levelId
   * @returns {number}
   */
  static getThreeStarRemainingRatioPar(levelId) {
    const id = clamp(Math.round(Number(levelId) || 1), 1, 10);
    return clamp(0.78 - (id - 1) * 0.036, 0.45, 0.78);
  }

  /**
   * Evaluate completed shift performance, score, and 1..3 stars.
   * Latched once per run so repeated completion calls never re-award points.
   * @param {Object} params
   * @returns {Object}
   */
  evaluateCompletion({
    levelId = 1,
    timeLimitSec = 120,
    elapsedSec = 0,
    remainingSec = 0,
    slagItems = [],
    circuitState = null
  } = {}) {
    if (this._completionEvaluated && this._lastEvaluation) {
      return { ...this._lastEvaluation };
    }

    const safeId = clamp(Math.round(Number(levelId) || 1), 1, 10);
    const safeLimit = Math.max(1, Number(timeLimitSec) || 120);
    const safeRemaining = clamp(Number(remainingSec) || 0, 0, safeLimit);
    const safeElapsed = clamp(Number(elapsedSec) || 0, 0, safeLimit);

    const totalSlagCount = Array.isArray(slagItems) ? slagItems.length : 0;
    const clearedSlagCount = Array.isArray(slagItems)
      ? slagItems.filter((item) => item.state === SlagStates.CLEARED).length
      : 0;
    const validDcDuration = Math.max(0, Number(circuitState?.validDcDuration) || 0);
    const stability = clamp(Number(circuitState?.stability) || 0, 0, 100);

    // Score components
    const completionBonus = SCORE_WEIGHTS.BASE_FIXED + safeId * SCORE_WEIGHTS.BASE_PER_LEVEL;
    const slagScore = clearedSlagCount * SCORE_WEIGHTS.PER_SLAG_CLEARED;
    const dcScore = Math.min(
      SCORE_WEIGHTS.MAX_VALID_DC_SCORE,
      Math.round(validDcDuration * SCORE_WEIGHTS.PER_VALID_DC_SEC)
    );
    const timeBonus = Math.round(safeRemaining * SCORE_WEIGHTS.PER_SECOND_REMAINING);

    // Control efficiency ratio based on stability and excess inputs above generous allowance
    const generousActionBudget = totalSlagCount * 2 + 8;
    const totalActions = this._brushToggles + this._switchToggles;
    const excessActions = Math.max(0, totalActions - generousActionBudget);
    const stabilityRatio = stability / 100;
    const controlRatio = clamp(1 - excessActions * 0.04, 0.25, 1);
    const efficiencyRatio = clamp(stabilityRatio * 0.65 + controlRatio * 0.35, 0.2, 1);
    const efficiencyBonus = Math.round(efficiencyRatio * SCORE_WEIGHTS.MAX_EFFICIENCY_BONUS);

    const totalScore = clamp(
      Math.round(completionBonus + slagScore + dcScore + timeBonus + efficiencyBonus),
      0,
      MAX_LEVEL_SCORE
    );

    // Performance percentage (0..100) & 1..3 Star rating:
    // Pace accounts for 78 pts (normalized against generous hall par), control parsimony 17 pts,
    // and end stability 5 pts (high-difficulty rotors naturally spend ~70% on gaps/vents).
    const remainingRatio = safeRemaining / safeLimit;
    const parRatio = ScoringSystem.getThreeStarRemainingRatioPar(safeId);
    const paceScore = clamp(remainingRatio / parRatio, 0, 1) * 78;
    const controlScore = controlRatio * 17;
    const stabilityScore = stabilityRatio * 5;
    const performancePct = clamp(Math.round(paceScore + controlScore + stabilityScore), 1, 100);

    let stars = 1;
    if (performancePct >= STAR_THRESHOLDS.THREE_STARS) {
      stars = 3;
    } else if (performancePct >= STAR_THRESHOLDS.TWO_STARS) {
      stars = 2;
    }

    this._liveScore = totalScore;
    this._completionEvaluated = true;
    this._lastEvaluation = {
      levelId: safeId,
      score: totalScore,
      stars,
      performancePct,
      elapsedSec: safeElapsed,
      remainingSec: safeRemaining,
      clearedSlagCount,
      validDcDuration,
      brushRepositions: this._brushToggles,
      switchesToggled: this._switchToggles,
      breakdown: {
        completionBonus,
        slagScore,
        dcScore,
        timeBonus,
        efficiencyBonus
      }
    };

    return { ...this._lastEvaluation };
  }
}
