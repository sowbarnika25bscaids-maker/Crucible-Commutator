import { SlagStates } from '../gameplay/SlagSystem.js';
import { TAU } from '../core/MathUtils.js';

const STATE_BADGE_STYLE = Object.freeze({
  [SlagStates.TELEGRAPH]: Object.freeze({
    text: 'TELEGRAPH',
    color: '#ffb703',
    border: 'rgba(255, 183, 3, 0.75)'
  }),
  [SlagStates.MOLTEN]: Object.freeze({
    text: 'MOLTEN',
    color: '#ff6b1a',
    border: 'rgba(255, 107, 26, 0.85)'
  }),
  [SlagStates.COOLING]: Object.freeze({
    text: 'COOLING',
    color: '#e07a5f',
    border: 'rgba(224, 122, 95, 0.7)'
  }),
  [SlagStates.CRUSTED]: Object.freeze({
    text: 'CRUSTED',
    color: '#9aa7ba',
    border: '#46556e'
  }),
  [SlagStates.CLEARED]: Object.freeze({
    text: 'CLEARED',
    color: '#2ee59d',
    border: 'rgba(46, 229, 157, 0.7)'
  })
});

/**
 * Canvas 2D renderer for SlagSystem hazards across TELEGRAPH, MOLTEN,
 * COOLING, and CRUSTED lifecycle stages.
 */
export class SlagRenderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<Object> | null} slagItems
   * @param {Object} [options]
   * @param {number} [options.elapsedSec=0]
   */
  render(ctx, slagItems, { elapsedSec = 0 } = {}) {
    if (!slagItems || slagItems.length === 0) return;

    for (const slag of slagItems) {
      if (!slag.active) continue;
      this._renderSlagItem(ctx, slag, elapsedSec);
    }
  }

  _renderSlagItem(ctx, slag, elapsedSec) {
    const {
      x,
      y,
      radius,
      state,
      progress,
      intensity,
      heatRatio = 0,
      isHeating = false,
      clearTimer = 0,
      seed,
      label
    } = slag;

    ctx.save();
    ctx.translate(x, y);

    if (state === SlagStates.TELEGRAPH) {
      this._drawTelegraph(ctx, radius, progress, elapsedSec);
    } else if (state === SlagStates.MOLTEN) {
      this._drawMolten(ctx, radius, intensity, seed, elapsedSec);
    } else if (state === SlagStates.COOLING) {
      this._drawCooling(ctx, radius, progress, intensity, seed, elapsedSec);
    } else if (state === SlagStates.CRUSTED) {
      this._drawCrusted(ctx, radius, seed, heatRatio, isHeating, elapsedSec);
    } else {
      this._drawCleared(ctx, radius, clearTimer);
    }

    // Upright compact lifecycle badge below the slag zone
    const style = STATE_BADGE_STYLE[state] ?? STATE_BADGE_STYLE[SlagStates.CRUSTED];
    let badgeText = `${label} • ${style.text}`;
    let badgeColor = style.color;
    let badgeBorder = style.border;

    if (state === SlagStates.CRUSTED && (isHeating || heatRatio > 0)) {
      const pct = Math.round(heatRatio * 100);
      badgeText = isHeating ? `${label} • HEATING ${pct}%` : `${label} • CRUSTED ${pct}%`;
      if (isHeating) {
        badgeColor = '#ff9f1c';
        badgeBorder = 'rgba(255, 159, 28, 0.85)';
      }
    }

    ctx.font = '600 10.5px "Cascadia Mono", Consolas, monospace';
    const boxW = Math.max(122, ctx.measureText(badgeText).width + 20);
    const boxY = slag.badgePosition === 'top' ? -(radius + 35) : radius + 14;

    ctx.fillStyle = 'rgba(11, 15, 21, 0.9)';
    ctx.strokeStyle = badgeBorder;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-boxW * 0.5, boxY, boxW, 21, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 0, boxY + 10.5);

    ctx.restore();
  }

  _buildOrganicPolygon(ctx, radius, seed, lobes = 12, jaggedness = 0.12) {
    ctx.beginPath();
    for (let i = 0; i < lobes; i += 1) {
      const a = (i * TAU) / lobes;
      const wobble = 1 + Math.sin(a * 3 + seed * 2.1) * jaggedness + Math.cos(a * 5 - seed) * (jaggedness * 0.5);
      const r = radius * wobble;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  _drawTelegraph(ctx, radius, progress, elapsedSec) {
    const pulse = 0.65 + Math.sin(elapsedSec * 12) * 0.35;

    // Subtle floor warning wash
    ctx.fillStyle = `rgba(255, 107, 26, ${0.08 + progress * 0.12})`;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();

    // Rotating dashed outer caution ring
    ctx.save();
    ctx.rotate(elapsedSec * 1.1);
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = `rgba(255, 183, 3, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Shrinking impact countdown ring
    const dropR = Math.max(6, radius * (1 - progress));
    ctx.strokeStyle = 'rgba(255, 107, 26, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, dropR, 0, TAU);
    ctx.stroke();

    // Center crosshair
    ctx.strokeStyle = `rgba(255, 183, 3, ${0.65 + pulse * 0.3})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
  }

  _drawMolten(ctx, radius, intensity, seed, elapsedSec) {
    const pulse = 0.9 + Math.sin(elapsedSec * 7 + seed) * 0.1;

    // Radiant molten aura
    const aura = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 1.45);
    aura.addColorStop(0, `rgba(255, 107, 26, ${0.42 * intensity * pulse})`);
    aura.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.45, 0, TAU);
    ctx.fill();

    // Flowing liquid pool
    this._buildOrganicPolygon(ctx, radius * 0.95, seed, 14, 0.1);
    const poolGrad = ctx.createRadialGradient(-4, -4, 4, 0, 0, radius);
    poolGrad.addColorStop(0, '#fff099');
    poolGrad.addColorStop(0.35, '#ff8811');
    poolGrad.addColorStop(0.78, '#e83f00');
    poolGrad.addColorStop(1, '#8c1d00');
    ctx.fillStyle = poolGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 183, 3, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Subtle flowing thermal ripples
    ctx.strokeStyle = 'rgba(255, 240, 165, 0.48)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 2; i += 1) {
      const rippleR = radius * (0.28 + ((elapsedSec * 0.35 + i * 0.5) % 0.55));
      ctx.beginPath();
      ctx.arc(Math.sin(elapsedSec * 2 + i) * 3, Math.cos(elapsedSec * 2 + i) * 3, rippleR, 0, TAU);
      ctx.stroke();
    }
  }

  _drawCooling(ctx, radius, progress, intensity, seed, elapsedSec) {
    // Fading ember aura
    const aura = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.25);
    aura.addColorStop(0, `rgba(232, 72, 16, ${0.28 * intensity})`);
    aura.addColorStop(1, 'rgba(120, 30, 10, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.25, 0, TAU);
    ctx.fill();

    // Darkening viscous body
    this._buildOrganicPolygon(ctx, radius * 0.96, seed, 14, 0.13);
    const coolGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, radius);
    const coreAlpha = 0.35 + intensity * 0.6;
    coolGrad.addColorStop(0, `rgba(255, 120, 36, ${coreAlpha})`);
    coolGrad.addColorStop(0.55, '#6e2618');
    coolGrad.addColorStop(1, '#26171a');
    ctx.fillStyle = coolGrad;
    ctx.fill();

    ctx.strokeStyle = `rgba(180, 72, 42, ${0.4 + intensity * 0.4})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Progressive crust fracture lines forming as progress -> 1
    ctx.save();
    ctx.clip();
    const crackAlpha = 0.25 + progress * 0.65;
    ctx.strokeStyle = `rgba(22, 16, 18, ${crackAlpha})`;
    ctx.lineWidth = 2.2;
    this._traceCrackNetwork(ctx, radius, seed);
    ctx.stroke();

    // Subtle ember glow inside cracks
    ctx.strokeStyle = `rgba(255, 110, 32, ${(1 - progress) * (0.45 + Math.sin(elapsedSec * 5) * 0.1)})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  _drawCrusted(ctx, radius, seed, heatRatio = 0, isHeating = false, elapsedSec = 0) {
    // Active beam-heating thermal aura
    if (isHeating || heatRatio > 0) {
      const pulse = isHeating ? 0.85 + Math.sin(elapsedSec * 15) * 0.15 : 0.7;
      const aura = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.38);
      aura.addColorStop(0, `rgba(255, 130, 32, ${(0.15 + heatRatio * 0.45) * pulse})`);
      aura.addColorStop(1, 'rgba(255, 84, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.38, 0, TAU);
      ctx.fill();
    }

    // Hard shadow under solid crust
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    this._buildOrganicPolygon(ctx, radius * 1.02, seed + 0.1, 12, 0.16);
    ctx.fill();

    // Solid dark matte basalt/slag crust gradually warming internally with heatRatio
    this._buildOrganicPolygon(ctx, radius * 0.96, seed, 12, 0.16);
    const crustGrad = ctx.createRadialGradient(-6, -6, 4, 0, 0, radius);
    crustGrad.addColorStop(0, heatRatio > 0.2 ? '#59342a' : '#363b45');
    crustGrad.addColorStop(0.65, '#22252d');
    crustGrad.addColorStop(1, '#14161c');
    ctx.fillStyle = crustGrad;
    ctx.fill();

    ctx.strokeStyle = isHeating ? '#ff9f1c' : (heatRatio > 0 ? '#9e5332' : '#4a5568');
    ctx.lineWidth = isHeating ? 2.4 : 2;
    ctx.stroke();

    // Hardened surface fissures glowing hotter as heatRatio increases
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#0b0d12';
    ctx.lineWidth = 2.8;
    this._traceCrackNetwork(ctx, radius, seed);
    ctx.stroke();

    if (heatRatio > 0) {
      const crackAlpha = 0.35 + heatRatio * 0.65;
      ctx.strokeStyle = heatRatio > 0.65
        ? `rgba(255, 224, 130, ${crackAlpha})`
        : `rgba(255, 118, 36, ${crackAlpha})`;
      ctx.lineWidth = 1.2 + heatRatio * 1.4;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(110, 44, 34, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // Clean radial heat progress ring around the crust
    if (heatRatio > 0) {
      ctx.strokeStyle = 'rgba(255, 183, 3, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = isHeating ? '#ffd166' : '#ff8811';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const heatAngle = -Math.PI / 2 + TAU * heatRatio;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6, -Math.PI / 2, heatAngle);
      ctx.stroke();

      const markerX = Math.cos(heatAngle) * (radius + 6);
      const markerY = Math.sin(heatAngle) * (radius + 6);
      const markerPulse = isHeating ? 0.8 + Math.sin(elapsedSec * 12) * 0.2 : 1;
      ctx.fillStyle = `rgba(255, 247, 224, ${markerPulse})`;
      ctx.beginPath();
      ctx.arc(markerX, markerY, isHeating ? 3.2 : 2.4, 0, TAU);
      ctx.fill();
    }
  }

  _drawCleared(ctx, radius, clearTimer) {
    // One-shot shatter / vaporization ring immediately after reaching CLEARED
    if (clearTimer < 0.75) {
      const t = clearTimer / 0.75;
      const shockR = radius * (0.9 + t * 0.75);
      ctx.strokeStyle = `rgba(46, 229, 157, ${(1 - t) * 0.85})`;
      ctx.lineWidth = 3 * (1 - t) + 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, shockR, 0, TAU);
      ctx.stroke();
    }

    // Distinct cool cleared deck zone (not molten)
    ctx.fillStyle = 'rgba(14, 22, 26, 0.68)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.88, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(46, 229, 157, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.88, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Clean check emblem indicating hazard is cleared
    ctx.strokeStyle = '#2ee59d';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 1);
    ctx.lineTo(-3, 9);
    ctx.lineTo(12, -8);
    ctx.stroke();
  }

  _traceCrackNetwork(ctx, radius, seed) {
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * TAU) / 5 + seed * 0.7;
      const midR = radius * 0.45;
      const endR = radius * 0.92;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a + 0.18) * midR, Math.sin(a + 0.18) * midR);
      ctx.lineTo(Math.cos(a - 0.12) * endR, Math.sin(a - 0.12) * endR);
    }
  }
}
