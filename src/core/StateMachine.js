/**
 * Application-level state machine managing menu screens and gameplay states,
 * with navigation history support for Back navigation.
 */
export const AppStates = Object.freeze({
  MENU: 'MENU',
  DASHBOARD: 'DASHBOARD',
  LEVEL_SELECT: 'LEVEL_SELECT',
  STATS: 'STATS',
  SETTINGS: 'SETTINGS',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  CREDITS: 'CREDITS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WIN: 'WIN',
  LOSE: 'LOSE'
});

const MENU_STATES = new Set([
  AppStates.MENU,
  AppStates.DASHBOARD,
  AppStates.LEVEL_SELECT,
  AppStates.STATS,
  AppStates.SETTINGS,
  AppStates.HOW_TO_PLAY,
  AppStates.CREDITS
]);

export class StateMachine {
  /**
   * @param {import('./EventBus.js').EventBus} eventBus
   * @param {string} [initialState=AppStates.MENU]
   */
  constructor(eventBus, initialState = AppStates.MENU) {
    this.eventBus = eventBus;
    this._current = initialState;
    /** @type {string[]} */
    this._history = [];
    /** @type {Map<string, { onEnter?: Function, onExit?: Function }>} */
    this._hooks = new Map();
  }

  get current() {
    return this._current;
  }

  get canGoBack() {
    return this._history.length > 0;
  }

  /**
   * Register optional lifecycle callbacks for a state.
   * @param {string} state
   * @param {{ onEnter?: Function, onExit?: Function }} hooks
   */
  register(state, hooks) {
    this._hooks.set(state, hooks);
  }

  /**
   * Transition to a target state.
   * @param {string} nextState
   * @param {{ pushHistory?: boolean, context?: Object }} [options]
   */
  transition(nextState, { pushHistory = true, context = null } = {}) {
    if (!Object.values(AppStates).includes(nextState)) {
      throw new Error(`Unknown application state: ${nextState}`);
    }
    if (nextState === this._current) return;

    const prevState = this._current;

    if (nextState === AppStates.MENU) {
      this._history.length = 0;
    } else if (pushHistory && MENU_STATES.has(prevState) && MENU_STATES.has(nextState)) {
      if (this._history.includes(AppStates.PAUSED) && nextState !== AppStates.SETTINGS) {
        this._history.length = 0;
      } else {
        this._history.push(prevState);
      }
    } else if (pushHistory && prevState === AppStates.PAUSED && nextState === AppStates.SETTINGS) {
      this._history.push(AppStates.PAUSED);
    }

    this._hooks.get(prevState)?.onExit?.(nextState, context);
    this._current = nextState;
    this._hooks.get(nextState)?.onEnter?.(prevState, context);

    this.eventBus.emit('state:changed', {
      prevState,
      nextState,
      context
    });
  }

  /**
   * Navigate back to the previous recorded state, defaulting to MENU.
   */
  back() {
    if (this._history.length === 0) {
      if (this._current !== AppStates.MENU) {
        this.transition(AppStates.MENU, { pushHistory: false });
      }
      return;
    }
    const target = this._history.pop();
    this.transition(target, { pushHistory: false });
  }

  /** Clear recorded back-navigation stack. */
  clearHistory() {
    this._history.length = 0;
  }
}
