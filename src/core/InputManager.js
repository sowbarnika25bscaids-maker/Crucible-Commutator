import { clamp } from './MathUtils.js';

/**
 * Unified keyboard and pointer/mouse input handler mapped to the 1280x720 logical stage.
 */
export class InputManager {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./EventBus.js').EventBus} eventBus
   * @param {number} [logicalWidth=1280]
   * @param {number} [logicalHeight=720]
   */
  constructor(canvas, eventBus, logicalWidth = 1280, logicalHeight = 720) {
    this.canvas = canvas;
    this.eventBus = eventBus;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;

    /** @type {Set<string>} */
    this._downKeys = new Set();
    /** @type {Set<string>} */
    this._justPressedKeys = new Set();

    this.pointer = {
      x: logicalWidth * 0.5,
      y: logicalHeight * 0.5,
      isInside: false,
      isDown: false,
      button: -1
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);
    this._onWindowBlur = this._onWindowBlur.bind(this);

    this._attach();
  }

  _attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onWindowBlur);

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  /** Clear per-frame transient input states after a fixed simulation tick. */
  endTick() {
    this._justPressedKeys.clear();
  }

  /** @param {string} code KeyboardEvent.code */
  isKeyDown(code) {
    return this._downKeys.has(code);
  }

  /** @param {string} code KeyboardEvent.code */
  wasKeyJustPressed(code) {
    return this._justPressedKeys.has(code);
  }

  _updatePointerFromEvent(event) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (event.clientX - rect.left) / rect.width;
    const normY = (event.clientY - rect.top) / rect.height;
    this.pointer.x = clamp(normX * this.logicalWidth, 0, this.logicalWidth);
    this.pointer.y = clamp(normY * this.logicalHeight, 0, this.logicalHeight);
  }

  _onKeyDown(event) {
    const tag = event.target?.tagName;
    const isFormControl = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (!isFormControl && (event.code === 'Space' || event.code.startsWith('Arrow'))) {
      event.preventDefault();
    }

    if (!this._downKeys.has(event.code)) {
      this._justPressedKeys.add(event.code);
      this.eventBus.emit('input:keydown', {
        code: event.code,
        key: event.key,
        repeat: event.repeat
      });
    }
    this._downKeys.add(event.code);
  }

  _onKeyUp(event) {
    this._downKeys.delete(event.code);
    this.eventBus.emit('input:keyup', { code: event.code, key: event.key });
  }

  _onPointerMove(event) {
    this.pointer.isInside = true;
    this._updatePointerFromEvent(event);
    this.eventBus.emit('input:pointermove', {
      x: this.pointer.x,
      y: this.pointer.y
    });
  }

  _onPointerDown(event) {
    this.pointer.isInside = true;
    this.pointer.isDown = true;
    this.pointer.button = event.button;
    this._updatePointerFromEvent(event);
    this.eventBus.emit('input:pointerdown', {
      x: this.pointer.x,
      y: this.pointer.y,
      button: event.button
    });
  }

  _onPointerUp(event) {
    if (!this.pointer.isDown) return;
    this.pointer.isDown = false;
    this.pointer.button = -1;
    this._updatePointerFromEvent(event);
    this.eventBus.emit('input:pointerup', {
      x: this.pointer.x,
      y: this.pointer.y,
      button: event.button
    });
  }

  _onPointerLeave() {
    this.pointer.isInside = false;
  }

  _onWindowBlur() {
    this._downKeys.clear();
    this._justPressedKeys.clear();
    this.pointer.isDown = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onWindowBlur);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
  }
}
