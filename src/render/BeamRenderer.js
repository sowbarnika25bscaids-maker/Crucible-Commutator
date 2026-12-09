import { clamp } from '../core/MathUtils.js';
import { TAU } from '../core/MathUtils.js';

/**
 * Canvas 2D renderer for BeamSystem emitter, molten-orange energy segments,
 * reflection points, and active/inactive circuit-gated visual states.
 */
export class BeamRenderer {
  constructor() {
    this.reset();
  }

  reset() {
    this._enabled = false;
    this._lastSegments = null;
    this._lastReflectionPoints = null;
    this._fadeSegments = null;
    this._fadeReflectionPoints = null;
    this._activationAt = 0;
    this._fadeAt = -Infinity;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object | null} beamState
   * @param {Object} [options]
   * @param {number} [options.elapsedSec=0]
   * @param {boolean} [options.reducedParticles=false]
   */
  render(ctx, beamState, { elapsedSec = 0, reducedParticles = false } = {}) {
    if (!beamState || !beamState.emitter) return;

    const { enabled, emitter, segments, reflectionPoints } = beamState;
    const isActive = Boolean(enabled && segments && segments.length > 0);

    if (isActive) {
      if (!this._enabled) {
        this._activationAt = elapsedSec;
        this._fadeSegments = null;
        this._fadeReflectionPoints = null;
      }
      this._enabled = true;
      this._lastSegments = segments;
      this._lastReflectionPoints = reflectionPoints;

      const activationAlpha = clamp((elapsedSec - this._activationAt) / 0.12, 0, 1);
      this._drawBeamSegments(ctx, segments, elapsedSec, activationAlpha, reducedParticles);
      this._drawReflectionPoints(
        ctx,
        reflectionPoints,
        segments,
        elapsedSec,
        activationAlpha
      );
      this._drawEmitter(ctx, emitter, true, elapsedSec, activationAlpha);
    } else {
      if (this._enabled) {
        this._enabled = false;
        this._fadeSegments = this._lastSegments;
        this._fadeReflectionPoints = this._lastReflectionPoints;
        this._fadeAt = elapsedSec;
      }

      const fadeAge = elapsedSec - this._fadeAt;
      const fadeAlpha = this._fadeSegments && fadeAge < 0.22
        ? 1 - clamp(fadeAge / 0.22, 0, 1)
        : 0;
      if (fadeAlpha > 0) {
        this._drawBeamSegments(ctx, this._fadeSegments, elapsedSec, fadeAlpha, reducedParticles);
        this._drawReflectionPoints(
          ctx,
          this._fadeReflectionPoints,
          this._fadeSegments,
          elapsedSec,
          fadeAlpha
        );
      } else {
        this._fadeSegments = null;
        this._fadeReflectionPoints = null;
      }

      this._drawInactiveGuide(ctx, emitter);
      this._drawEmitter(ctx, emitter, false, elapsedSec, fadeAlpha);
    }
  }

  _drawBeamSegments(ctx, segments, elapsedSec, alpha, reducedParticles) {
    const pulse = 0.88 + Math.sin(elapsedSec * 16) * 0.12;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const tracePath = () => {
      ctx.beginPath();
      for (const seg of segments) {
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
    };

    // Subtle wide molten-orange outer aura
    ctx.strokeStyle = `rgba(255, 107, 26, ${0.24 * pulse})`;
    ctx.lineWidth = 14;
    tracePath();
    ctx.stroke();

    // Mid-layer molten plasma beam
    ctx.strokeStyle = `rgba(255, 152, 42, ${0.78 * pulse})`;
    ctx.lineWidth = 5.5;
    tracePath();
    ctx.stroke();

    // High-intensity white-gold beam core
    ctx.strokeStyle = '#fff3d4';
    ctx.lineWidth = 2.1;
    tracePath();
    ctx.stroke();

    const beadCount = reducedParticles ? 1 : 2;
    for (const seg of segments) {
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      for (let i = 0; i < beadCount; i += 1) {
        const progress = (elapsedSec * 0.72 + i / beadCount) % 1;
        ctx.fillStyle = '#fff7e0';
        ctx.beginPath();
        ctx.arc(
          seg.x1 + dx * progress,
          seg.y1 + dy * progress,
          reducedParticles ? 2 : 2.5,
          0,
          TAU
        );
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawReflectionPoints(ctx, reflectionPoints, segments, elapsedSec, alpha) {
    const pulse = 0.85 + Math.sin(elapsedSec * 18) * 0.15;

    ctx.save();
    ctx.globalAlpha = alpha;
    for (const pt of reflectionPoints ?? []) {
      if (pt.reflected) {
        // Bright reflection flare on mirror glass
        const halo = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, 18 * pulse);
        halo.addColorStop(0, '#fff7e0');
        halo.addColorStop(0.35, 'rgba(255, 162, 48, 0.85)');
        halo.addColorStop(1, 'rgba(255, 107, 26, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 18 * pulse, 0, TAU);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, TAU);
        ctx.fill();
      } else {
        // Armored mirror backing block flare
        ctx.strokeStyle = 'rgba(255, 92, 64, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9 * pulse, 0, TAU);
        ctx.stroke();

        ctx.fillStyle = '#ff6b1a';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, TAU);
        ctx.fill();
      }
    }

    // Subtle terminal spot where beam strikes the foundry wall/floor boundary
    const lastSeg = segments[segments.length - 1];
    if (lastSeg && lastSeg.hitType === 'BOUNDARY') {
      const endGlow = ctx.createRadialGradient(
        lastSeg.x2,
        lastSeg.y2,
        1,
        lastSeg.x2,
        lastSeg.y2,
        11
      );
      endGlow.addColorStop(0, 'rgba(255, 224, 160, 0.9)');
      endGlow.addColorStop(1, 'rgba(255, 107, 26, 0)');
      ctx.fillStyle = endGlow;
      ctx.beginPath();
      ctx.arc(lastSeg.x2, lastSeg.y2, 11, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawInactiveGuide(ctx, emitter) {
    const dir = emitter.direction;
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(122, 136, 158, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(emitter.x, emitter.y);
    ctx.lineTo(emitter.x + dir.x * 36, emitter.y + dir.y * 36);
    ctx.stroke();
    ctx.restore();
  }

  _drawEmitter(ctx, emitter, enabled, elapsedSec, energyAlpha) {
    const angle = Math.atan2(emitter.direction.y, emitter.direction.x);
    const pulse = enabled ? 0.85 + Math.sin(elapsedSec * 8) * 0.15 : 0.4;

    ctx.save();
    ctx.translate(emitter.x, emitter.y);

    // Outer ambient glow when energized by VALID_DC
    if (enabled || energyAlpha > 0) {
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      aura.addColorStop(0, `rgba(255, 152, 42, ${0.42 * pulse * energyAlpha})`);
      aura.addColorStop(1, 'rgba(255, 107, 26, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, TAU);
      ctx.fill();
    }

    // Rotated emitter cannon barrel & housing
    ctx.save();
    ctx.rotate(angle);

    // Gunmetal body
    ctx.fillStyle = '#1b222e';
    ctx.strokeStyle = enabled ? '#ff9f1c' : '#3a4659';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-20, -14, 34, 28, 5);
    ctx.fill();
    ctx.stroke();

    // Copper heat-sink fins
    ctx.fillStyle = enabled ? '#e09f3e' : '#657287';
    ctx.fillRect(-13, -17, 14, 3);
    ctx.fillRect(-13, 14, 14, 3);

    // Focusing nozzle aperture
    ctx.fillStyle = '#10141c';
    ctx.strokeStyle = enabled ? '#ff6b1a' : '#46556e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(10, -8, 12, 16, 2);
    ctx.fill();
    ctx.stroke();

    // Emitter lens core
    ctx.fillStyle = enabled ? '#fff1c9' : '#4a5568';
    ctx.beginPath();
    ctx.arc(17, 0, enabled ? 4.5 : 3.2, 0, TAU);
    ctx.fill();

    ctx.restore();

    // Upright telemetry badge above the emitter
    const tag = enabled ? 'EMITTER • ACTIVE' : 'EMITTER • NO DC';
    ctx.fillStyle = 'rgba(11, 15, 21, 0.9)';
    ctx.strokeStyle = enabled ? 'rgba(255, 159, 28, 0.75)' : '#323e52';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-56, -42, 112, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = enabled ? '#ff9f1c' : '#7a889e';
    ctx.font = '600 10px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, 0, -31.5);

    ctx.restore();
  }
}
