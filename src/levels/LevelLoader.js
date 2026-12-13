import { assertValidLevelConfig } from './LevelSchema.js';
import { LEVEL_01_CONFIG } from './data/level01.js';
import { LEVEL_02_CONFIG } from './data/level02.js';
import { LEVEL_03_CONFIG } from './data/level03.js';
import { LEVEL_04_CONFIG } from './data/level04.js';
import { LEVEL_05_CONFIG } from './data/level05.js';
import { LEVEL_06_CONFIG } from './data/level06.js';
import { LEVEL_07_CONFIG } from './data/level07.js';
import { LEVEL_08_CONFIG } from './data/level08.js';
import { LEVEL_09_CONFIG } from './data/level09.js';
import { LEVEL_10_CONFIG } from './data/level10.js';

const DEFAULT_LEVEL_DATA = Object.freeze({
  1: LEVEL_01_CONFIG,
  2: LEVEL_02_CONFIG,
  3: LEVEL_03_CONFIG,
  4: LEVEL_04_CONFIG,
  5: LEVEL_05_CONFIG,
  6: LEVEL_06_CONFIG,
  7: LEVEL_07_CONFIG,
  8: LEVEL_08_CONFIG,
  9: LEVEL_09_CONFIG,
  10: LEVEL_10_CONFIG
});

/**
 * Error thrown when a requested level ID cannot be resolved by LevelLoader.
 */
export class LevelLoadError extends Error {
  /**
   * @param {number|string} levelId
   * @param {string} message
   * @param {string} [code='UNKNOWN_LEVEL_ID']
   */
  constructor(levelId, message, code = 'UNKNOWN_LEVEL_ID') {
    super(message);
    this.name = 'LevelLoadError';
    this.levelId = levelId;
    this.code = code;
  }
}

/**
 * Reusable level loader that resolves level configurations by numeric ID,
 * validates them strictly against LevelSchema, and never silently falls back to Level 1.
 */
export class LevelLoader {
  /**
   * @param {Object} [options]
   * @param {Map<number, Object> | Record<number, Object>} [options.registry=DEFAULT_LEVEL_DATA]
   */
  constructor({ registry = DEFAULT_LEVEL_DATA } = {}) {
    this._registry = new Map();

    if (registry instanceof Map) {
      for (const [id, cfg] of registry.entries()) {
        this._registry.set(Number(id), cfg);
      }
    } else if (registry && typeof registry === 'object') {
      for (const [id, cfg] of Object.entries(registry)) {
        this._registry.set(Number(id), cfg);
      }
    }
  }

  /**
   * Return sorted list of registered playable level IDs.
   * @returns {number[]}
   */
  getRegisteredLevelIds() {
    return [...this._registry.keys()].sort((a, b) => a - b);
  }

  /**
   * Check whether a playable configuration exists for the given level ID.
   * @param {number|string} levelId
   * @returns {boolean}
   */
  hasLevel(levelId) {
    const id = Number(levelId);
    return Number.isInteger(id) && id >= 1 && this._registry.has(id);
  }

  /**
   * Resolve and schema-validate the configuration for the given level ID.
   * Throws LevelLoadError on unknown IDs or LevelValidationError on malformed configs.
   * @param {number|string} levelId
   * @returns {Object} Fresh normalized level configuration object
   */
  loadLevel(levelId) {
    const numericId = Number(levelId);
    if (!Number.isInteger(numericId) || numericId < 1) {
      throw new LevelLoadError(
        levelId,
        `Invalid level ID "${levelId}": level ID must be a positive integer.`,
        'INVALID_LEVEL_ID'
      );
    }

    if (!this._registry.has(numericId)) {
      throw new LevelLoadError(
        numericId,
        `Level configuration for Level ${numericId} is not registered or not yet implemented.`,
        'UNKNOWN_LEVEL_ID'
      );
    }

    const rawConfig = this._registry.get(numericId);
    const validated = assertValidLevelConfig(rawConfig);

    if (validated.id !== numericId) {
      throw new LevelLoadError(
        numericId,
        `Registered config ID (${validated.id}) does not match requested Level ${numericId}.`,
        'ID_MISMATCH'
      );
    }

    return validated;
  }
}
