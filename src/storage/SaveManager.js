import { CAMPAIGN_LEVELS } from '../levels/CampaignRegistry.js';

const STORAGE_KEY = 'molten_slag_commutator_save_v1';
const SAVE_VERSION = 2;
const MAX_PLAYABLE_LEVEL_ID = 10;
const MAX_LEVEL_SCORE = 99999;
const MAX_STAT_VALUE = 99999999;

export const DEFAULT_SETTINGS = Object.freeze({
  masterVolume: 80,
  sfxVolume: 90,
  ambientVolume: 50,
  screenShake: true,
  reducedParticles: false,
  showControlHints: true
});

function createDefaultLevelRecord() {
  return {
    completed: false,
    bestScore: 0,
    lastScore: 0,
    stars: 0,
    bestTime: null,
    bestPerformance: 0
  };
}

export function createDefaultSaveData() {
  const levels = {};
  for (const level of CAMPAIGN_LEVELS) {
    levels[level.id] = createDefaultLevelRecord();
  }

  return {
    version: SAVE_VERSION,
    unlockedLevel: 1,
    campaignCompleted: false,
    settings: { ...DEFAULT_SETTINGS },
    stats: {
      totalRuns: 0,
      totalWins: 0,
      totalFailedRuns: 0,
      totalBlackouts: 0,
      totalScore: 0,
      latestRunScore: 0,
      bestPerformance: 0,
      totalSlagCleared: 0,
      totalDcDeliveredSec: 0,
      totalDcDelivered: 0,
      totalSwitchesToggled: 0,
      totalBrushRepositions: 0
    },
    levels
  };
}

/**
 * Versioned localStorage persistence service with safe fallback
 * when storage is unavailable or corrupted.
 */
export class SaveManager {
  constructor() {
    this._memoryFallback = null;
    this.data = this._load();
  }

  _load() {
    const fallback = createDefaultSaveData();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this._persist(fallback);
        return fallback;
      }
      const parsed = JSON.parse(raw);
      return this._normalize(parsed, fallback);
    } catch {
      return fallback;
    }
  }

  _normalize(parsed, fallback) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;

    const mergedLevels = { ...fallback.levels };
    let highestCompleted = 0;
    if (parsed.levels && typeof parsed.levels === 'object') {
      for (const lvl of CAMPAIGN_LEVELS) {
        const incoming = parsed.levels[lvl.id];
        if (incoming && typeof incoming === 'object') {
          const completed = Boolean(incoming.completed);
          if (completed && lvl.id > highestCompleted) {
            highestCompleted = lvl.id;
          }
          mergedLevels[lvl.id] = {
            completed,
            bestScore: this._clampInt(incoming.bestScore, 0, MAX_LEVEL_SCORE),
            lastScore: this._clampInt(incoming.lastScore, 0, MAX_LEVEL_SCORE),
            stars: Number.isFinite(incoming.stars) ? Math.min(3, Math.max(0, Math.round(incoming.stars))) : 0,
            bestTime: Number.isFinite(incoming.bestTime) && incoming.bestTime >= 0 ? Math.round(incoming.bestTime * 100) / 100 : null,
            bestPerformance: this._clampPct(incoming.bestPerformance, 0)
          };
        }
      }
    }

    const campaignCompleted =
      Boolean(parsed.campaignCompleted) || Boolean(mergedLevels[MAX_PLAYABLE_LEVEL_ID]?.completed);
    if (campaignCompleted && mergedLevels[MAX_PLAYABLE_LEVEL_ID]) {
      mergedLevels[MAX_PLAYABLE_LEVEL_ID].completed = true;
      highestCompleted = MAX_PLAYABLE_LEVEL_ID;
    }

    let unlocked = Number.isInteger(parsed.unlockedLevel)
      ? Math.min(MAX_PLAYABLE_LEVEL_ID, Math.max(1, parsed.unlockedLevel))
      : 1;
    if (campaignCompleted) {
      unlocked = MAX_PLAYABLE_LEVEL_ID;
    } else if (highestCompleted > 0) {
      unlocked = Math.max(unlocked, Math.min(MAX_PLAYABLE_LEVEL_ID, highestCompleted + 1));
    }

    return {
      version: SAVE_VERSION,
      unlockedLevel: unlocked,
      campaignCompleted,
      settings: {
        masterVolume: this._clampPct(parsed.settings?.masterVolume, DEFAULT_SETTINGS.masterVolume),
        sfxVolume: this._clampPct(parsed.settings?.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
        ambientVolume: this._clampPct(parsed.settings?.ambientVolume, DEFAULT_SETTINGS.ambientVolume),
        screenShake: typeof parsed.settings?.screenShake === 'boolean'
          ? parsed.settings.screenShake
          : DEFAULT_SETTINGS.screenShake,
        reducedParticles: typeof parsed.settings?.reducedParticles === 'boolean'
          ? parsed.settings.reducedParticles
          : DEFAULT_SETTINGS.reducedParticles,
        showControlHints: typeof parsed.settings?.showControlHints === 'boolean'
          ? parsed.settings.showControlHints
          : DEFAULT_SETTINGS.showControlHints
      },
      stats: {
        totalRuns: (() => {
          const wins = this._nonNegInt(parsed.stats?.totalWins);
          const fails = this._nonNegInt(parsed.stats?.totalFailedRuns ?? parsed.stats?.totalBlackouts);
          return Math.max(this._nonNegInt(parsed.stats?.totalRuns), wins + fails);
        })(),
        totalWins: this._nonNegInt(parsed.stats?.totalWins),
        totalFailedRuns: this._nonNegInt(parsed.stats?.totalFailedRuns ?? parsed.stats?.totalBlackouts),
        totalBlackouts: this._nonNegInt(parsed.stats?.totalFailedRuns ?? parsed.stats?.totalBlackouts),
        totalScore: this._nonNegInt(parsed.stats?.totalScore),
        latestRunScore: this._clampInt(parsed.stats?.latestRunScore, 0, MAX_LEVEL_SCORE),
        bestPerformance: (() => {
          let maxPerf = this._clampPct(parsed.stats?.bestPerformance, 0);
          for (const lvl of CAMPAIGN_LEVELS) {
            maxPerf = Math.max(maxPerf, mergedLevels[lvl.id].bestPerformance);
          }
          return maxPerf;
        })(),
        totalSlagCleared: this._nonNegInt(parsed.stats?.totalSlagCleared),
        totalDcDeliveredSec: (() => {
          const raw = Number(parsed.stats?.totalDcDeliveredSec ?? parsed.stats?.totalDcDelivered);
          return Number.isFinite(raw) ? Math.min(MAX_STAT_VALUE, Math.max(0, Math.round(raw * 10) / 10)) : 0;
        })(),
        totalDcDelivered: this._nonNegInt(parsed.stats?.totalDcDelivered ?? parsed.stats?.totalDcDeliveredSec),
        totalSwitchesToggled: this._nonNegInt(parsed.stats?.totalSwitchesToggled),
        totalBrushRepositions: this._nonNegInt(parsed.stats?.totalBrushRepositions)
      },
      levels: mergedLevels
    };
  }

  _clampPct(val, def) {
    return Number.isFinite(val) ? Math.min(100, Math.max(0, Math.round(val))) : def;
  }

  _clampInt(val, min, max) {
    return Number.isFinite(val) ? Math.min(max, Math.max(min, Math.round(val))) : min;
  }

  _nonNegInt(val) {
    return Number.isFinite(val) ? Math.min(MAX_STAT_VALUE, Math.max(0, Math.round(val))) : 0;
  }

  _persist(data = this.data) {
    this._memoryFallback = data;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  getSettings() {
    return { ...this.data.settings };
  }

  updateSettings(partial) {
    this.data.settings = {
      ...this.data.settings,
      ...partial
    };
    this._persist();
    return this.getSettings();
  }

  resetSettings() {
    this.data.settings = { ...DEFAULT_SETTINGS };
    this._persist();
    return this.getSettings();
  }

  isLevelUnlocked(levelId) {
    const numericId = Number(levelId);
    return Number.isInteger(numericId) &&
      numericId >= 1 &&
      numericId <= MAX_PLAYABLE_LEVEL_ID &&
      numericId <= this.data.unlockedLevel;
  }

  unlockLevel(levelId) {
    const numericId = Number(levelId);
    if (!Number.isInteger(numericId) || numericId < 1 || numericId > MAX_PLAYABLE_LEVEL_ID) return false;
    const nextUnlocked = numericId;
    if (nextUnlocked <= this.data.unlockedLevel) return false;
    this.data.unlockedLevel = nextUnlocked;
    this._persist();
    return true;
  }

  unlockNextLevel(completedLevelId) {
    const numericId = Number(completedLevelId);
    if (!Number.isInteger(numericId) || numericId < 1 || numericId >= MAX_PLAYABLE_LEVEL_ID) {
      return false;
    }
    return this.unlockLevel(numericId + 1);
  }

  /**
   * Mark a playable level as completed and flag campaign completion on Hall 10 clear.
   * Never clears existing campaign completion or unlock state.
   * @param {number|string} levelId
   * @returns {boolean} True when the campaign is marked completed
   */
  markLevelCompleted(levelId) {
    const numericId = Number(levelId);
    if (!Number.isInteger(numericId) || numericId < 1 || numericId > MAX_PLAYABLE_LEVEL_ID) {
      return Boolean(this.data.campaignCompleted);
    }

    if (this.data.levels[numericId]) {
      this.data.levels[numericId].completed = true;
    }
    if (numericId === MAX_PLAYABLE_LEVEL_ID) {
      this.data.campaignCompleted = true;
    }
    this._persist();
    return Boolean(this.data.campaignCompleted);
  }

  isCampaignCompleted() {
    return Boolean(this.data.campaignCompleted);
  }

  /** Record that a new gameplay shift/attempt was started (launch or restart). */
  recordRunStarted() {
    this.data.stats.totalRuns = Math.min(MAX_STAT_VALUE, this.data.stats.totalRuns + 1);
    this._persist();
  }

  /**
   * Persist completed level score, stars, progression unlock, and lifetime stats.
   * Never overwrites a higher score/star rating with a lower score/star rating.
   * @param {Object} params
   * @returns {Object} Summary for Win Screen display
   */
  recordRunWin({ levelId, evaluation }) {
    const numericId = Number(levelId);
    if (!Number.isInteger(numericId) || numericId < 1 || numericId > MAX_PLAYABLE_LEVEL_ID || !evaluation) {
      return null;
    }

    const rec = this.data.levels[numericId] ?? createDefaultLevelRecord();
    const previousBestScore = rec.bestScore;
    const isNewBest = evaluation.score > previousBestScore;

    rec.completed = true;
    rec.lastScore = this._clampInt(evaluation.score, 0, MAX_LEVEL_SCORE);
    rec.bestScore = Math.max(previousBestScore, rec.lastScore);
    rec.stars = Math.max(rec.stars, this._clampInt(evaluation.stars, 0, 3));
    rec.bestPerformance = Math.max(rec.bestPerformance, this._clampPct(evaluation.performancePct, 0));
    if (Number.isFinite(evaluation.elapsedSec) && evaluation.elapsedSec >= 0) {
      const roundedElapsed = Math.round(evaluation.elapsedSec * 100) / 100;
      rec.bestTime = rec.bestTime === null ? roundedElapsed : Math.min(rec.bestTime, roundedElapsed);
    }
    this.data.levels[numericId] = rec;

    if (numericId < MAX_PLAYABLE_LEVEL_ID && this.data.unlockedLevel < numericId + 1) {
      this.data.unlockedLevel = numericId + 1;
    }
    if (numericId === MAX_PLAYABLE_LEVEL_ID) {
      this.data.campaignCompleted = true;
    }

    const st = this.data.stats;
    st.totalWins = Math.min(MAX_STAT_VALUE, st.totalWins + 1);
    st.totalRuns = Math.max(st.totalRuns, st.totalWins + st.totalFailedRuns);
    st.latestRunScore = rec.lastScore;
    st.totalScore = Math.min(MAX_STAT_VALUE, st.totalScore + rec.lastScore);
    st.bestPerformance = Math.max(st.bestPerformance, rec.bestPerformance);
    st.totalSlagCleared = Math.min(MAX_STAT_VALUE, st.totalSlagCleared + this._nonNegInt(evaluation.clearedSlagCount));
    st.totalDcDeliveredSec = Math.min(
      MAX_STAT_VALUE,
      Math.round((st.totalDcDeliveredSec + Math.max(0, Number(evaluation.validDcDuration) || 0)) * 10) / 10
    );
    st.totalDcDelivered = Math.round(st.totalDcDeliveredSec);
    st.totalBrushRepositions = Math.min(
      MAX_STAT_VALUE,
      st.totalBrushRepositions + this._nonNegInt(evaluation.brushRepositions)
    );
    st.totalSwitchesToggled = Math.min(
      MAX_STAT_VALUE,
      st.totalSwitchesToggled + this._nonNegInt(evaluation.switchesToggled)
    );

    this._persist();
    return {
      previousBestScore,
      isNewBest,
      bestScore: rec.bestScore,
      stars: rec.stars,
      campaignCompleted: Boolean(this.data.campaignCompleted)
    };
  }

  /**
   * Persist failed shift telemetry (time expired). Awards zero score and zero stars.
   */
  recordRunLoss({ slagCleared = 0, validDcDuration = 0, brushRepositions = 0, switchesToggled = 0 } = {}) {
    const st = this.data.stats;
    st.totalFailedRuns = Math.min(MAX_STAT_VALUE, st.totalFailedRuns + 1);
    st.totalBlackouts = st.totalFailedRuns;
    st.totalRuns = Math.max(st.totalRuns, st.totalWins + st.totalFailedRuns);
    st.latestRunScore = 0;
    this._accumulateActivityTelemetry({ slagCleared, validDcDuration, brushRepositions, switchesToggled });
    this._persist();
  }

  /**
   * Persist telemetry from an abandoned/restarted mid-level attempt without awarding score or win/loss counts.
   */
  recordRunAbandon({ slagCleared = 0, validDcDuration = 0, brushRepositions = 0, switchesToggled = 0 } = {}) {
    this._accumulateActivityTelemetry({ slagCleared, validDcDuration, brushRepositions, switchesToggled });
    this._persist();
  }

  _accumulateActivityTelemetry({ slagCleared = 0, validDcDuration = 0, brushRepositions = 0, switchesToggled = 0 } = {}) {
    const st = this.data.stats;
    st.totalSlagCleared = Math.min(MAX_STAT_VALUE, st.totalSlagCleared + this._nonNegInt(slagCleared));
    st.totalDcDeliveredSec = Math.min(
      MAX_STAT_VALUE,
      Math.round((st.totalDcDeliveredSec + Math.max(0, Number(validDcDuration) || 0)) * 10) / 10
    );
    st.totalDcDelivered = Math.round(st.totalDcDeliveredSec);
    st.totalBrushRepositions = Math.min(
      MAX_STAT_VALUE,
      st.totalBrushRepositions + this._nonNegInt(brushRepositions)
    );
    st.totalSwitchesToggled = Math.min(
      MAX_STAT_VALUE,
      st.totalSwitchesToggled + this._nonNegInt(switchesToggled)
    );
  }

  getLevelRecord(levelId) {
    return this.data.levels[levelId] ?? createDefaultLevelRecord();
  }

  getDashboardSummary() {
    let completedCount = 0;
    let totalCampaignScore = 0;
    let totalStars = 0;
    let bestPerformance = 0;

    for (const lvl of CAMPAIGN_LEVELS) {
      const rec = this.getLevelRecord(lvl.id);
      if (rec.completed) completedCount += 1;
      totalCampaignScore += rec.bestScore;
      totalStars += rec.stars;
      if (rec.bestPerformance > bestPerformance) {
        bestPerformance = rec.bestPerformance;
      }
    }

    const totalLevels = CAMPAIGN_LEVELS.length;
    return {
      totalLevels,
      completedCount,
      completionPct: Math.round((completedCount / totalLevels) * 100),
      totalStars,
      maxStars: totalLevels * 3,
      totalScore: totalCampaignScore,
      totalCampaignScore,
      lifetimeScore: this.data.stats.totalScore,
      bestPerformance: Math.max(bestPerformance, this.data.stats.bestPerformance),
      unlockedLevel: this.data.unlockedLevel,
      campaignCompleted: Boolean(this.data.campaignCompleted)
    };
  }

  getStats() {
    let completedCount = 0;
    let totalStars = 0;
    let totalCampaignScore = 0;
    let bestIndividualScore = 0;
    let bestScoreHall = null;
    let bestPerfHall = null;
    let bestPerfPct = 0;

    for (const lvl of CAMPAIGN_LEVELS) {
      const rec = this.getLevelRecord(lvl.id);
      if (rec.completed) completedCount += 1;
      totalStars += rec.stars;
      totalCampaignScore += rec.bestScore;
      if (rec.bestScore > bestIndividualScore) {
        bestIndividualScore = rec.bestScore;
        bestScoreHall = lvl;
      }
      if (rec.bestPerformance > bestPerfPct) {
        bestPerfPct = rec.bestPerformance;
        bestPerfHall = lvl;
      }
    }

    return {
      ...this.data.stats,
      completedCount,
      totalLevels: CAMPAIGN_LEVELS.length,
      totalStars,
      maxStars: CAMPAIGN_LEVELS.length * 3,
      totalCampaignScore,
      bestIndividualScore,
      bestScoreHallCode: bestScoreHall ? bestScoreHall.code : null,
      bestScoreHallName: bestScoreHall ? bestScoreHall.name : null,
      bestPerformingPct: bestPerfPct,
      bestPerfHallCode: bestPerfHall ? bestPerfHall.code : null,
      bestPerfHallName: bestPerfHall ? bestPerfHall.name : null,
      campaignCompleted: Boolean(this.data.campaignCompleted)
    };
  }

  resetStats() {
    const fresh = createDefaultSaveData();
    this.data.stats = fresh.stats;
    this.data.levels = fresh.levels;
    this.data.unlockedLevel = 1;
    this.data.campaignCompleted = false;
    this._persist();
  }
}
