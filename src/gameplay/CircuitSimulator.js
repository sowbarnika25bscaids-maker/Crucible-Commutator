import { clamp } from '../core/MathUtils.js';
import { BrushContactStatus } from './BrushSystem.js';

export const CircuitStates = Object.freeze({
  DISCONNECTED: 'DISCONNECTED',
  POSITIVE_ONLY: 'POSITIVE_ONLY',
  NEGATIVE_ONLY: 'NEGATIVE_ONLY',
  VALID_DC: 'VALID_DC',
  SHORT_CIRCUIT: 'SHORT_CIRCUIT'
});

const CONNECTION_LABELS = Object.freeze({
  [CircuitStates.DISCONNECTED]: 'NO CONTACT',
  [CircuitStates.POSITIVE_ONLY]: 'PARTIAL (+)',
  [CircuitStates.NEGATIVE_ONLY]: 'PARTIAL (−)',
  [CircuitStates.VALID_DC]: 'CLOSED DC LOOP',
  [CircuitStates.SHORT_CIRCUIT]: 'POLARITY FAULT'
});

/**
 * Reusable Direct Current (DC) circuit simulator.
 * Evaluates active/engaged brush polarity contacts from BrushSystem,
 * computes power output and stability over delta time, and emits
 * EventBus notifications only on meaningful state/value changes.
 */
export class CircuitSimulator {
  /**
   * @param {Object} [config]
   * @param {import('../core/EventBus.js').EventBus | null} [config.eventBus=null]
   * @param {number} [config.maxPowerOutput=120] Power output in kW during VALID_DC
   * @param {number} [config.initialStability=60] Starting stability percentage [0..100]
   * @param {number} [config.stabilityGainRate=12] Stability gain per second during VALID_DC
   * @param {number} [config.stabilityDecayRate=8] Stability loss per second during disconnected/partial
   * @param {number} [config.shortCircuitDecayRate=18] Stability loss per second during SHORT_CIRCUIT
   */
  constructor({
    eventBus = null,
    maxPowerOutput = 120,
    initialStability = 60,
    stabilityGainRate = 12,
    stabilityDecayRate = 8,
    shortCircuitDecayRate = 18
  } = {}) {
    this.eventBus = eventBus;
    this.maxPowerOutput = Math.max(0, Number(maxPowerOutput) || 120);
    this.initialStability = clamp(Number(initialStability) || 60, 0, 100);
    this.stabilityGainRate = Math.max(0, Number(stabilityGainRate) || 12);
    this.stabilityDecayRate = Math.max(0, Number(stabilityDecayRate) || 8);
    this.shortCircuitDecayRate = Math.max(0, Number(shortCircuitDecayRate) || 18);

    this.state = CircuitStates.DISCONNECTED;
    this.positiveContactDetected = false;
    this.negativeContactDetected = false;
    this.positiveContactCount = 0;
    this.negativeContactCount = 0;
    this.powerOutput = 0;
    this.stability = this.initialStability;
    this.validDcDuration = 0;
    this.isConnected = false;
    this.connectionStatus = CONNECTION_LABELS[CircuitStates.DISCONNECTED];

    this._lastEmittedStability = Math.round(this.stability);
  }

  /**
   * Evaluate brush contacts and advance power/stability simulation.
   * @param {import('./BrushSystem.js').BrushSystem | null} brushSystem
   * @param {number} [dt=0] Fixed simulation delta time in seconds
   */
  update(brushSystem, dt = 0) {
    const brushes = brushSystem ? brushSystem.getAllBrushes() : [];

    let posCount = 0;
    let negCount = 0;

    for (const brush of brushes) {
      // Only active, engaged brushes in actual segment contact count
      if (!brush.active || !brush.engaged || !brush.inContact) {
        continue;
      }

      // DEAD_GAP, COOLING_VENT, and NONE do not count as valid polarity
      if (brush.contactStatus === BrushContactStatus.POSITIVE) {
        posCount += 1;
      } else if (brush.contactStatus === BrushContactStatus.NEGATIVE) {
        negCount += 1;
      }
    }

    const nextState = this._resolveCircuitState(posCount, negCount);
    const prevState = this.state;
    const prevPower = this.powerOutput;

    this.positiveContactCount = posCount;
    this.negativeContactCount = negCount;
    this.positiveContactDetected = posCount > 0;
    this.negativeContactDetected = negCount > 0;
    this.state = nextState;
    this.isConnected = nextState === CircuitStates.VALID_DC;
    this.connectionStatus = CONNECTION_LABELS[nextState];
    this.powerOutput = this.isConnected ? this.maxPowerOutput : 0;

    if (dt > 0) {
      if (this.isConnected) {
        this.validDcDuration += dt;
        this.stability = clamp(this.stability + this.stabilityGainRate * dt, 0, 100);
      } else if (nextState === CircuitStates.SHORT_CIRCUIT) {
        this.stability = clamp(this.stability - this.shortCircuitDecayRate * dt, 0, 100);
      } else {
        this.stability = clamp(this.stability - this.stabilityDecayRate * dt, 0, 100);
      }
    }

    this._emitChanges(prevState, prevPower);
  }

  _resolveCircuitState(posCount, negCount) {
    if (posCount > 0 && negCount > 0) {
      return CircuitStates.VALID_DC;
    }
    if (posCount >= 2 || negCount >= 2) {
      return CircuitStates.SHORT_CIRCUIT;
    }
    if (posCount === 1) {
      return CircuitStates.POSITIVE_ONLY;
    }
    if (negCount === 1) {
      return CircuitStates.NEGATIVE_ONLY;
    }
    return CircuitStates.DISCONNECTED;
  }

  _emitChanges(prevState, prevPower) {
    if (!this.eventBus) return;

    if (this.state !== prevState) {
      this.eventBus.emit('circuit:state-changed', {
        prevState,
        state: this.state,
        positiveContactDetected: this.positiveContactDetected,
        negativeContactDetected: this.negativeContactDetected,
        connectionStatus: this.connectionStatus
      });
    }

    if (this.powerOutput !== prevPower) {
      this.eventBus.emit('circuit:power-updated', {
        powerOutput: this.powerOutput,
        state: this.state
      });
    }

    const roundedStability = Math.round(this.stability);
    if (roundedStability !== this._lastEmittedStability) {
      this._lastEmittedStability = roundedStability;
      this.eventBus.emit('circuit:stability-updated', {
        stability: this.stability,
        roundedStability
      });
    }
  }

  /** Return shallow snapshot of all circuit telemetry. */
  getCircuitState() {
    return {
      state: this.state,
      positiveContactDetected: this.positiveContactDetected,
      negativeContactDetected: this.negativeContactDetected,
      positiveContactCount: this.positiveContactCount,
      negativeContactCount: this.negativeContactCount,
      powerOutput: this.powerOutput,
      stability: this.stability,
      validDcDuration: this.validDcDuration,
      isConnected: this.isConnected,
      connectionStatus: this.connectionStatus
    };
  }

  /** Return instantaneous DC power output. */
  getPowerOutput() {
    return this.powerOutput;
  }

  /** Return clamped circuit stability percentage in [0, 100]. */
  getStability() {
    return this.stability;
  }

  /** Reset all electrical values to initial state (for instant restart). */
  reset() {
    const prevState = this.state;
    const prevPower = this.powerOutput;

    this.state = CircuitStates.DISCONNECTED;
    this.positiveContactDetected = false;
    this.negativeContactDetected = false;
    this.positiveContactCount = 0;
    this.negativeContactCount = 0;
    this.powerOutput = 0;
    this.stability = this.initialStability;
    this.validDcDuration = 0;
    this.isConnected = false;
    this.connectionStatus = CONNECTION_LABELS[CircuitStates.DISCONNECTED];

    this._emitChanges(prevState, prevPower);
  }
}
