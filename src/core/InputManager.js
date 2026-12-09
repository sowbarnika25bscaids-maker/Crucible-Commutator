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
    this._activePointerId = null;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerCancel = this._onPointerCancel.bind(this);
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
    window.addEventListener('pointercancel', this._onPointerCancel);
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
    const borderLeft = this.canvas.clientLeft || 0;
    const borderTop = this.canvas.clientTop || 0;
    const width = rect.width - borderLeft * 2;
    const height = rect.height - borderTop * 2;
    if (width <= 0 || height <= 0) return;
    const normX = (event.clientX - rect.left - borderLeft) / width;
    const normY = (event.clientY - rect.top - borderTop) / height;
    this.pointer.x = clamp(normX * this.logicalWidth, 0, this.logicalWidth);
    this.pointer.y = clamp(normY * this.logicalHeight, 0, this.logicalHeight);
  }

  _isEditableTarget(target) {
    if (!target || typeof target !== 'object') return false;
    if (target.isContentEditable) return true;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(target.closest?.('[contenteditable=""], [contenteditable="true"], [role="textbox"]'));
  }

  _onKeyDown(event) {
    if (this._downKeys.has(event.code) || event.repeat) return;
    this._downKeys.add(event.code);
    if (this._isEditableTarget(event.target)) return;

    this._justPressedKeys.add(event.code);
    this.eventBus.emit('input:keydown', {
      code: event.code,
      key: event.key,
      repeat: Boolean(event.repeat),
      consume: () => event.preventDefault()
    });
  }

  _onKeyUp(event) {
    this._downKeys.delete(event.code);
    this.eventBus.emit('input:keyup', { code: event.code, key: event.key });
  }

  _onPointerMove(event) {
    if (event.isPrimary === false) return;
    this.pointer.isInside = true;
    this._updatePointerFromEvent(event);
    this.eventBus.emit('input:pointermove', {
      x: this.pointer.x,
      y: this.pointer.y
    });
  }

  _onPointerDown(event) {
    if (event.isPrimary === false) return;
    if (this.pointer.isDown && event.pointerId !== this._activePointerId) return;
    this.pointer.isInside = true;
    this.pointer.isDown = true;
    this.pointer.button = event.button;
    this._activePointerId = event.pointerId;
    this._updatePointerFromEvent(event);
    this.eventBus.emit('input:pointerdown', {
      x: this.pointer.x,
      y: this.pointer.y,
      button: event.button,
      pointerType: event.pointerType
    });
  }

  _onPointerUp(event) {
    if (!this.pointer.isDown || event.pointerId !== this._activePointerId) return;
    this.pointer.isDown = false;
    this.pointer.button = -1;
    this._activePointerId = null;
    this._updatePointerFromEvent(event);
    this.eventBus.emit('input:pointerup', {
      x: this.pointer.x,
      y: this.pointer.y,
      button: event.button,
      pointerType: event.pointerType
    });
  }

  _onPointerCancel(event) {
    if (event.pointerId !== this._activePointerId) return;
    this.pointer.isDown = false;
    this.pointer.button = -1;
    this._activePointerId = null;
  }

  _onPointerLeave() {
    this.pointer.isInside = false;
  }

  _onWindowBlur() {
    this.clearTransientState();
  }

  clearTransientState() {
    this._downKeys.clear();
    this._justPressedKeys.clear();
    this.pointer.isDown = false;
    this.pointer.button = -1;
    this._activePointerId = null;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onWindowBlur);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerCancel);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
  }
}
