import { MIRROR_STEP_COUNT, MIRROR_STEP_DEG } from '../gameplay/MirrorSystem.js';
import { TAU, degToRad } from '../core/MathUtils.js';

/**
 * Canvas 2D renderer for MirrorSystem panels and linked field switches.
 * Draws industrial mirror housings, reflective faces, central pivots,
 * 8-step orientation cues, smooth 45-degree rotation, and switch feedback.
 */
export class MirrorRenderer {
  constructor() {
    this._visualStates = new Map();
  }

  reset() {
    this._visualStates.clear();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<Object>} mirrors
   * @param {Array<Object>} switches
   * @param {Object} [options]
   * @param {string | null} [options.hoveredSwitchId=null]
   * @param {number} [options.elapsedSec=0]
   */
  render(ctx, mirrors, switches, { hoveredSwitchId = null, elapsedSec = 0 } = {}) {
    if ((!mirrors || mirrors.length === 0) && (!switches || switches.length === 0)) {
      return;
    }

    // 1. Draw armored control conduits connecting each switch to its linked mirror(s)
    if (mirrors) {
      for (const mirror of mirrors) {
        const linkedSwitch = this._getLinkedSwitch(switches, mirror.linkedSwitchId);
        if (linkedSwitch) {
          this._drawConduit(ctx, linkedSwitch, mirror);
        }
      }
    }

    // 2. Draw switches
    if (switches) {
      for (const sw of switches) {
        this._drawSwitch(ctx, sw, sw.id === hoveredSwitchId, elapsedSec);
      }
    }

    // 3. Draw mirror panels
    if (mirrors) {
      for (const mirror of mirrors) {
        const linkedSwitch = this._getLinkedSwitch(switches, mirror.linkedSwitchId);
        this._drawMirror(
          ctx,
          mirror,
          linkedSwitch,
          this._getSettleAge(mirror, elapsedSec)
        );
      }
    }
  }

  _getLinkedSwitch(switches, switchId) {
    if (!switchId || !switches) return null;
    for (const sw of switches) {
      if (sw.id === switchId) return sw;
    }
    return null;
  }

  _getSettleAge(mirror, elapsedSec) {
    let visualState = this._visualStates.get(mirror.id);
    if (!visualState) {
      visualState = {
        stepIndex: mirror.stepIndex,
        wasAnimating: mirror.animationProgress < 1,
        settledAt: -Infinity
      };
      this._visualStates.set(mirror.id, visualState);
    } else {
      if (visualState.stepIndex !== mirror.stepIndex) {
        visualState.stepIndex = mirror.stepIndex;
        visualState.wasAnimating = mirror.animationProgress < 1;
        if (!visualState.wasAnimating) {
          visualState.settledAt = elapsedSec;
        }
      }

      if (mirror.animationProgress < 1) {
        visualState.wasAnimating = true;
      } else if (visualState.wasAnimating) {
        visualState.wasAnimating = false;
        visualState.settledAt = elapsedSec;
      }
    }
    return elapsedSec - visualState.settledAt;
  }

  _drawConduit(ctx, sw, mirror) {
    const pulsing = sw.pulseTimer > 0;
    const pulseAlpha = pulsing ? Math.min(1, sw.pulseTimer / 0.45) : 0;

    ctx.save();
    ctx.strokeStyle = '#1b222e';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.lineTo(mirror.x, mirror.y);
    ctx.stroke();

    ctx.strokeStyle = pulsing
      ? `rgba(56, 232, 255, ${0.4 + pulseAlpha * 0.6})`
      : 'rgba(224, 159, 62, 0.28)';
    ctx.lineWidth = pulsing ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.lineTo(mirror.x, mirror.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawMirror(ctx, mirror, linkedSwitch, settleAge) {
    const { x, y, radius, visualAngle, stepIndex, currentAngleDeg, animationProgress, active } = mirror;
    const isAnimating = animationProgress < 1;
    const isPulsing = isAnimating || (linkedSwitch && linkedSwitch.pulseTimer > 0.12);

    ctx.save();
    ctx.translate(x, y);

    // 1. Stationary octagonal industrial housing & 8 discrete 45° detent ticks
    const outerR = radius + 12;
    ctx.fillStyle = '#11161f';
    ctx.strokeStyle = isPulsing ? 'rgba(56, 232, 255, 0.7)' : '#323e52';
    ctx.lineWidth = isPulsing ? 2 : 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * TAU) / 8 + Math.PI / 8;
      const px = Math.cos(a) * outerR;
      const py = Math.sin(a) * outerR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (settleAge >= 0 && settleAge < 0.42) {
      const progress = settleAge / 0.42;
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = '#9bf4ff';
      ctx.lineWidth = 2.5 * (1 - progress) + 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, outerR + 3 + progress * 12, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 8 discrete 45° orientation tick markers around the housing ring
    for (let i = 0; i < MIRROR_STEP_COUNT; i += 1) {
      const a = degToRad(i * MIRROR_STEP_DEG);
      const isTarget = i === stepIndex;
      ctx.strokeStyle = isTarget ? '#38e8ff' : 'rgba(154, 167, 186, 0.35)';
      ctx.lineWidth = isTarget ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2));
      ctx.lineTo(Math.cos(a) * (radius + 6), Math.sin(a) * (radius + 6));
      ctx.stroke();
    }

    // Subtle electrical activation glow while turning
    if (isPulsing) {
      const glow = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, outerR + 14);
      glow.addColorStop(0, 'rgba(56, 232, 255, 0.25)');
      glow.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, outerR + 14, 0, TAU);
      ctx.fill();
    }

    // 2. Rotating mirror panel assembly (oriented at visualAngle)
    ctx.save();
    ctx.rotate(visualAngle);

    // Armored steel & copper backing gimbal (on the -X rear side)
    ctx.fillStyle = '#252f3f';
    ctx.strokeStyle = '#53647f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-12, -radius * 0.68, 12, radius * 1.36, 3);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 159, 62, 0.75)';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-11, i * 14 - 5);
      ctx.lineTo(-2, i * 14 + 5);
      ctx.stroke();
    }

    // Copper structural backing brace
    ctx.fillStyle = '#9e6223';
    ctx.fillRect(-15, -14, 6, 28);

    // Reflective mirror glass face (on the +X front side)
    const mirrorGrad = ctx.createLinearGradient(0, -radius * 0.65, 8, radius * 0.65);
    mirrorGrad.addColorStop(0, '#c8fbff');
    mirrorGrad.addColorStop(0.45, '#38e8ff');
    mirrorGrad.addColorStop(1, '#1d6f8a');

    ctx.fillStyle = active ? mirrorGrad : '#425066';
    ctx.strokeStyle = '#d9fcff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(0, -radius * 0.64, 9, radius * 1.28, 2);
    ctx.fill();
    ctx.stroke();

    // Specular reflection streaks across mirror face
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(3, -radius * 0.42);
    ctx.lineTo(6, -radius * 0.2);
    ctx.moveTo(3, radius * 0.12);
    ctx.lineTo(6, radius * 0.36);
    ctx.stroke();

    // Clear normal / facing direction indicator (+X direction arrow)
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(radius * 0.8, 0);
    ctx.stroke();

    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.moveTo(radius * 0.88, 0);
    ctx.lineTo(radius * 0.66, -6);
    ctx.lineTo(radius * 0.66, 6);
    ctx.closePath();
    ctx.fill();

    // Rear stabilizer fin (-X) for unambiguous asymmetric orientation
    ctx.fillStyle = '#e09f3e';
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.lineTo(-27, 0);
    ctx.lineTo(-15, 5);
    ctx.closePath();
    ctx.fill();

    // Central mechanical rotation pivot
    ctx.fillStyle = '#161c26';
    ctx.strokeStyle = '#e09f3e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, TAU);
    ctx.fill();

    ctx.restore();

    // 3. Upright telemetry badge below mirror housing
    const degPadded = String(currentAngleDeg).padStart(3, '0');
    const badgeText = `${mirror.label} • ${degPadded}°`;
    ctx.fillStyle = 'rgba(11, 15, 21, 0.9)';
    ctx.strokeStyle = isPulsing ? '#38e8ff' : '#323e52';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-48, outerR + 10, 96, 22, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isPulsing ? '#38e8ff' : '#e09f3e';
    ctx.font = '600 11px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 0, outerR + 21);

    ctx.restore();
  }

  _drawSwitch(ctx, sw, isHovered, elapsedSec) {
    const { x, y, radius, label, pulseTimer } = sw;
    const isPulsing = pulseTimer > 0;
    const pulseNorm = isPulsing ? Math.min(1, pulseTimer / 0.45) : 0;

    ctx.save();
    ctx.translate(x, y);

    // Outer activation shockwave ring on click/toggle
    if (isPulsing) {
      const expand = (1 - pulseNorm) * 18;
      ctx.strokeStyle = `rgba(56, 232, 255, ${pulseNorm * 0.85})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 4 + expand, 0, TAU);
      ctx.stroke();
    }

    // Hover halo
    if (isHovered) {
      ctx.fillStyle = 'rgba(56, 232, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, radius + 10, 0, TAU);
      ctx.fill();
    }

    // Switch base housing
    const baseGrad = ctx.createRadialGradient(-4, -4, 4, 0, 0, radius);
    baseGrad.addColorStop(0, '#273142');
    baseGrad.addColorStop(1, '#121720');

    ctx.fillStyle = baseGrad;
    ctx.strokeStyle = isHovered || isPulsing ? '#38e8ff' : '#e09f3e';
    ctx.lineWidth = isHovered || isPulsing ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Inner actuator button cap
    const capRadius = isPulsing ? radius * 0.56 : radius * 0.64;
    const capGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, capRadius);
    if (isPulsing) {
      capGrad.addColorStop(0, '#9bf4ff');
      capGrad.addColorStop(1, '#1fa6c4');
    } else {
      capGrad.addColorStop(0, '#ff8b42');
      capGrad.addColorStop(1, '#b8470e');
    }
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, capRadius, 0, TAU);
    ctx.fill();

    // Subtle idle pulse ring
    const idlePulse = 0.7 + Math.sin(elapsedSec * 3.5) * 0.3;
    ctx.strokeStyle = isPulsing
      ? '#ffffff'
      : `rgba(255, 208, 137, ${0.45 * idlePulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, capRadius - 3, 0, TAU);
    ctx.stroke();

    // +45° glyph inside actuator cap
    ctx.fillStyle = '#0b0e14';
    ctx.font = '700 11px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+45°', 0, 0.5);

    // Switch label badge below
    ctx.fillStyle = 'rgba(11, 15, 21, 0.9)';
    ctx.strokeStyle = isHovered || isPulsing ? '#38e8ff' : '#323e52';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-56, radius + 10, 112, 22, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHovered || isPulsing ? '#38e8ff' : '#eef2f7';
    ctx.font = '600 10.5px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(`${label} • ROTATE`, 0, radius + 21);

    ctx.restore();
  }
}
