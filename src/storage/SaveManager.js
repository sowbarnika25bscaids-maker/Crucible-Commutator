import { CAMPAIGN_LEVELS } from '../levels/CampaignRegistry.js';

const STORAGE_KEY = 'molten_slag_commutator_save_v1';
const SAVE_VERSION = 1;
const MAX_PLAYABLE_LEVEL_ID = 10;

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
      totalBlackouts: 0,
      totalScore: 0,
      bestPerformance: 0,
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
            bestScore: Number.isFinite(incoming.bestScore) ? Math.max(0, incoming.bestScore) : 0,
            stars: Number.isFinite(incoming.stars) ? Math.min(3, Math.max(0, incoming.stars)) : 0,
            bestTime: Number.isFinite(incoming.bestTime) && incoming.bestTime >= 0 ? incoming.bestTime : null,
            bestPerformance: Number.isFinite(incoming.bestPerformance) ? Math.max(0, incoming.bestPerformance) : 0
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
        totalRuns: this._nonNegInt(parsed.stats?.totalRuns),
        totalWins: this._nonNegInt(parsed.stats?.totalWins),
        totalBlackouts: this._nonNegInt(parsed.stats?.totalBlackouts),
        totalScore: this._nonNegInt(parsed.stats?.totalScore),
        bestPerformance: this._nonNegInt(parsed.stats?.bestPerformance),
        totalDcDelivered: this._nonNegInt(parsed.stats?.totalDcDelivered),
        totalSwitchesToggled: this._nonNegInt(parsed.stats?.totalSwitchesToggled),
        totalBrushRepositions: this._nonNegInt(parsed.stats?.totalBrushRepositions)
      },
      levels: mergedLevels
    };
  }

  _clampPct(val, def) {
    return Number.isFinite(val) ? Math.min(100, Math.max(0, Math.round(val))) : def;
  }

  _nonNegInt(val) {
    return Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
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

  getLevelRecord(levelId) {
    return this.data.levels[levelId] ?? createDefaultLevelRecord();
  }

  getDashboardSummary() {
    let completedCount = 0;
    let totalBestScore = 0;
    let bestPerformance = 0;

    for (const lvl of CAMPAIGN_LEVELS) {
      const rec = this.getLevelRecord(lvl.id);
      if (rec.completed) completedCount += 1;
      totalBestScore += rec.bestScore;
      if (rec.bestPerformance > bestPerformance) {
        bestPerformance = rec.bestPerformance;
      }
    }

    return {
      totalLevels: CAMPAIGN_LEVELS.length,
      completedCount,
      totalScore: Math.max(totalBestScore, this.data.stats.totalScore),
      bestPerformance,
      unlockedLevel: this.data.unlockedLevel
    };
  }

  getStats() {
    return { ...this.data.stats };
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
