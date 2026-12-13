import { AppStates } from '../core/StateMachine.js';
import { getLevelMeta } from '../levels/CampaignRegistry.js';
import { TutorialStages } from '../gameplay/TutorialSystem.js';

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
    this.winTag = document.getElementById('win-tag');
    this.winTitle = document.getElementById('win-title');
    this.winLevelSubtitle = document.getElementById('win-level-subtitle');
    this.winNewBestBadge = document.getElementById('win-new-best-badge');
    this.winMessage = document.getElementById('win-message');
    this.winScore = document.getElementById('win-score');
    this.winStars = document.getElementById('win-stars');
    this.winPrevBestScore = document.getElementById('win-prev-best-score');
    this.winCompletionTime = document.getElementById('win-completion-time');
    this.winTimeRemaining = document.getElementById('win-time-remaining');
    this.winObjectivesSummary = document.getElementById('win-objectives-summary');
    this.winNextButton = document.getElementById('win-btn-next');
    this.loseLevelSubtitle = document.getElementById('lose-level-subtitle');
    this.loseElapsedTime = document.getElementById('lose-elapsed-time');
    this.loseObjectivesSummary = document.getElementById('lose-objectives-summary');
    this.tutorialPanel = document.getElementById('tutorial-panel');
    this.tutorialTag = document.getElementById('tutorial-tag');
    this.tutorialTitle = document.getElementById('tutorial-title');
    this.tutorialMessage = document.getElementById('tutorial-message');
    this.tutorialTarget = document.getElementById('tutorial-target');
    this.tutorialProgress = document.getElementById('tutorial-progress');
    this.tutorialProgressBar = document.getElementById('tutorial-progress-bar');
    this.tutorialPrimaryButton = document.getElementById('tutorial-btn-primary');
    this.tutorialSkipButton = document.getElementById('tutorial-btn-skip');
    this.tutorialReplayButton = document.getElementById('tutorial-btn-replay');

    this._lastCircuitUiKey = '';
    this._lastObjectiveUiKey = '';

    this._bindNavigationEvents();
    this._bindHudAndPauseEvents();
    this._bindTutorialEvents();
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

    document.getElementById('win-btn-next')?.addEventListener('click', () => {
      this.callbacks.onNextLevel?.();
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

  _bindTutorialEvents() {
    this.tutorialPrimaryButton?.addEventListener('click', () => {
      this.callbacks.onStartTutorial?.();
    });
    this.tutorialSkipButton?.addEventListener('click', () => {
      this.callbacks.onSkipTutorial?.();
    });
    this.tutorialReplayButton?.addEventListener('click', () => {
      this.callbacks.onReplayTutorial?.();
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

  updateTutorial(tutorialState) {
    if (!this.tutorialPanel) return;
    const state = tutorialState?.stage;
    const isVisible = Boolean(tutorialState?.enabled);
    this.tutorialPanel.classList.toggle('hidden', !isVisible);
    if (!isVisible) return;

    const content = this._getTutorialContent(state);
    this.tutorialTag.textContent = content.tag;
    this.tutorialTitle.textContent = content.title;
    this.tutorialMessage.textContent = content.message;
    this.tutorialTarget.textContent = content.target;
    this.tutorialProgress.textContent =
      `${tutorialState.progress.current} / ${tutorialState.progress.total}`;
    this.tutorialProgressBar.style.width =
      `${Math.round(tutorialState.progress.ratio * 100)}%`;

    this.tutorialPrimaryButton.textContent = content.primaryText;
    this.tutorialPrimaryButton.classList.toggle('hidden', !content.primaryText);
    this.tutorialSkipButton.classList.toggle('hidden', state === TutorialStages.COMPLETED);
    this.tutorialReplayButton.classList.toggle('hidden', state !== TutorialStages.COMPLETED);
  }

  hideTutorial() {
    if (this.tutorialPanel) this.tutorialPanel.classList.add('hidden');
  }

  _getTutorialContent(stage) {
    if (stage === TutorialStages.WELCOME) {
      return {
        tag: 'GUIDED START',
        title: 'WELCOME TO THE FOUNDRY',
        message: 'Maintain a positive and negative brush connection to power the commutator, direct the beam, and clear SLAG-1.',
        target: 'START TUTORIAL',
        primaryText: 'Start Tutorial'
      };
    }
    if (stage === TutorialStages.BRUSH_CONTROLS) {
      return {
        tag: 'STEP 2 • BRUSHES',
        title: 'OPERATE BOTH BRUSHES',
        message: 'Press 1 or 2 to toggle Brush 1 or Brush 2. Clicking a brush station also works. Toggle both brushes once.',
        target: '1 + 2 • TWO BRUSH STATIONS',
        primaryText: ''
      };
    }
    if (stage === TutorialStages.DC_POWER) {
      return {
        tag: 'STEP 3 • DC POWER',
        title: 'ESTABLISH A VALID DC LOOP',
        message: 'Amber (+) and cyan (−) contacts must both be active. Keep each brush engaged to reach VALID_DC.',
        target: 'WAIT FOR VALID DC',
        primaryText: ''
      };
    }
    if (stage === TutorialStages.MIRROR_CONTROLS) {
      return {
        tag: 'STEP 4 • MIRROR M1',
        title: 'ROTATE MIRROR SWITCH SW-1',
        message: 'Press Space or tap the SW-1 switch to rotate Mirror M1 clockwise by 45 degrees.',
        target: 'SPACE / TAP SW-1',
        primaryText: ''
      };
    }
    if (stage === TutorialStages.BEAM_REFLECTION) {
      return {
        tag: 'STEP 5 • BEAM',
        title: 'FOLLOW THE REFLECTED BEAM',
        message: 'The active beam follows Mirror M1. Adjust the mirror until the reflected path reaches SLAG-1.',
        target: 'BEAM CONTACT • SLAG-1',
        primaryText: ''
      };
    }
    if (stage === TutorialStages.SLAG_CLEARING) {
      return {
        tag: 'STEP 6 • SLAG',
        title: 'HEAT THE HARDENED CRUST',
        message: 'Keep VALID_DC active and the reflected beam on the crust. The heating ring will fill until SLAG-1 clears.',
        target: 'HEATING 0–100%',
        primaryText: ''
      };
    }
    if (stage === TutorialStages.OBJECTIVES) {
      return {
        tag: 'STEP 7 • OBJECTIVES',
        title: 'COMPLETE BOTH OBJECTIVES',
        message: 'Maintain VALID_DC and keep SLAG-1 cleared. The existing objective indicators track both goals.',
        target: '2 / 2 • NORMAL WIN',
        primaryText: ''
      };
    }
    return {
      tag: 'TUTORIAL COMPLETE',
      title: 'FOUNDRY TRAINING COMPLETE',
      message: 'You can replay this guide or continue normal Hall 01 controls.',
      target: 'CONTINUE WITHOUT DUPLICATE WIN',
      primaryText: ''
    };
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
      this.hudScore.textContent = Math.max(0, Math.round(Number(score) || 0)).toLocaleString();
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
  setWinSummary({
    levelId,
    score = 0,
    stars = 1,
    previousBestScore = 0,
    isNewBest = false,
    elapsedSec = 0,
    remainingSec = 0,
    progress = null,
    campaignCompleted = false
  }) {
    const meta = getLevelMeta(levelId);
    const isFinalCampaign = Number(levelId) === 10 && campaignCompleted;
    const clampedStars = Math.min(3, Math.max(0, Math.round(Number(stars) || 0)));

    if (this.winTag) {
      this.winTag.textContent = isFinalCampaign ? 'ALL 10 FOUNDRY HALLS CLEARED' : 'FOUNDRY HALL CLEARED';
    }
    if (this.winTitle) {
      this.winTitle.textContent = isFinalCampaign ? 'CAMPAIGN COMPLETE' : `LEVEL ${meta.id} COMPLETE`;
    }
    if (this.winLevelSubtitle) {
      this.winLevelSubtitle.textContent = `${meta.code} — ${meta.name}`;
    }
    if (this.winNewBestBadge) {
      this.winNewBestBadge.classList.toggle('hidden', !isNewBest);
    }
    if (this.winMessage) {
      this.winMessage.textContent = isFinalCampaign
        ? 'Final foundry stabilized and all 10 campaign halls cleared.'
        : 'Direct current stabilized and crusted slag cleared.';
    }
    if (this.winScore) {
      this.winScore.textContent = Math.max(0, Math.round(Number(score) || 0)).toLocaleString();
    }
    if (this.winStars) {
      this.winStars.textContent = `${'★'.repeat(clampedStars)}${'☆'.repeat(3 - clampedStars)} (${clampedStars}/3)`;
    }
    if (this.winPrevBestScore) {
      this.winPrevBestScore.textContent = previousBestScore > 0 ? previousBestScore.toLocaleString() : '—';
    }
    if (this.winCompletionTime) {
      this.winCompletionTime.textContent = this._formatTimer(elapsedSec);
    }
    if (this.winTimeRemaining) {
      this.winTimeRemaining.textContent = this._formatTimer(remainingSec);
    }
    if (this.winObjectivesSummary && progress) {
      this.winObjectivesSummary.textContent = `${progress.completedCount} / ${progress.totalCount}`;
    }
    if (this.winNextButton) {
      const nextId = Number(levelId) + 1;
      const canAdvance = nextId >= 2 && nextId <= 10 && this.saveManager.isLevelUnlocked(nextId);
      this.winNextButton.classList.toggle('hidden', !canAdvance);
      if (canAdvance) {
        const nextMeta = getLevelMeta(nextId);
        this.winNextButton.textContent = `Next Level (${nextMeta.code})`;
      }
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
