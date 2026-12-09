/**
 * Fixed-timestep simulation loop with clamped delta accumulation
 * and interpolated requestAnimationFrame rendering.
 */
export class GameLoop {
  /**
   * @param {Object} options
   * @param {number} [options.fixedDt=1/60] Fixed simulation step in seconds
   * @param {number} [options.maxFrameDt=0.1] Max frame delta clamp in seconds
   * @param {(dt: number) => void} options.update Fixed-step update callback
   * @param {(alpha: number, elapsedSec: number) => void} options.render Frame render callback
   */
  constructor({ fixedDt = 1 / 60, maxFrameDt = 0.1, update, render }) {
    this.fixedDt = fixedDt;
    this.maxFrameDt = maxFrameDt;
    this.update = update;
    this.render = render;

    this._running = false;
    this._paused = false;
    this._rafId = null;
    this._lastTimeMs = 0;
    this._accumulator = 0;
    this._elapsedSec = 0;

    this._tick = this._tick.bind(this);
  }

  /** Start the loop if not already active. */
  start() {
    if (this._running) return;
    this._running = true;
    this._paused = false;
    this._lastTimeMs = performance.now();
    this._accumulator = 0;
    this._rafId = requestAnimationFrame(this._tick);
  }

  /** Stop the loop completely. */
  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /** Pause fixed simulation updates while still allowing visual rendering. */
  setPaused(paused) {
    this._paused = Boolean(paused);
    if (!this._paused) {
      this._lastTimeMs = performance.now();
      this._accumulator = 0;
    }
  }

  get isPaused() {
    return this._paused;
  }

  _tick(nowMs) {
    if (!this._running) return;

    const rawDt = Math.max(0, (nowMs - this._lastTimeMs) / 1000);
    this._lastTimeMs = nowMs;
    const frameDt = Math.min(rawDt, this.maxFrameDt);

    if (!this._paused) {
      this._accumulator += frameDt;
      while (this._accumulator >= this.fixedDt) {
        this.update(this.fixedDt);
        this._elapsedSec += this.fixedDt;
        this._accumulator -= this.fixedDt;
      }
    }

    const alpha = this._paused ? 0 : this._accumulator / this.fixedDt;
    this.render(alpha, this._elapsedSec);

    this._rafId = requestAnimationFrame(this._tick);
  }
}
