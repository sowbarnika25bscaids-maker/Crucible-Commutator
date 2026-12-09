import { BrushContactStatus } from '../gameplay/BrushSystem.js';
import { TAU } from '../core/MathUtils.js';

const STATUS_STYLE = Object.freeze({
  [BrushContactStatus.POSITIVE]: Object.freeze({
    color: '#ffb703',
    glow: 'rgba(255, 183, 3, 0.55)',
    badgeBorder: 'rgba(255, 183, 3, 0.75)',
    tag: 'POS (+)'
  }),
  [BrushContactStatus.NEGATIVE]: Object.freeze({
    color: '#38e8ff',
    glow: 'rgba(56, 232, 255, 0.55)',
    badgeBorder: 'rgba(56, 232, 255, 0.75)',
    tag: 'NEG (−)'
  }),
  [BrushContactStatus.DEAD_GAP]: Object.freeze({
    color: '#ff4d6d',
    glow: 'rgba(255, 77, 109, 0.45)',
    badgeBorder: 'rgba(255, 77, 109, 0.75)',
    tag: 'DEAD GAP'
  }),
  [BrushContactStatus.COOLING_VENT]: Object.freeze({
    color: '#ff6b1a',
    glow: 'rgba(255, 107, 26, 0.5)',
    badgeBorder: 'rgba(255, 107, 26, 0.75)',
    tag: 'VENT'
  }),
  [BrushContactStatus.NONE]: Object.freeze({
    color: '#7a889e',
    glow: 'rgba(122, 136, 158, 0.2)',
    badgeBorder: '#3a4659',
    tag: 'LIFTED'
  })
});

/**
 * Canvas 2D renderer for brush contact assemblies aligned around a CommutatorRotor.
 * Draws metallic arms, copper contact tips, engaged/lifted travel, contact glow,
 * and upright status badges for each segment type.
 */
export class BrushRenderer {
  constructor() {
    this._visualStates = new Map();
  }

  reset() {
    this._visualStates.clear();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../gameplay/CommutatorRotor.js').CommutatorRotor} rotor
   * @param {Array<Object>} brushes
   * @param {Object} [options]
   * @param {string | null} [options.hoveredBrushId=null]
   * @param {number} [options.elapsedSec=0]
   */
  render(ctx, rotor, brushes, { hoveredBrushId = null, elapsedSec = 0 } = {}) {
    if (!rotor || !brushes || brushes.length === 0) return;

    for (const brush of brushes) {
      const isHovered = brush.id === hoveredBrushId;
      let visualState = this._visualStates.get(brush.id);
      if (!visualState) {
        visualState = {
          engaged: brush.engaged,
          changedAt: -Infinity
        };
        this._visualStates.set(brush.id, visualState);
      } else if (visualState.engaged !== brush.engaged) {
        visualState.engaged = brush.engaged;
        visualState.changedAt = elapsedSec;
      }
      this._renderSingleBrush(ctx, rotor, brush, isHovered, elapsedSec, visualState);
    }
  }

  _renderSingleBrush(ctx, rotor, brush, isHovered, elapsedSec, visualState) {
    const style = brush.engaged
      ? (STATUS_STYLE[brush.contactStatus] ?? STATUS_STYLE[BrushContactStatus.NONE])
      : STATUS_STYLE[BrushContactStatus.NONE];

    const trackRadius = rotor.radius * 0.74;
    const retractDist = brush.liftProgress * 64;
    const tipX = trackRadius + retractDist;
    const mountInner = rotor.radius + 18;
    const mountOuter = rotor.radius + 54;

    ctx.save();
    ctx.translate(rotor.x, rotor.y);
    ctx.rotate(brush.stationAngle);

    // 1. Metallic spring-loaded brush arm connecting mount housing to copper shoe
    const armStart = tipX + 18;
    const armEnd = mountOuter - 8;
    ctx.fillStyle = '#252f3f';
    ctx.strokeStyle = isHovered ? '#38e8ff' : '#4a5970';
    ctx.lineWidth = isHovered ? 2 : 1.5;

    ctx.beginPath();
    ctx.roundRect(armStart, -8, Math.max(10, armEnd - armStart), 16, 3);
    ctx.fill();
    ctx.stroke();

    // Central spring guide rod
    ctx.strokeStyle = '#9aa7ba';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(armStart + 4, 0);
    ctx.lineTo(mountOuter - 10, 0);
    ctx.stroke();

    const transitionAge = elapsedSec - visualState.changedAt;
    if (transitionAge >= 0 && transitionAge < 0.32) {
      const progress = transitionAge / 0.32;
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = brush.engaged ? style.color : '#9aa7ba';
      ctx.lineWidth = 2 * (1 - progress) + 0.5;
      ctx.beginPath();
      ctx.arc(tipX + 11, 0, 15 + progress * 18, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Copper contact tip / shoe
    const shoeGrad = ctx.createLinearGradient(tipX, -11, tipX + 22, 11);
    if (brush.engaged) {
      shoeGrad.addColorStop(0, '#ffd089');
      shoeGrad.addColorStop(0.5, '#e09f3e');
      shoeGrad.addColorStop(1, '#9e6223');
    } else {
      shoeGrad.addColorStop(0, '#8d7354');
      shoeGrad.addColorStop(1, '#52412f');
    }

    ctx.fillStyle = shoeGrad;
    ctx.strokeStyle = brush.engaged ? '#ffdfab' : '#657287';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(tipX, -11, 22, 22, 3);
    ctx.fill();
    ctx.stroke();

    // 3. Visible contact point feedback when engaged on a rotor segment
    if (brush.engaged && brush.inContact) {
      this._drawContactFeedback(ctx, tipX, brush.contactStatus, style, elapsedSec);
    }

    // 4. Outer bolted brush station housing
    const housingGrad = ctx.createLinearGradient(mountInner, -18, mountOuter, 18);
    housingGrad.addColorStop(0, '#1c2330');
    housingGrad.addColorStop(1, '#10141c');

    ctx.fillStyle = housingGrad;
    ctx.strokeStyle = isHovered ? '#38e8ff' : style.badgeBorder;
    ctx.lineWidth = isHovered ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.roundRect(mountInner, -18, mountOuter - mountInner, 36, 5);
    ctx.fill();
    ctx.stroke();

    // Corner mounting rivets
    ctx.fillStyle = '#55657d';
    for (const ry of [-12, 12]) {
      ctx.beginPath();
      ctx.arc(mountOuter - 7, ry, 2.2, 0, TAU);
      ctx.fill();
    }

    // Status LED inside housing
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.arc(mountInner + 11, 0, 4.5, 0, TAU);
    ctx.fill();
    if (brush.engaged) {
      ctx.fillStyle = style.glow;
      ctx.beginPath();
      ctx.arc(mountInner + 11, 0, 9, 0, TAU);
      ctx.fill();
    }

    ctx.restore();

    // 5. Upright telemetry badge anchored radially outside the mount
    this._drawBrushBadge(ctx, rotor, brush, style, isHovered);
  }

  _drawContactFeedback(ctx, tipX, status, style, elapsedSec) {
    const pulse = 0.8 + Math.sin(elapsedSec * 14) * 0.2;

    // Contact glow halo right at the shoe-to-track interface
    const halo = ctx.createRadialGradient(tipX, 0, 2, tipX, 0, 22);
    halo.addColorStop(0, style.color);
    halo.addColorStop(0.45, style.glow);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(tipX, 0, 22 * pulse, 0, TAU);
    ctx.fill();

    // Distinct micro-indicator per segment type
    if (status === BrushContactStatus.POSITIVE || status === BrushContactStatus.NEGATIVE) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tipX, 0, 3.6, 0, TAU);
      ctx.fill();

      // Subtle conductive arc whiskers
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 1.6;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(tipX, dir * 5);
        ctx.lineTo(tipX - 6, dir * (10 + Math.sin(elapsedSec * 20 + dir) * 2));
        ctx.stroke();
      }
    } else if (status === BrushContactStatus.DEAD_GAP) {
      // Open-circuit crimson cross at contact tip
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tipX - 5, -5);
      ctx.lineTo(tipX + 5, 5);
      ctx.moveTo(tipX - 5, 5);
      ctx.lineTo(tipX + 5, -5);
      ctx.stroke();
    } else if (status === BrushContactStatus.COOLING_VENT) {
      // Thermal vent ring pulse
      ctx.strokeStyle = '#ff6b1a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(tipX, 0, 8 + Math.sin(elapsedSec * 10) * 2, 0, TAU);
      ctx.stroke();
    }
  }

  _drawBrushBadge(ctx, rotor, brush, style, isHovered) {
    const badgeDist = rotor.radius + 94;
    const bx = rotor.x + Math.cos(brush.stationAngle) * badgeDist;
    const by = rotor.y + Math.sin(brush.stationAngle) * badgeDist;
    const text = `${brush.label} • ${style.tag}`;

    ctx.save();
    ctx.font = '600 11px "Cascadia Mono", Consolas, monospace';
    const textWidth = ctx.measureText(text).width;
    const boxW = Math.max(96, textWidth + 22);
    const boxH = 24;

    ctx.fillStyle = 'rgba(11, 15, 21, 0.9)';
    ctx.strokeStyle = isHovered ? '#38e8ff' : style.badgeBorder;
    ctx.lineWidth = isHovered ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.roundRect(bx - boxW * 0.5, by - boxH * 0.5, boxW, boxH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx, by + 0.5);
    ctx.restore();
  }
}
