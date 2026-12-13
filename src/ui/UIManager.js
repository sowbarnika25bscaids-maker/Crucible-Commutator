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
    this.winModal = document.getElementById('screen-win');
    this.loseModal = document.getElementById('screen-lose');

    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudTimerCard = document.getElementById('hud-timer-card');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudScore = document.getElementById('hud-score');
    this.hudDcStatus = document.getElementById('hud-dc-status');
    this.hudCircuitStatePill = document.getElementById('hud-circuit-state-pill');
    this.hudCircuitPower = document.getElementById('hud-circuit-power');
    this.hudCircuitStability = document.getElementById('hud-circuit-stability');
    this.hudCircuitStabilityBar = document.getElementById('hud-circuit-stability-bar');
    this.hudPosContact = document.getElementById('hud-pos-contact');
    this.hudNegContact = document.getElementById('hud-neg-contact');
    this.hudObjectiveProgress = document.getElementById('hud-objective-progress');
    this.hudObjectiveBar = document.getElementById('hud-objective-bar');
    this.hudObjectiveList = document.getElementById('hud-objective-list');
    this.hudControlHints = document.getElementById('hud-control-hints');
    this.hudPointerCoords = document.getElementById('hud-pointer-coords');
    this.pauseLevelSubtitle = document.getElementById('pause-level-subtitle');
    this.winTitle = document.getElementById('win-title');
    this.winLevelSubtitle = document.getElementById('win-level-subtitle');
    this.winCompletionTime = document.getElementById('win-completion-time');
    this.winObjectivesSummary = document.getElementById('win-objectives-summary');
    this.loseLevelSubtitle = document.getElementById('lose-level-subtitle');
    this.loseElapsedTime = document.getElementById('lose-elapsed-time');
    this.loseObjectivesSummary = document.getElementById('lose-objectives-summary');

    this._lastCircuitUiKey = '';
    this._lastObjectiveUiKey = '';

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

    document.getElementById('win-btn-restart')?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });

    document.getElementById('win-btn-exit')?.addEventListener('click', () => {
      this.callbacks.onExitLevel?.();
    });

    document.getElementById('lose-btn-retry')?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });

    document.getElementById('lose-btn-exit')?.addEventListener('click', () => {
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
    const isWin = state === AppStates.WIN;
    const isLose = state === AppStates.LOSE;
    const isGameplay = isPlaying || isPaused || isWin || isLose;

    this.menuShell.classList.toggle('hidden', isGameplay);
    this.gameHud.classList.toggle('hidden', !isGameplay);
    this.pausedModal.classList.toggle('hidden', !isPaused);
    this.winModal?.classList.toggle('hidden', !isWin);
    this.loseModal?.classList.toggle('hidden', !isLose);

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
  setActiveLevel(levelId, levelMeta = null) {
    const meta = levelMeta ?? getLevelMeta(levelId);
    if (this.hudLevelName) {
      this.hudLevelName.textContent = `${meta.code} // ${meta.name.toUpperCase()}`;
    }
    if (this.pauseLevelSubtitle) {
      this.pauseLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
    if (this.winTitle) {
      this.winTitle.textContent = `LEVEL ${meta.id} COMPLETE`;
    }
    if (this.winLevelSubtitle) {
      this.winLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
    if (this.loseLevelSubtitle) {
      this.loseLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
  }

  _formatTimer(seconds) {
    const safeSec = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safeSec / 60);
    const secs = safeSec % 60;
    const minStr = String(mins).padStart(2, '0');
    const secStr = secs.toFixed(1).padStart(4, '0');
    return `${minStr}:${secStr}`;
  }

  /** Update HUD countdown timer, low-time warning, score placeholder, and pointer readout. */
  updateHud({ remainingSec = 120, isLowTime = false, score = 0, pointer }) {
    if (this.hudTimer) {
      this.hudTimer.textContent = this._formatTimer(remainingSec);
    }
    if (this.hudTimerCard) {
      this.hudTimerCard.classList.toggle('low-time', Boolean(isLowTime));
    }
    if (this.hudScore) {
      this.hudScore.textContent = String(score).padStart(6, '0');
    }
    if (this.hudPointerCoords && pointer) {
      this.hudPointerCoords.textContent = `${Math.round(pointer.x)}, ${Math.round(pointer.y)}`;
    }
  }

  /** Update compact DC circuit HUD indicators only when displayed values change. */
  updateCircuitHud(circuit) {
    const state = circuit?.state ?? 'DISCONNECTED';
    const power = Math.round(circuit?.powerOutput ?? 0);
    const stabilityPct = Math.round(circuit?.stability ?? 60);
    const posActive = Boolean(circuit?.positiveContactDetected);
    const negActive = Boolean(circuit?.negativeContactDetected);

    const cacheKey = `${state}|${power}|${stabilityPct}|${posActive}|${negActive}`;
    if (cacheKey === this._lastCircuitUiKey) return;
    this._lastCircuitUiKey = cacheKey;

    const displayState = state.replace(/_/g, ' ');
    let pillClass = 'disconnected';
    let topTextClass = 'amber';
    if (state === 'VALID_DC') {
      pillClass = 'valid';
      topTextClass = 'cyan';
    } else if (state === 'POSITIVE_ONLY') {
      pillClass = 'positive-only';
      topTextClass = 'amber';
    } else if (state === 'NEGATIVE_ONLY') {
      pillClass = 'negative-only';
      topTextClass = 'cyan';
    } else if (state === 'SHORT_CIRCUIT') {
      pillClass = 'short';
      topTextClass = 'circuit-short';
    }

    if (this.hudCircuitPanel) {
      this.hudCircuitPanel.dataset.state = state;
    }

    if (this.hudDcStatus) {
      this.hudDcStatus.textContent = displayState;
      this.hudDcStatus.className = `hud-value ${topTextClass}`;
    }

    if (this.hudCircuitStatePill) {
      this.hudCircuitStatePill.textContent = displayState;
      this.hudCircuitStatePill.className = `circuit-state-pill ${pillClass}`;
    }

    if (this.hudCircuitPower) {
      this.hudCircuitPower.textContent = `${power} kW`;
      this.hudCircuitPower.classList.toggle('power-on', power > 0);
    }

    if (this.hudCircuitStability) {
      this.hudCircuitStability.textContent = `${stabilityPct}%`;
    }

    if (this.hudCircuitStabilityBar) {
      this.hudCircuitStabilityBar.style.width = `${stabilityPct}%`;
      this.hudCircuitStabilityBar.classList.toggle('danger', stabilityPct < 30 || state === 'SHORT_CIRCUIT');
      this.hudCircuitStabilityBar.classList.toggle('healthy', state === 'VALID_DC' && stabilityPct >= 30);
    }

    if (this.hudPosContact) {
      this.hudPosContact.textContent = posActive ? 'ACTIVE' : 'NONE';
      this.hudPosContact.className = `contact-status ${posActive ? 'pos-on' : 'off'}`;
    }

    if (this.hudNegContact) {
      this.hudNegContact.textContent = negActive ? 'ACTIVE' : 'NONE';
      this.hudNegContact.className = `contact-status ${negActive ? 'neg-on' : 'off'}`;
    }
  }

  /** Update compact Level 1 Objective HUD panel only when objective state changes. */
  updateObjectiveHud(objectives = [], progress = null) {
    const list = objectives ?? [];
    const totalCount = progress?.totalCount ?? list.length;
    const completedCount = progress?.completedCount ?? list.filter((o) => o.completed).length;
    const ratio = totalCount > 0 ? completedCount / totalCount : 0;

    const cacheKey = `${completedCount}/${totalCount}|${list.map((o) => `${o.id}:${o.completed}`).join(',')}`;
    if (cacheKey === this._lastObjectiveUiKey) return;
    this._lastObjectiveUiKey = cacheKey;

    if (this.hudObjectiveProgress) {
      this.hudObjectiveProgress.textContent = `${completedCount} / ${totalCount}`;
    }
    if (this.hudObjectiveBar) {
      this.hudObjectiveBar.style.width = `${Math.round(ratio * 100)}%`;
    }
    if (this.hudObjectiveList) {
      this.hudObjectiveList.innerHTML = '';
      for (const obj of list) {
        const li = document.createElement('li');
        li.className = `objective-item ${obj.completed ? 'done' : ''}`.trim();

        const labelSpan = document.createElement('span');
        labelSpan.textContent = obj.label;

        const iconSpan = document.createElement('span');
        iconSpan.className = 'objective-indicator';
        iconSpan.textContent = obj.completed ? '✓' : '○';

        li.append(labelSpan, iconSpan);
        this.hudObjectiveList.appendChild(li);
      }
    }
  }

  /** Populate WIN summary modal before transitioning into WIN state. */
  setWinSummary({ levelId, elapsedSec, progress }) {
    const meta = getLevelMeta(levelId);
    if (this.winTitle) {
      this.winTitle.textContent = `LEVEL ${meta.id} COMPLETE`;
    }
    if (this.winLevelSubtitle) {
      this.winLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
    if (this.winCompletionTime) {
      this.winCompletionTime.textContent = this._formatTimer(elapsedSec);
    }
    if (this.winObjectivesSummary && progress) {
      this.winObjectivesSummary.textContent = `${progress.completedCount} / ${progress.totalCount}`;
    }
  }

  /** Populate LOSE summary modal before transitioning into LOSE state. */
  setLoseSummary({ levelId, elapsedSec, progress }) {
    const meta = getLevelMeta(levelId);
    if (this.loseLevelSubtitle) {
      this.loseLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
    if (this.loseElapsedTime) {
      this.loseElapsedTime.textContent = this._formatTimer(elapsedSec);
    }
    if (this.loseObjectivesSummary && progress) {
      this.loseObjectivesSummary.textContent = `${progress.completedCount} / ${progress.totalCount}`;
    }
  }
}
