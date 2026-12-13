import { EventBus } from './core/EventBus.js';
import { GameLoop } from './core/GameLoop.js';
import { StateMachine, AppStates } from './core/StateMachine.js';
import { InputManager } from './core/InputManager.js';
import { CanvasRenderer, LOGICAL_WIDTH, LOGICAL_HEIGHT } from './render/CanvasRenderer.js';
import { CommutatorRotor } from './gameplay/CommutatorRotor.js';
import { BrushSystem } from './gameplay/BrushSystem.js';
import { MirrorSystem } from './gameplay/MirrorSystem.js';
import { CircuitSimulator, CircuitStates } from './gameplay/CircuitSimulator.js';
import { BeamSystem } from './gameplay/BeamSystem.js';
import { SlagSystem, SlagStates } from './gameplay/SlagSystem.js';
import { AudioSystem } from './audio/AudioSystem.js';
import { ObjectiveSystem } from './gameplay/ObjectiveSystem.js';
import { ScoringSystem } from './gameplay/ScoringSystem.js';
import { LevelTimer, DEFAULT_LEVEL_TIME_LIMIT_SEC } from './gameplay/LevelTimer.js';
import { CollisionSystem } from './gameplay/CollisionSystem.js';
import { SaveManager } from './storage/SaveManager.js';
import { getLevelMeta } from './levels/CampaignRegistry.js';
import { LevelLoader } from './levels/LevelLoader.js';
import { TutorialSystem } from './gameplay/TutorialSystem.js';
import { UIManager } from './ui/UIManager.js';
import { MenuController } from './ui/MenuController.js';
import { SettingsController } from './ui/SettingsController.js';
import { StatsController } from './ui/StatsController.js';

/**
 * Main application bootstrap: wires core engine, persistence, rendering,
 * and UI controllers while keeping simulation strictly separated from UI.
 */
class MoltenSlagApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    if (!this.canvas) {
      throw new Error('Required #game-canvas element not found.');
    }

    this.eventBus = new EventBus();
    this.saveManager = new SaveManager();
    this.levelLoader = new LevelLoader();
    this.stateMachine = new StateMachine(this.eventBus, AppStates.MENU);
    this.input = new InputManager(this.canvas, this.eventBus, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.renderer = new CanvasRenderer(this.canvas);

    this.session = {
      levelId: 1,
      score: 0
    };
    this.activeLevelConfig = null;
    this.activeRotor = null;
    this.brushSystem = null;
    this.mirrorSystem = null;
    this.circuitSimulator = null;
    this.beamSystem = null;
    this.slagSystem = null;
    this.objectiveSystem = null;
    this.scoringSystem = null;
    this.levelTimer = null;
    this.collisionSystem = null;
    this.tutorialSystem = null;
    this._tutorialMode = 'skipped';
    this._runOutcomeRecorded = false;
    this._hoveredBrushId = null;
    this._hoveredSwitchId = null;
    this._lastSwitchClickMs = 0;
    this._prevCircuitAudioState = null;
    this._prevSlagStates = new Map();

    const initialSettings = this.saveManager.getSettings();
    this.audioSystem = new AudioSystem(initialSettings);
    this.renderer.setReducedParticles(initialSettings.reducedParticles);
    this.renderer.setScreenShake(initialSettings.screenShake);

    this.uiManager = new UIManager(this.stateMachine, this.eventBus, this.saveManager, {
      onTogglePause: () => this.togglePause(),
      onRestartLevel: () => this.restartLevel(),
      onNextLevel: () => this.nextLevel(),
      onExitLevel: () => this.exitLevel(),
      onStartTutorial: () => this.startTutorial(),
      onSkipTutorial: () => this.skipTutorial(),
      onReplayTutorial: () => this.replayTutorial()
    });

    this.menuController = new MenuController(
      this.stateMachine,
      this.eventBus,
      this.saveManager,
      (levelId) => this.launchLevel(levelId)
    );
    this.settingsController = new SettingsController(this.eventBus, this.saveManager);
    this.statsController = new StatsController(this.eventBus, this.saveManager);

    this.loop = new GameLoop({
      fixedDt: 1 / 60,
      update: (dt) => this.update(dt),
      render: (alpha, elapsedSec) => this.render(alpha, elapsedSec)
    });

    this._bindGlobalEvents();
    this.uiManager.syncToState(this.stateMachine.current);
    this.loop.start();
  }

  _bindGlobalEvents() {
    this.eventBus.on('settings:changed', (settings) => {
      this.renderer.setReducedParticles(settings.reducedParticles);
      this.renderer.setScreenShake(settings.screenShake);
      this.audioSystem.applySettings(settings);
    });

    document.addEventListener('click', (event) => {
      const target = event.target?.closest?.(
        '.menu-shell button, .menu-shell .level-card.unlocked, .menu-shell .preview-item.unlocked, .modal-overlay button, .tutorial-panel button, .hud-actions button'
      );
      if (target) {
        this.audioSystem.playMenuClick();
      }
    });

    this.eventBus.on('state:changed', ({ prevState, nextState }) => {
      // Ensure canvas backing store matches new CSS layout dimensions on state switch
      requestAnimationFrame(() => this.renderer.resize());
      this.loop.setPaused(false);
      this.input.clearTransientState();
      this.audioSystem.setGameplayActive(nextState === AppStates.PLAYING);

      if (prevState === AppStates.PLAYING && nextState === AppStates.PAUSED) {
        this.audioSystem.playPause(true);
      } else if (prevState === AppStates.PAUSED && nextState === AppStates.PLAYING) {
        this.audioSystem.playPause(false);
      }

      if (nextState !== AppStates.PLAYING) {
        this.renderer.resetScreenShake();
        this._hoveredBrushId = null;
        this._hoveredSwitchId = null;
        this.canvas.style.cursor = 'default';
        this.uiManager.hideTutorial();
      } else if (this.tutorialSystem) {
        this.uiManager.updateTutorial(this.tutorialSystem.getState());
      }

      if (nextState === AppStates.PAUSED) {
        const fallbackDuration = this.activeLevelConfig?.timeLimitSec ?? DEFAULT_LEVEL_TIME_LIMIT_SEC;
        this.uiManager.updateHud({
          remainingSec: this.levelTimer ? this.levelTimer.remainingSec : fallbackDuration,
          isLowTime: this.levelTimer ? this.levelTimer.isLowTime() : false,
          score: this.session.score,
          pointer: this.input.pointer
        });
      }
    });

    this.eventBus.on('input:keydown', ({ code, repeat, consume }) => {
      if (repeat) return;
      const state = this.stateMachine.current;

      if ((code === 'Escape' || code === 'KeyP') &&
        (state === AppStates.PLAYING || state === AppStates.PAUSED)) {
        consume();
        this.togglePause();
        return;
      }

      if (
        code === 'KeyR' &&
        (state === AppStates.PLAYING ||
          state === AppStates.PAUSED ||
          state === AppStates.WIN ||
          state === AppStates.LOSE)
      ) {
        consume();
        this.restartLevel();
        return;
      }

      if (state !== AppStates.PLAYING) return;

      if (code === 'Digit1' && this._toggleBrushByIndex(0)) {
        consume();
      } else if (code === 'Digit2' && this._toggleBrushByIndex(1)) {
        consume();
      } else if (code === 'Space' && this._togglePrimarySwitch()) {
        consume();
      }
    });

    this.eventBus.on('input:pointermove', ({ x, y }) => {
      if (this.stateMachine.current !== AppStates.PLAYING) {
        this._hoveredBrushId = null;
        this._hoveredSwitchId = null;
        this.canvas.style.cursor = 'default';
        return;
      }
      const hitBrush = this.brushSystem?.getBrushAtPoint(x, y) ?? null;
      const hitSwitch = !hitBrush ? (this.mirrorSystem?.getSwitchAtPoint(x, y) ?? null) : null;
      this._hoveredBrushId = hitBrush ? hitBrush.id : null;
      this._hoveredSwitchId = hitSwitch ? hitSwitch.id : null;
      this.canvas.style.cursor = (hitBrush || hitSwitch) ? 'pointer' : 'default';
    });

    this.eventBus.on('input:pointerdown', ({ x, y, button }) => {
      if (button !== 0 || this.stateMachine.current !== AppStates.PLAYING) {
        return;
      }
      const hitBrush = this.brushSystem?.getBrushAtPoint(x, y) ?? null;
      if (hitBrush) {
        const engaged = this.brushSystem.toggleBrush(hitBrush.id);
        if (engaged !== null) {
          this.audioSystem.playBrushToggle(engaged);
          this.scoringSystem?.recordBrushToggle();
        }
        this.tutorialSystem?.recordBrushInteraction(hitBrush.id);
        this.brushSystem.update(this.activeRotor, 0);
        this._syncCircuitInstant();
        return;
      }

      const hitSwitch = this.mirrorSystem?.getSwitchAtPoint(x, y) ?? null;
      if (hitSwitch) {
        const now = performance.now();
        if (now - this._lastSwitchClickMs < 40) return;
        this._lastSwitchClickMs = now;
        const rotated = this.mirrorSystem.toggleSwitch(hitSwitch.id);
        if (rotated.length > 0) {
          this.audioSystem.playMirrorSwitch();
          this.scoringSystem?.recordSwitchToggle();
        }
        this.tutorialSystem?.recordMirrorInteraction(hitSwitch.id);
        this._syncBeamInstant();
      }
    });
  }

  _toggleBrushByIndex(index) {
    const brushes = this.brushSystem?.getAllBrushes() ?? [];
    const brush = brushes[index];
    if (!brush || !brush.active) return false;
    const engaged = this.brushSystem.toggleBrush(brush.id);
    if (engaged !== null) {
      this.audioSystem.playBrushToggle(engaged);
      this.scoringSystem?.recordBrushToggle();
    }
    this.tutorialSystem?.recordBrushInteraction(brush.id);
    this.brushSystem.update(this.activeRotor, 0);
    this._syncCircuitInstant();
    return true;
  }

  _togglePrimarySwitch() {
    const sw = this.mirrorSystem?.getAllSwitches().find((item) => item.active);
    if (!sw) return false;
    const rotated = this.mirrorSystem.toggleSwitch(sw.id);
    if (rotated.length > 0) {
      this.audioSystem.playMirrorSwitch();
      this.scoringSystem?.recordSwitchToggle();
    }
    this.tutorialSystem?.recordMirrorInteraction(sw.id);
    this._syncBeamInstant();
    return true;
  }

  launchLevel(levelId) {
    let levelConfig;
    try {
      levelConfig = this.levelLoader.loadLevel(levelId);
    } catch (error) {
      console.error(`[MoltenSlagApp] Failed to load level "${levelId}":`, error);
      this.eventBus.emit('level:load-error', { levelId, error });
      return false;
    }

    if (!this.saveManager.isLevelUnlocked(levelConfig.id)) return false;

    this._tutorialMode = levelConfig.id === 1 ? 'tutorial' : 'skipped';
    try {
      this._initializeLevelFromConfig(levelConfig);
    } catch (error) {
      console.error(`[MoltenSlagApp] Failed to initialize level "${levelId}":`, error);
      this.eventBus.emit('level:init-error', { levelId, error });
      this._clearGameplayLevel();
      return false;
    }

    this.saveManager.recordRunStarted();
    this.stateMachine.clearHistory();
    this.uiManager.setActiveLevel(this.session.levelId, levelConfig);
    this.uiManager.updateHud({
      remainingSec: this.levelTimer.remainingSec,
      isLowTime: this.levelTimer.isLowTime(),
      score: 0,
      pointer: this.input.pointer
    });
    this.uiManager.updateCircuitHud(this.circuitSimulator.getCircuitState());
    this.uiManager.updateObjectiveHud(
      this.objectiveSystem.getObjectives(),
      this.objectiveSystem.getProgress()
    );
    this.stateMachine.transition(AppStates.PLAYING, { pushHistory: false });
    this.uiManager.updateTutorial(this.tutorialSystem.getState());
    return true;
  }

  startTutorial() {
    if (this.stateMachine.current !== AppStates.PLAYING) return;
    this._tutorialMode = 'tutorial';
    if (this.tutorialSystem?.start()) {
      this.uiManager.updateTutorial(this.tutorialSystem.getState());
    }
  }

  skipTutorial() {
    this._tutorialMode = 'skipped';
    this.tutorialSystem?.skip();
    this.uiManager.hideTutorial();
  }

  replayTutorial() {
    this._tutorialMode = 'tutorial';
    this.restartLevel();
  }

  _initializeLevelFromConfig(levelConfig) {
    this.renderer.resetGameplayEffects();
    this.activeLevelConfig = levelConfig;
    this.session.levelId = levelConfig.id;
    this.session.score = 0;

    this.activeRotor = new CommutatorRotor(levelConfig.rotor);
    this.brushSystem = new BrushSystem(levelConfig.brushes);
    this.brushSystem.update(this.activeRotor, 0);

    this.mirrorSystem = new MirrorSystem({
      mirrors: levelConfig.mirrors,
      switches: levelConfig.switches,
      animationDuration: levelConfig.mirrorAnimationDuration
    });

    this.circuitSimulator = new CircuitSimulator({
      eventBus: this.eventBus,
      ...levelConfig.circuit
    });
    this.circuitSimulator.update(this.brushSystem, 0);

    this.beamSystem = new BeamSystem(levelConfig.beam);
    this.beamSystem.update(this.mirrorSystem, this.circuitSimulator.getCircuitState());

    this.slagSystem = new SlagSystem(levelConfig.slag);
    this.objectiveSystem = new ObjectiveSystem({
      objectives: levelConfig.objectives,
      eventBus: this.eventBus
    });
    this.scoringSystem = new ScoringSystem();
    this._runOutcomeRecorded = false;
    this.levelTimer = new LevelTimer({
      durationSec: levelConfig.timeLimitSec,
      lowTimeThresholdSec: levelConfig.lowTimeThresholdSec,
      eventBus: this.eventBus
    });
    this.collisionSystem = new CollisionSystem();
    this.tutorialSystem = new TutorialSystem({
      enabled: this._tutorialMode !== 'skipped'
    });

    this._hoveredBrushId = null;
    this._hoveredSwitchId = null;
    this._lastSwitchClickMs = 0;
    this._prevCircuitAudioState = this.circuitSimulator.getCircuitState().state;
    this._prevSlagStates.clear();
    for (const item of this.slagSystem.getAllSlag()) {
      this._prevSlagStates.set(item.id, item.state);
    }
    this.canvas.style.cursor = 'default';
  }

  _clearGameplayLevel() {
    this.renderer.resetGameplayEffects();
    this.audioSystem.setGameplayActive(false);
    this.activeLevelConfig = null;
    this.activeRotor = null;
    this.brushSystem = null;
    this.mirrorSystem = null;
    this.circuitSimulator = null;
    this.beamSystem = null;
    this.slagSystem = null;
    this.objectiveSystem = null;
    this.scoringSystem = null;
    this.levelTimer = null;
    this.collisionSystem = null;
    this.tutorialSystem = null;
    this._runOutcomeRecorded = false;
    this._hoveredBrushId = null;
    this._hoveredSwitchId = null;
    this._lastSwitchClickMs = 0;
    this._prevCircuitAudioState = null;
    this._prevSlagStates.clear();
    this.canvas.style.cursor = 'default';
  }

  _syncCircuitInstant() {
    if (!this.circuitSimulator) return;
    this.circuitSimulator.update(this.brushSystem, 0);
    this.beamSystem?.update(this.mirrorSystem, this.circuitSimulator.getCircuitState());
    this.uiManager.updateCircuitHud(this.circuitSimulator.getCircuitState());
  }

  _syncBeamInstant() {
    if (!this.beamSystem) return;
    this.beamSystem.update(
      this.mirrorSystem,
      this.circuitSimulator ? this.circuitSimulator.getCircuitState() : null
    );
  }

  togglePause() {
    const state = this.stateMachine.current;
    if (state === AppStates.PLAYING) {
      this.stateMachine.transition(AppStates.PAUSED, { pushHistory: false });
    } else if (state === AppStates.PAUSED) {
      this.stateMachine.transition(AppStates.PLAYING, { pushHistory: false });
    }
  }

  _recordAbandonIfNeeded() {
    if (this._runOutcomeRecorded || !this.activeLevelConfig) return;
    const state = this.stateMachine.current;
    if (state !== AppStates.PLAYING && state !== AppStates.PAUSED) return;
    this._runOutcomeRecorded = true;
    const slagItems = this.slagSystem ? this.slagSystem.getAllSlag() : [];
    const slagCleared = slagItems.filter((item) => item.state === SlagStates.CLEARED).length;
    const validDcDuration = this.circuitSimulator ? this.circuitSimulator.getCircuitState().validDcDuration : 0;
    const actions = this.scoringSystem ? this.scoringSystem.getActionCounts() : { brushRepositions: 0, switchesToggled: 0 };
    this.saveManager.recordRunAbandon({
      slagCleared,
      validDcDuration,
      brushRepositions: actions.brushRepositions,
      switchesToggled: actions.switchesToggled
    });
    this.session.score = 0;
  }

  restartLevel() {
    if (!this.activeLevelConfig) return;
    this._recordAbandonIfNeeded();
    const levelId = this.activeLevelConfig.id;
    let levelConfig;
    try {
      levelConfig = this.levelLoader.loadLevel(levelId);
      this._initializeLevelFromConfig(levelConfig);
    } catch (error) {
      console.error(`[MoltenSlagApp] Failed to restart level "${levelId}":`, error);
      this.eventBus.emit('level:restart-error', { levelId, error });
      return;
    }
    this.saveManager.recordRunStarted();
    this.eventBus.emit('save:updated');
    const durationSec = levelConfig.timeLimitSec;
    this.uiManager.updateHud({
      remainingSec: this.levelTimer ? this.levelTimer.remainingSec : durationSec,
      isLowTime: this.levelTimer ? this.levelTimer.isLowTime() : false,
      score: 0,
      pointer: this.input.pointer
    });
    this.uiManager.updateCircuitHud(this.circuitSimulator?.getCircuitState() ?? null);
    this.uiManager.updateObjectiveHud(
      this.objectiveSystem ? this.objectiveSystem.getObjectives() : [],
      this.objectiveSystem ? this.objectiveSystem.getProgress() : null
    );
    this.uiManager.updateTutorial(this.tutorialSystem?.getState() ?? null);
    const curState = this.stateMachine.current;
    if (curState === AppStates.PAUSED || curState === AppStates.WIN || curState === AppStates.LOSE) {
      this.stateMachine.transition(AppStates.PLAYING, { pushHistory: false });
    }
  }

  nextLevel() {
    const currentId = Number(this.session.levelId);
    if (!Number.isInteger(currentId) || currentId < 1 || currentId >= 10) {
      return false;
    }
    const nextId = currentId + 1;
    if (!this.saveManager.isLevelUnlocked(nextId)) {
      return false;
    }
    return this.launchLevel(nextId);
  }

  exitLevel() {
    this._recordAbandonIfNeeded();
    this.session.score = 0;
    this.renderer.resetGameplayEffects();
    this.activeLevelConfig = null;
    this.activeRotor = null;
    this.brushSystem = null;
    this.mirrorSystem = null;
    this.circuitSimulator = null;
    this.beamSystem = null;
    this.slagSystem = null;
    this.objectiveSystem = null;
    this.scoringSystem = null;
    this.levelTimer = null;
    this.collisionSystem = null;
    this.tutorialSystem = null;
    this._runOutcomeRecorded = false;
    this._hoveredBrushId = null;
    this._hoveredSwitchId = null;
    this._lastSwitchClickMs = 0;
    this._prevCircuitAudioState = null;
    this._prevSlagStates.clear();
    this.audioSystem.setGameplayActive(false);
    this.canvas.style.cursor = 'default';
    this.uiManager.updateHud({
      remainingSec: DEFAULT_LEVEL_TIME_LIMIT_SEC,
      isLowTime: false,
      score: 0,
      pointer: this.input.pointer
    });
    this.uiManager.updateCircuitHud(null);
    this.uiManager.updateObjectiveHud([], null);
    this.uiManager.hideTutorial();
    this.stateMachine.clearHistory();
    this.stateMachine.transition(AppStates.DASHBOARD, { pushHistory: false });
  }

  _handleLevelWin() {
    if (
      this.stateMachine.current !== AppStates.PLAYING ||
      !this.objectiveSystem?.isComplete() ||
      this._runOutcomeRecorded
    ) {
      return;
    }
    this._runOutcomeRecorded = true;

    const slagItems = this.slagSystem ? this.slagSystem.getAllSlag() : [];
    const circuitState = this.circuitSimulator ? this.circuitSimulator.getCircuitState() : null;
    const elapsedSec = this.levelTimer ? this.levelTimer.elapsedSec : 0;
    const remainingSec = this.levelTimer ? this.levelTimer.remainingSec : 0;
    const timeLimitSec = this.activeLevelConfig?.timeLimitSec ?? DEFAULT_LEVEL_TIME_LIMIT_SEC;

    const evaluation = this.scoringSystem.evaluateCompletion({
      levelId: this.session.levelId,
      timeLimitSec,
      elapsedSec,
      remainingSec,
      slagItems,
      circuitState
    });
    this.session.score = evaluation.score;

    const winRecord = this.saveManager.recordRunWin({
      levelId: this.session.levelId,
      evaluation
    });
    this.eventBus.emit('save:updated');

    const isFinalCampaign = this.session.levelId === 10 || Boolean(winRecord?.campaignCompleted);
    this.renderer.resetScreenShake();
    this.audioSystem.setGameplayActive(false);
    this.audioSystem.playWin(isFinalCampaign);
    this.uiManager.updateHud({
      remainingSec,
      isLowTime: false,
      score: this.session.score,
      pointer: this.input.pointer
    });
    this.uiManager.setWinSummary({
      levelId: this.session.levelId,
      score: evaluation.score,
      stars: evaluation.stars,
      performancePct: evaluation.performancePct,
      previousBestScore: winRecord?.previousBestScore ?? 0,
      isNewBest: Boolean(winRecord?.isNewBest),
      elapsedSec,
      remainingSec,
      progress: this.objectiveSystem.getProgress(),
      campaignCompleted: isFinalCampaign
    });
    this.stateMachine.transition(AppStates.WIN, { pushHistory: false });
  }

  _handleLevelLose() {
    if (
      this.stateMachine.current !== AppStates.PLAYING ||
      this.objectiveSystem?.isComplete() ||
      this._runOutcomeRecorded
    ) {
      return;
    }
    this._runOutcomeRecorded = true;

    const slagItems = this.slagSystem ? this.slagSystem.getAllSlag() : [];
    const slagCleared = slagItems.filter((item) => item.state === SlagStates.CLEARED).length;
    const validDcDuration = this.circuitSimulator ? this.circuitSimulator.getCircuitState().validDcDuration : 0;
    const actions = this.scoringSystem ? this.scoringSystem.getActionCounts() : { brushRepositions: 0, switchesToggled: 0 };

    // Failed attempts earn zero score and zero stars
    this.session.score = 0;
    this.saveManager.recordRunLoss({
      slagCleared,
      validDcDuration,
      brushRepositions: actions.brushRepositions,
      switchesToggled: actions.switchesToggled
    });
    this.eventBus.emit('save:updated');

    const fallbackDuration = this.activeLevelConfig?.timeLimitSec ?? DEFAULT_LEVEL_TIME_LIMIT_SEC;
    this.renderer.resetScreenShake();
    this.audioSystem.setGameplayActive(false);
    this.audioSystem.playLose();
    this.uiManager.updateHud({
      remainingSec: 0,
      isLowTime: true,
      score: 0,
      pointer: this.input.pointer
    });
    this.uiManager.setLoseSummary({
      levelId: this.session.levelId,
      elapsedSec: this.levelTimer ? this.levelTimer.elapsedSec : fallbackDuration,
      progress: this.objectiveSystem?.getProgress() ?? null
    });
    this.stateMachine.transition(AppStates.LOSE, { pushHistory: false });
  }

  update(dt) {
    const state = this.stateMachine.current;

    if (state !== AppStates.PAUSED && state !== AppStates.WIN && state !== AppStates.LOSE) {
      this.renderer.updateAmbient(dt);
    }

    if (state === AppStates.PLAYING) {
      this.renderer.updateShake(dt);
      this.activeRotor?.update(dt);
      this.brushSystem?.update(this.activeRotor, dt);
      this.mirrorSystem?.update(dt);
      this.circuitSimulator?.update(this.brushSystem, dt);
      const circuitState = this.circuitSimulator?.getCircuitState() ?? null;
      if (circuitState && circuitState.state !== this._prevCircuitAudioState) {
        if (circuitState.state === CircuitStates.VALID_DC && this._prevCircuitAudioState !== null) {
          this.audioSystem.playCircuitValid();
        } else if (circuitState.state === CircuitStates.SHORT_CIRCUIT) {
          this.renderer.triggerScreenShake(3.5, 0.16);
        }
        this._prevCircuitAudioState = circuitState.state;
      }

      const beamState = this.beamSystem ? this.beamSystem.getBeamState() : null;
      this.beamSystem?.update(this.mirrorSystem, circuitState);
      const updatedBeamState = this.beamSystem ? this.beamSystem.getBeamState() : beamState;
      this.slagSystem?.update(dt, updatedBeamState, circuitState);
      const slagItems = this.slagSystem ? this.slagSystem.getAllSlag() : [];

      let clearedThisTick = false;
      let heatingThisTick = false;
      for (const item of slagItems) {
        const prevSlagState = this._prevSlagStates.get(item.id);
        if (item.state === SlagStates.CLEARED && prevSlagState && prevSlagState !== SlagStates.CLEARED) {
          clearedThisTick = true;
        }
        if (item.isHeating) {
          heatingThisTick = true;
        }
        this._prevSlagStates.set(item.id, item.state);
      }
      if (clearedThisTick) {
        this.audioSystem.playSlagCleared();
        this.renderer.triggerScreenShake(5.5, 0.22);
      } else if (heatingThisTick) {
        this.audioSystem.playSlagHeating();
      }
      this.collisionSystem?.detectGameplayCollisions({
        rotor: this.activeRotor,
        brushes: this.brushSystem ? this.brushSystem.getAllBrushes() : [],
        mirrors: this.mirrorSystem ? this.mirrorSystem.getAllMirrors() : [],
        switches: this.mirrorSystem ? this.mirrorSystem.getAllSwitches() : [],
        slagItems,
        beamState: updatedBeamState
      });
      this.objectiveSystem?.update({
        circuitState,
        slagItems
      });

      if (this.scoringSystem) {
        this.session.score = this.scoringSystem.computeLiveScore({ slagItems, circuitState });
      }

      this.uiManager.updateCircuitHud(circuitState);
      if (this.tutorialSystem) {
        this.tutorialSystem.update({
          applicationState: state,
          circuitState,
          beamState: updatedBeamState,
          slagItems,
          objectiveProgress: this.objectiveSystem?.getProgress() ?? null
        });
        this.uiManager.updateTutorial(this.tutorialSystem.getState());
      }
      if (this.objectiveSystem) {
        this.uiManager.updateObjectiveHud(
          this.objectiveSystem.getObjectives(),
          this.objectiveSystem.getProgress()
        );
        if (this.objectiveSystem.isComplete()) {
          const fallbackDuration = this.activeLevelConfig?.timeLimitSec ?? DEFAULT_LEVEL_TIME_LIMIT_SEC;
          this.uiManager.updateHud({
            remainingSec: this.levelTimer ? this.levelTimer.remainingSec : fallbackDuration,
            isLowTime: this.levelTimer ? this.levelTimer.isLowTime() : false,
            score: this.session.score,
            pointer: this.input.pointer
          });
          this._handleLevelWin();
          this.input.endTick();
          return;
        }
      }

      const justExpired = this.levelTimer?.update(dt, this.stateMachine.current) ?? false;
      const fallbackDuration = this.activeLevelConfig?.timeLimitSec ?? DEFAULT_LEVEL_TIME_LIMIT_SEC;
      this.uiManager.updateHud({
        remainingSec: this.levelTimer ? this.levelTimer.remainingSec : fallbackDuration,
        isLowTime: this.levelTimer ? this.levelTimer.isLowTime() : false,
        score: this.session.score,
        pointer: this.input.pointer
      });

      if (justExpired || this.levelTimer?.expired) {
        this._handleLevelLose();
      }
    }

    this.input.endTick();
  }

  render(alpha, elapsedSec) {
    const state = this.stateMachine.current;
    const isFrozen = state === AppStates.PAUSED || state === AppStates.WIN || state === AppStates.LOSE;
    const isGameScreen = state === AppStates.PLAYING || isFrozen;

    this.renderer.render({
      isGameScreen,
      isPaused: isFrozen,
      levelMeta: this.activeLevelConfig ?? getLevelMeta(this.session.levelId),
      rotor: this.activeRotor,
      brushes: this.brushSystem ? this.brushSystem.getAllBrushes() : null,
      hoveredBrushId: this._hoveredBrushId,
      mirrors: this.mirrorSystem ? this.mirrorSystem.getAllMirrors() : null,
      switches: this.mirrorSystem ? this.mirrorSystem.getAllSwitches() : null,
      hoveredSwitchId: this._hoveredSwitchId,
      circuit: this.circuitSimulator ? this.circuitSimulator.getCircuitState() : null,
      beam: this.beamSystem ? this.beamSystem.getBeamState() : null,
      slag: this.slagSystem ? this.slagSystem.getAllSlag() : null,
      alpha,
      pointer: this.input.pointer,
      elapsedSec
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__moltenSlagApp = new MoltenSlagApp();
});
