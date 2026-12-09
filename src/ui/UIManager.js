import { AppStates } from '../core/StateMachine.js';
import { getLevelMeta } from '../levels/CampaignRegistry.js';

const SCREEN_IDS = Object.freeze({
  [AppStates.MENU]: 'screen-menu',
  [AppStates.DASHBOARD]: 'screen-dashboard',
  [AppStates.LEVEL_SELECT]: 'screen-levels',
  [AppStates.STATS]: 'screen-stats',
  [AppStates.SETTINGS]: 'screen-settings',
  [AppStates.HOW_TO_PLAY]: 'screen-howto',
  [AppStates.CREDITS]: 'screen-credits'
});

const NAV_TITLES = Object.freeze({
  [AppStates.DASHBOARD]: 'OPERATIONS DASHBOARD',
  [AppStates.LEVEL_SELECT]: 'LEVEL SELECTION (10 HALLS)',
  [AppStates.STATS]: 'GAME STATISTICS',
  [AppStates.SETTINGS]: 'SETTINGS',
  [AppStates.HOW_TO_PLAY]: 'HOW TO PLAY',
  [AppStates.CREDITS]: 'CREDITS'
});

/**
 * Coordinates HTML screen visibility, subscreen navigation bar,
 * gameplay HUD placeholder, and pause modal overlay.
 */
export class UIManager {
  /**
   * @param {import('../core/StateMachine.js').StateMachine} stateMachine
   * @param {import('../core/EventBus.js').EventBus} eventBus
   * @param {import('../storage/SaveManager.js').SaveManager} saveManager
   * @param {Object} callbacks
   */
  constructor(stateMachine, eventBus, saveManager, callbacks) {
    this.stateMachine = stateMachine;
    this.eventBus = eventBus;
    this.saveManager = saveManager;
    this.callbacks = callbacks;

    this.appRoot = document.getElementById('app-root');
    this.menuShell = document.getElementById('menu-shell');
    this.subscreenNav = document.getElementById('subscreen-nav');
    this.navCurrentTitle = document.getElementById('nav-current-title');
    this.gameHud = document.getElementById('game-hud');
    this.pausedModal = document.getElementById('screen-paused');

    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudScore = document.getElementById('hud-score');
    this.hudControlHints = document.getElementById('hud-control-hints');
    this.hudPointerCoords = document.getElementById('hud-pointer-coords');
    this.pauseLevelSubtitle = document.getElementById('pause-level-subtitle');

    this._bindNavigationEvents();
    this._bindHudAndPauseEvents();
    this.applySettings(this.saveManager.getSettings());
  }

  _bindNavigationEvents() {
    document.getElementById('nav-btn-back')?.addEventListener('click', () => {
      this.stateMachine.back();
    });

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-nav');
        if (target) {
          this.stateMachine.transition(target);
        }
      });
    });

    this.eventBus.on('state:changed', ({ nextState }) => {
      this.syncToState(nextState);
    });

    this.eventBus.on('settings:changed', (settings) => {
      this.applySettings(settings);
    });
  }

  _bindHudAndPauseEvents() {
    document.getElementById('hud-btn-pause')?.addEventListener('click', () => {
      this.callbacks.onTogglePause?.();
    });

    document.getElementById('hud-btn-restart')?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });

    document.getElementById('hud-btn-exit')?.addEventListener('click', () => {
      this.callbacks.onExitLevel?.();
    });

    document.getElementById('pause-btn-resume')?.addEventListener('click', () => {
      this.callbacks.onTogglePause?.();
    });

    document.getElementById('pause-btn-restart')?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });

    document.getElementById('pause-btn-settings')?.addEventListener('click', () => {
      this.stateMachine.transition(AppStates.SETTINGS);
    });

    document.getElementById('pause-btn-exit')?.addEventListener('click', () => {
      this.callbacks.onExitLevel?.();
    });
  }

  /** Toggle control hint strip visibility from saved settings. */
  applySettings(settings) {
    if (this.hudControlHints) {
      this.hudControlHints.classList.toggle('hidden', !settings.showControlHints);
    }
  }

  /** Synchronize DOM views to the active application state. */
  syncToState(state) {
    this.appRoot.setAttribute('data-state', state);

    const isPlaying = state === AppStates.PLAYING;
    const isPaused = state === AppStates.PAUSED;
    const isGameplay = isPlaying || isPaused;

    this.menuShell.classList.toggle('hidden', isGameplay);
    this.gameHud.classList.toggle('hidden', !isGameplay);
    this.pausedModal.classList.toggle('hidden', !isPaused);

    if (!isGameplay) {
      const showSubNav = state !== AppStates.MENU;
      this.subscreenNav.classList.toggle('hidden', !showSubNav);
      if (showSubNav && this.navCurrentTitle) {
        this.navCurrentTitle.textContent = NAV_TITLES[state] ?? state;
      }

      for (const [screenState, elId] of Object.entries(SCREEN_IDS)) {
        const el = document.getElementById(elId);
        if (!el) continue;
        const active = screenState === state;
        el.classList.toggle('hidden', !active);
        el.classList.toggle('active', active);
      }
    }
  }

  /** Update HUD level label when entering or restarting a hall. */
  setActiveLevel(levelId) {
    const meta = getLevelMeta(levelId);
    if (this.hudLevelName) {
      this.hudLevelName.textContent = `${meta.code} // ${meta.name.toUpperCase()}`;
    }
    if (this.pauseLevelSubtitle) {
      this.pauseLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
  }

  /** Update HUD timer, score placeholder, and logical pointer readout. */
  updateHud({ elapsedSec, score, pointer }) {
    if (this.hudTimer) {
      const mins = Math.floor(elapsedSec / 60);
      const secs = elapsedSec % 60;
      const minStr = String(mins).padStart(2, '0');
      const secStr = secs.toFixed(1).padStart(4, '0');
      this.hudTimer.textContent = `${minStr}:${secStr}`;
    }
    if (this.hudScore) {
      this.hudScore.textContent = String(score).padStart(6, '0');
    }
    if (this.hudPointerCoords && pointer) {
      this.hudPointerCoords.textContent = `${Math.round(pointer.x)}, ${Math.round(pointer.y)}`;
    }
  }
}
