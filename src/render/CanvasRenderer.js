import { clamp } from '../core/MathUtils.js';
import { RotorRenderer } from './RotorRenderer.js';
import { BrushRenderer } from './BrushRenderer.js';
import { MirrorRenderer } from './MirrorRenderer.js';
import { BeamRenderer } from './BeamRenderer.js';
import { SlagRenderer } from './SlagRenderer.js';

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

/**
 * DPR-aware HTML5 Canvas renderer operating on a fixed 1280x720 logical stage.
 * Renders the industrial foundry ambient backdrop on menus and active
 * foundry hall machinery during gameplay.
 */
export class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rotorRenderer = new RotorRenderer();
    this.brushRenderer = new BrushRenderer();
    this.mirrorRenderer = new MirrorRenderer();
    this.beamRenderer = new BeamRenderer();
    this.slagRenderer = new SlagRenderer();
    this._dpr = 1;
    this._backingWidth = LOGICAL_WIDTH;
    this._backingHeight = LOGICAL_HEIGHT;
    this._reducedParticles = false;
    this._screenShakeEnabled = true;
    this._stageAnimSec = 0;
    this._gameplayEffectsActive = false;
    this._previousCircuitState = null;
    this._circuitTransitionKind = 0;
    this._circuitTransitionAt = 0;

    this._shakeAmplitude = 0;
    this._shakeDuration = 0;
    this._shakeRemaining = 0;
    this._shakePhase = 0;
    this._shakeX = 0;
    this._shakeY = 0;

    this._embers = this._createEmbers(48);

    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  setReducedParticles(enabled) {
    this._reducedParticles = Boolean(enabled);
  }

  setScreenShake(enabled) {
    this._screenShakeEnabled = Boolean(enabled);
    if (!this._screenShakeEnabled) {
      this.resetScreenShake();
    }
  }

  /**
   * Trigger a brief bounded camera shake offset in logical stage coordinates.
   * Replaces/caps amplitude cleanly so offsets never accumulate over time.
   * @param {number} [amplitude=5] Maximum displacement in logical pixels
   * @param {number} [duration=0.2] Effect duration in seconds
   */
  triggerScreenShake(amplitude = 5, duration = 0.2) {
    if (!this._screenShakeEnabled) return;
    const amp = clamp(Number(amplitude) || 0, 0, 12);
    const dur = Math.max(0.04, Number(duration) || 0.2);
    if (amp <= 0) return;

    this._shakeAmplitude = Math.max(this._shakeAmplitude, amp);
    this._shakeDuration = dur;
    this._shakeRemaining = dur;
  }

  updateShake(dt) {
    if (!this._screenShakeEnabled || this._shakeRemaining <= 0 || dt <= 0) {
      if (this._shakeRemaining <= 0 || !this._screenShakeEnabled) {
        this._shakeX = 0;
        this._shakeY = 0;
        this._shakeAmplitude = 0;
      }
      return;
    }

    this._shakeRemaining = Math.max(0, this._shakeRemaining - dt);
    if (this._shakeRemaining <= 0) {
      this.resetScreenShake();
      return;
    }

    this._shakePhase += dt * 65;
    const falloff = this._shakeRemaining / Math.max(0.001, this._shakeDuration);
    const currentAmp = this._shakeAmplitude * falloff;
    this._shakeX = Math.cos(this._shakePhase) * currentAmp;
    this._shakeY = Math.sin(this._shakePhase * 1.37) * currentAmp * 0.85;
  }

  resetScreenShake() {
    this._shakeAmplitude = 0;
    this._shakeDuration = 0;
    this._shakeRemaining = 0;
    this._shakeX = 0;
    this._shakeY = 0;
  }

  getShakeState() {
    return {
      enabled: this._screenShakeEnabled,
      active: this._shakeRemaining > 0,
      offsetX: this._shakeX,
      offsetY: this._shakeY
    };
  }

  _createEmbers(count) {
    const embers = [];
    for (let i = 0; i < count; i += 1) {
      embers.push({
        x: Math.random() * LOGICAL_WIDTH,
        y: Math.random() * LOGICAL_HEIGHT,
        vx: (Math.random() - 0.5) * 14,
        vy: -18 - Math.random() * 28,
        size: 1.2 + Math.random() * 2.4,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2
      });
    }
    return embers;
  }

  /** Synchronize backing pixel store to display CSS size and devicePixelRatio. */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, rect.width || window.innerWidth);
    const cssHeight = Math.max(1, rect.height || window.innerHeight);
    this._dpr = clamp(window.devicePixelRatio || 1, 1, 2);

    const targetW = Math.round(cssWidth * this._dpr);
    const targetH = Math.round(cssHeight * this._dpr);

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this._backingWidth = targetW;
    this._backingHeight = targetH;
  }

  /** Advance ambient ember particle simulation on fixed ticks. */
  updateAmbient(dt) {
    const activeCount = this._reducedParticles ? 14 : this._embers.length;
    for (let i = 0; i < activeCount; i += 1) {
      const e = this._embers[i];
      e.phase += dt * 2.2;
      e.x += (e.vx + Math.sin(e.phase) * 8) * dt;
      e.y += e.vy * dt;

      if (e.y < -12) {
        e.y = LOGICAL_HEIGHT + 12;
        e.x = Math.random() * LOGICAL_WIDTH;
      }
      if (e.x < -12) e.x = LOGICAL_WIDTH + 12;
      if (e.x > LOGICAL_WIDTH + 12) e.x = -12;
    }
  }

  /**
   * Render current scene in 1280x720 logical coordinates.
   * @param {Object} viewModel
   */
  render(viewModel) {
    const ctx = this.ctx;
    if (!ctx) return;

    const {
      isGameScreen,
      isPaused,
      levelMeta,
      rotor,
      brushes = null,
      hoveredBrushId = null,
      mirrors = null,
      switches = null,
      hoveredSwitchId = null,
      circuit = null,
      beam = null,
      slag = null,
      alpha = 0,
      pointer,
      elapsedSec
    } = viewModel;

    if (!isGameScreen && this._gameplayEffectsActive) {
      this.resetGameplayEffects();
    }

    // Reset transform and clear backing store
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this._backingWidth, this._backingHeight);

    // Map 1280x720 logical coordinate system cleanly into the backing store
    if (isGameScreen) {
      const scaleX = this._backingWidth / LOGICAL_WIDTH;
      const scaleY = this._backingHeight / LOGICAL_HEIGHT;
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    } else {
      // Uniform cover transform behind menus so proportions never distort
      const scale = Math.max(
        this._backingWidth / LOGICAL_WIDTH,
        this._backingHeight / LOGICAL_HEIGHT
      );
      const offsetX = (this._backingWidth - LOGICAL_WIDTH * scale) * 0.5;
      const offsetY = (this._backingHeight - LOGICAL_HEIGHT * scale) * 0.5;
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    }

    const applyShake = isGameScreen && !isPaused && this._screenShakeEnabled && this._shakeRemaining > 0;
    ctx.save();
    if (applyShake) {
      ctx.translate(this._shakeX, this._shakeY);
    }

    this._drawFoundryBackdrop(ctx, elapsedSec);
    this._drawEmbers(ctx);

    if (isGameScreen) {
      this._drawGameplayStage(
        ctx,
        levelMeta,
        rotor,
        brushes,
        hoveredBrushId,
        mirrors,
        switches,
        hoveredSwitchId,
        circuit,
        beam,
        slag,
        alpha,
        pointer,
        elapsedSec,
        isPaused
      );
    }
    ctx.restore();
  }

  _drawFoundryBackdrop(ctx, elapsedSec) {
    // Deep gunmetal smelting hall gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    bgGrad.addColorStop(0, '#0a0d13');
    bgGrad.addColorStop(0.55, '#121822');
    bgGrad.addColorStop(1, '#191311');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Pulsing furnace horizon glow
    const pulse = 0.85 + Math.sin(elapsedSec * 1.4) * 0.15;
    const furnaceGrad = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.92,
      40,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.92,
      620
    );
    furnaceGrad.addColorStop(0, `rgba(255, 107, 26, ${0.26 * pulse})`);
    furnaceGrad.addColorStop(0.45, `rgba(200, 75, 12, ${0.1 * pulse})`);
    furnaceGrad.addColorStop(1, 'rgba(10, 13, 19, 0)');
    ctx.fillStyle = furnaceGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle structural steel floor & bay grid
    ctx.strokeStyle = 'rgba(70, 85, 110, 0.14)';
    ctx.lineWidth = 1;
    const gridSize = 64;
    ctx.beginPath();
    for (let x = 0; x <= LOGICAL_WIDTH; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = 0; y <= LOGICAL_HEIGHT; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    // Overhead steel gantry beams
    ctx.fillStyle = 'rgba(16, 21, 29, 0.85)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 54);
    ctx.strokeStyle = 'rgba(224, 159, 62, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(LOGICAL_WIDTH, 54);
    ctx.stroke();

    // Side structural columns
    ctx.fillStyle = 'rgba(13, 17, 24, 0.8)';
    ctx.fillRect(0, 0, 38, LOGICAL_HEIGHT);
    ctx.fillRect(LOGICAL_WIDTH - 38, 0, 38, LOGICAL_HEIGHT);
  }

  _drawEmbers(ctx) {
    const activeCount = this._reducedParticles ? 14 : this._embers.length;
    for (let i = 0; i < activeCount; i += 1) {
      const e = this._embers[i];
      ctx.fillStyle = i % 5 === 0
        ? `rgba(56, 232, 255, ${e.alpha * 0.55})`
        : `rgba(255, 132, 42, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawGameplayStage(
    ctx,
    levelMeta,
    rotor,
    brushes,
    hoveredBrushId,
    mirrors,
    switches,
    hoveredSwitchId,
    circuit,
    beam,
    slag,
    alpha,
    pointer,
    elapsedSec,
    isPaused
  ) {
    if (!isPaused) {
      this._stageAnimSec = elapsedSec;
    }
    const animSec = this._stageAnimSec;

    if (rotor) {
      this._gameplayEffectsActive = true;
      const circuitState = circuit?.state ?? 'DISCONNECTED';
      if (circuitState !== this._previousCircuitState) {
        this._circuitTransitionKind = circuitState === 'VALID_DC'
          ? 1
          : this._previousCircuitState === 'VALID_DC' ? -1 : 0;
        this._circuitTransitionAt = animSec;
        this._previousCircuitState = circuitState;
      }

      if (slag) {
        this.slagRenderer.render(ctx, slag, { elapsedSec: animSec });
      }
      this._drawCircuitBusHighlight(
        ctx,
        rotor,
        circuit,
        animSec,
        this._circuitTransitionKind,
        animSec - this._circuitTransitionAt
      );
      this.rotorRenderer.render(ctx, rotor, isPaused ? 0 : alpha, animSec);
      if (brushes) {
        this.brushRenderer.render(ctx, rotor, brushes, {
          hoveredBrushId: isPaused ? null : hoveredBrushId,
          elapsedSec: animSec
        });
      }
      if (mirrors || switches) {
        this.mirrorRenderer.render(ctx, mirrors, switches, {
          hoveredSwitchId: isPaused ? null : hoveredSwitchId,
          elapsedSec: animSec
        });
      }
      if (beam) {
        this.beamRenderer.render(ctx, beam, {
          elapsedSec: animSec,
          reducedParticles: this._reducedParticles
        });
      }
    } else {
      this._drawGameplayPlaceholderStage(ctx, levelMeta, elapsedSec, isPaused);
    }

    // Logical pointer reticle when pointer is inside the stage
    if (pointer && pointer.isInside && !isPaused) {
      ctx.save();
      ctx.translate(pointer.x, pointer.y);
      ctx.strokeStyle = pointer.isDown ? '#ff6b1a' : '#38e8ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, pointer.isDown ? 10 : 14, 0, Math.PI * 2);
      ctx.moveTo(-20, 0);
      ctx.lineTo(-8, 0);
      ctx.moveTo(8, 0);
      ctx.lineTo(20, 0);
      ctx.moveTo(0, -20);
      ctx.lineTo(0, -8);
      ctx.moveTo(0, 8);
      ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCircuitBusHighlight(
    ctx,
    rotor,
    circuit,
    elapsedSec,
    transitionKind = 0,
    transitionAge = Infinity
  ) {
    if (!circuit) return;
    const { state } = circuit;
    let color = 'rgba(122, 136, 158, 0.32)';
    let width = 3;

    if (state === 'VALID_DC') {
      const pulse = 0.65 + Math.sin(elapsedSec * 9) * 0.25;
      color = `rgba(46, 229, 157, ${pulse})`;
      width = 4.5;
    } else if (state === 'SHORT_CIRCUIT') {
      const pulse = 0.55 + Math.sin(elapsedSec * 18) * 0.4;
      color = `rgba(255, 59, 78, ${pulse})`;
      width = 5;
    } else if (state === 'POSITIVE_ONLY') {
      color = `rgba(255, 183, 3, ${0.42 + Math.sin(elapsedSec * 5) * 0.08})`;
      width = 3.5;
    } else if (state === 'NEGATIVE_ONLY') {
      color = `rgba(56, 232, 255, ${0.42 + Math.sin(elapsedSec * 5) * 0.08})`;
      width = 3.5;
    }

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(rotor.x, rotor.y, rotor.radius + 21, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash(state === 'DISCONNECTED' ? [3, 8] : [10, 12]);
    ctx.lineDashOffset = state === 'VALID_DC' ? -(elapsedSec * 30) : 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = state === 'VALID_DC' ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(rotor.x, rotor.y, rotor.radius + 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (state === 'VALID_DC') {
      const nodeCount = this._reducedParticles ? 1 : 3;
      for (let i = 0; i < nodeCount; i += 1) {
        const angle = ((elapsedSec * 1.2 + i / nodeCount) % 1) * Math.PI * 2;
        ctx.fillStyle = '#d7ffe8';
        ctx.beginPath();
        ctx.arc(
          rotor.x + Math.cos(angle) * (rotor.radius + 27),
          rotor.y + Math.sin(angle) * (rotor.radius + 27),
          this._reducedParticles ? 2 : 2.6,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    if (transitionKind !== 0 && transitionAge >= 0 && transitionAge < 0.65) {
      const progress = transitionAge / 0.65;
      const alpha = Math.sin(progress * Math.PI) * 0.72;
      const radius = rotor.radius + 25 + progress * 54;
      ctx.strokeStyle = transitionKind > 0
        ? `rgba(46, 229, 157, ${alpha})`
        : `rgba(154, 167, 186, ${alpha})`;
      ctx.lineWidth = 2.5 * (1 - progress) + 0.5;
      ctx.beginPath();
      ctx.arc(rotor.x, rotor.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  resetGameplayEffects() {
    this._gameplayEffectsActive = false;
    this._previousCircuitState = null;
    this._circuitTransitionKind = 0;
    this._circuitTransitionAt = 0;
    this.resetScreenShake();
    this.brushRenderer.reset();
    this.mirrorRenderer.reset();
    this.beamRenderer.reset();
  }

  _drawGameplayPlaceholderStage(ctx, levelMeta, elapsedSec, isPaused) {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = LOGICAL_HEIGHT * 0.52;

    // Central mounting bay silhouette (non-interactive architectural frame)
    ctx.save();
    ctx.translate(cx, cy);

    // Outer recessed mounting ring
    ctx.strokeStyle = 'rgba(70, 85, 110, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 176, 0, Math.PI * 2);
    ctx.stroke();

    // Copper trim dashed reference ring
    ctx.save();
    ctx.rotate(elapsedSec * 0.15);
    ctx.setLineDash([28, 18]);
    ctx.strokeStyle = 'rgba(224, 159, 62, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner cyan calibration ring
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal mount ticks
    ctx.strokeStyle = 'rgba(255, 107, 26, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 155, Math.sin(a) * 155);
      ctx.lineTo(Math.cos(a) * 195, Math.sin(a) * 195);
      ctx.stroke();
    }

    // Standby Status Plaque
    ctx.fillStyle = 'rgba(11, 15, 21, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-220, -48, 440, 96, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38e8ff';
    ctx.font = '600 13px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(
      isPaused ? 'OPERATIONS PAUSED // STANDBY' : `${levelMeta.code} // FOUNDRY STAGE READY`,
      0,
      -14
    );

    ctx.fillStyle = '#eef2f7';
    ctx.font = '700 22px Bahnschrift, "Segoe UI", sans-serif';
    ctx.fillText(levelMeta.name.toUpperCase(), 0, 16);

    ctx.fillStyle = '#9aa7ba';
    ctx.font = '12px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('LOGICAL STAGE 1280x720 • PHASE 2 ENGINE SHELL', 0, 38);

    ctx.restore();
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
  }
}
