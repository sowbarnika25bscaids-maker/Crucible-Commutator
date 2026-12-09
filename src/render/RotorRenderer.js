import { SegmentTypes } from '../gameplay/CommutatorRotor.js';
import { TAU } from '../core/MathUtils.js';

/**
 * Pure Canvas 2D renderer for CommutatorRotor entities.
 * Draws the housing bezel, rotating commutator segments, insulation gaps,
 * cooling vents, central mechanical axle, electrical glow, and direction cues.
 */
export class RotorRenderer {
  /**
   * Render a CommutatorRotor onto the 1280x720 logical canvas.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../gameplay/CommutatorRotor.js').CommutatorRotor} rotor
   * @param {number} [alpha=0] Interpolation factor in [0, 1]
   * @param {number} [elapsedSec=0] Elapsed time for subtle ambient glow pulse
   */
  render(ctx, rotor, alpha = 0, elapsedSec = 0) {
    if (!rotor) return;

    const { x, y, radius, direction, active, angularVelocity } = rotor;
    const renderAngle = rotor.getInterpolatedAngle(alpha);
    const trackOuter = radius * 0.89;
    const trackInner = radius * 0.56;
    const hubRadius = radius * 0.25;

    ctx.save();
    ctx.translate(x, y);

    // 1. Subtle electrical & thermal aura behind the rotor
    this._drawElectricalGlow(ctx, radius, active, elapsedSec);

    // 2. Stationary cast-iron mounting cradle & outer housing bezel
    this._drawOuterHousing(ctx, radius);

    // 3. Rotating rotor body (outer metal rim, segments, spokes, axle)
    ctx.save();
    ctx.rotate(renderAngle);

    this._drawOuterMetalRing(ctx, radius, trackOuter);
    this._drawSegments(ctx, rotor.segments, trackInner, trackOuter);
    this._drawSegmentDividers(ctx, rotor.segments, trackInner, trackOuter);
    this._drawInnerCollarAndSpokes(ctx, trackInner, hubRadius);
    this._drawCentralAxle(ctx, hubRadius);

    ctx.restore();

    // 4. Stationary direction indicator arcs & telemetry readout
    this._drawDirectionIndicator(ctx, radius, direction, angularVelocity, active, elapsedSec);

    ctx.restore();
  }

  _drawElectricalGlow(ctx, radius, active, elapsedSec) {
    const pulse = active ? 0.85 + Math.sin(elapsedSec * 4.5) * 0.15 : 0.35;
    const glow = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.42);
    glow.addColorStop(0, `rgba(255, 159, 28, ${0.14 * pulse})`);
    glow.addColorStop(0.55, `rgba(56, 232, 255, ${0.12 * pulse})`);
    glow.addColorStop(1, 'rgba(10, 14, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.42, 0, TAU);
    ctx.fill();
  }

  _drawOuterHousing(ctx, radius) {
    // Structural mounting struts extending slightly into the foundry bay
    ctx.fillStyle = '#121720';
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(side * (radius + 4) - (side < 0 ? 34 : 0), -22, 34, 44, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Heavy stationary bezel ring
    const bezelOuter = radius + 18;
    const bezelInner = radius + 3;
    const bezelGrad = ctx.createRadialGradient(0, 0, bezelInner, 0, 0, bezelOuter);
    bezelGrad.addColorStop(0, '#10141c');
    bezelGrad.addColorStop(0.5, '#222b38');
    bezelGrad.addColorStop(1, '#141922');

    ctx.fillStyle = bezelGrad;
    ctx.beginPath();
    ctx.arc(0, 0, bezelOuter, 0, TAU);
    ctx.arc(0, 0, bezelInner, 0, TAU, true);
    ctx.fill();

    ctx.strokeStyle = '#3b485e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, bezelOuter, 0, TAU);
    ctx.stroke();

    // 8 machined housing bolts
    const boltRadius = radius + 10.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * TAU) / 8 + Math.PI / 8;
      const bx = Math.cos(a) * boltRadius;
      const by = Math.sin(a) * boltRadius;
      ctx.fillStyle = '#47566f';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0d1118';
      ctx.beginPath();
      ctx.arc(bx, by, 1.3, 0, TAU);
      ctx.fill();
    }
  }

  _drawOuterMetalRing(ctx, radius, trackOuter) {
    const rimGrad = ctx.createRadialGradient(0, 0, trackOuter, 0, 0, radius);
    rimGrad.addColorStop(0, '#3a4659');
    rimGrad.addColorStop(0.55, '#596982');
    rimGrad.addColorStop(1, '#232b38');

    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.arc(0, 0, trackOuter, 0, TAU, true);
    ctx.fill();

    // Subtle rotation tick notches on the outer steel rim
    ctx.strokeStyle = 'rgba(13, 17, 24, 0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i += 1) {
      const a = (i * TAU) / 16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (trackOuter + 2), Math.sin(a) * (trackOuter + 2));
      ctx.lineTo(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2));
      ctx.stroke();
    }
  }

  _drawSegments(ctx, segments, trackInner, trackOuter) {
    const midRadius = (trackInner + trackOuter) * 0.5;

    for (const seg of segments) {
      const { startAngle, endAngle, type, visual } = seg;
      const midAngle = (startAngle + endAngle) * 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, trackOuter, startAngle, endAngle);
      ctx.arc(0, 0, trackInner, endAngle, startAngle, true);
      ctx.closePath();

      // Segment fill
      if (type === SegmentTypes.CONDUCTIVE_POS || type === SegmentTypes.CONDUCTIVE_NEG) {
        const grad = ctx.createRadialGradient(0, 0, trackInner, 0, 0, trackOuter);
        grad.addColorStop(0, visual.secondaryColor);
        grad.addColorStop(0.5, visual.primaryColor);
        grad.addColorStop(1, visual.strokeColor);
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp bevel highlight along outer arc
        ctx.strokeStyle = visual.strokeColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, trackOuter - 2, startAngle + 0.02, endAngle - 0.02);
        ctx.stroke();

        // Polarity label (+ / -)
        const lx = Math.cos(midAngle) * midRadius;
        const ly = Math.sin(midAngle) * midRadius;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(midAngle + Math.PI / 2);
        ctx.fillStyle = '#0b0e14';
        ctx.font = '700 18px "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(visual.label, 0, 0);
        ctx.restore();
      } else if (type === SegmentTypes.DEAD_GAP) {
        ctx.fillStyle = visual.primaryColor;
        ctx.fill();

        // Clip inside sector to draw dark mica insulator ribs
        ctx.clip();
        ctx.strokeStyle = '#252d3b';
        ctx.lineWidth = 2;
        const span = endAngle - startAngle;
        const steps = Math.max(3, Math.floor((span * midRadius) / 11));
        for (let i = 1; i < steps; i += 1) {
          const a = startAngle + (span * i) / steps;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (trackInner + 4), Math.sin(a) * (trackInner + 4));
          ctx.lineTo(Math.cos(a + 0.04) * (trackOuter - 4), Math.sin(a + 0.04) * (trackOuter - 4));
          ctx.stroke();
        }
      } else if (type === SegmentTypes.COOLING_VENT) {
        ctx.fillStyle = visual.primaryColor;
        ctx.fill();

        // Slotted louver vents with subtle internal furnace warmth
        const span = endAngle - startAngle;
        const slots = 3;
        for (let i = 1; i <= slots; i += 1) {
          const a = startAngle + (span * i) / (slots + 1);
          ctx.strokeStyle = 'rgba(255, 107, 26, 0.55)';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (trackInner + 9), Math.sin(a) * (trackInner + 9));
          ctx.lineTo(Math.cos(a) * (trackOuter - 9), Math.sin(a) * (trackOuter - 9));
          ctx.stroke();

          ctx.strokeStyle = '#0a0d12';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  _drawSegmentDividers(ctx, segments, trackInner, trackOuter) {
    ctx.strokeStyle = '#07090d';
    ctx.lineWidth = 3;
    for (const seg of segments) {
      const a = seg.startAngle;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * trackInner, Math.sin(a) * trackInner);
      ctx.lineTo(Math.cos(a) * trackOuter, Math.sin(a) * trackOuter);
      ctx.stroke();
    }

    // Inner track boundary ring
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, trackInner, 0, TAU);
    ctx.stroke();
  }

  _drawInnerCollarAndSpokes(ctx, trackInner, hubRadius) {
    // Dark recessed rotor web
    ctx.fillStyle = '#0d1118';
    ctx.beginPath();
    ctx.arc(0, 0, trackInner - 1, 0, TAU);
    ctx.fill();

    // 4 rotating structural spokes so spin is unmistakable near center
    ctx.strokeStyle = '#2c3647';
    ctx.lineWidth = 12;
    ctx.lineCap = 'butt';
    for (let i = 0; i < 4; i += 1) {
      const a = (i * TAU) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * hubRadius, Math.sin(a) * hubRadius);
      ctx.lineTo(Math.cos(a) * (trackInner - 2), Math.sin(a) * (trackInner - 2));
      ctx.stroke();
    }

    // Copper trim highlight on spokes
    ctx.strokeStyle = 'rgba(224, 159, 62, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * TAU) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (hubRadius + 4), Math.sin(a) * (hubRadius + 4));
      ctx.lineTo(Math.cos(a) * (trackInner - 6), Math.sin(a) * (trackInner - 6));
      ctx.stroke();
    }
  }

  _drawCentralAxle(ctx, hubRadius) {
    // Machined steel hub plate
    const hubGrad = ctx.createRadialGradient(-6, -6, 4, 0, 0, hubRadius);
    hubGrad.addColorStop(0, '#5a6880');
    hubGrad.addColorStop(0.65, '#2b3444');
    hubGrad.addColorStop(1, '#171d27');

    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, hubRadius, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#e09f3e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, hubRadius - 4, 0, TAU);
    ctx.stroke();

    // Rotating shaft keyway marker
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(hubRadius * 0.42, -3, hubRadius * 0.45, 6);

    // Center drive nut
    ctx.fillStyle = '#0f131a';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, hubRadius * 0.36, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  _drawDirectionIndicator(ctx, radius, direction, angularVelocity, active, elapsedSec) {
    const arcRadius = radius + 30;
    const isCW = direction >= 0;
    const color = active ? '#38e8ff' : '#657287';

    // Top and bottom directional guide arcs
    for (const baseAngle of [-Math.PI / 2, Math.PI / 2]) {
      const sweep = 0.42;
      const start = baseAngle - sweep * 0.5;
      const end = baseAngle + sweep * 0.5;

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, arcRadius, start, end);
      ctx.stroke();

      // Arrowhead pointing in rotation direction (CW = increasing angle, CCW = decreasing)
      const tipAngle = isCW ? end : start;
      const tangent = tipAngle + (isCW ? Math.PI / 2 : -Math.PI / 2);
      const tx = Math.cos(tipAngle) * arcRadius;
      const ty = Math.sin(tipAngle) * arcRadius;

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(tangent);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Subtle animated pulse dot on outer indicator track
    if (active) {
      const indicatorAngle = ((elapsedSec * angularVelocity * direction) % TAU + TAU) % TAU;
      ctx.fillStyle = 'rgba(56, 232, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(Math.cos(indicatorAngle) * (radius + 23), Math.sin(indicatorAngle) * (radius + 23), 2.5, 0, TAU);
      ctx.fill();
    }

    // Telemetry label mounted below the bezel
    const dirLabel = isCW ? 'CW ↻' : 'CCW ↺';
    const stateLabel = active ? `${dirLabel} • ${angularVelocity.toFixed(2)} RAD/S` : 'ROTOR HALTED';
    ctx.fillStyle = 'rgba(11, 15, 21, 0.85)';
    ctx.strokeStyle = '#2c3647';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-84, radius + 40, 168, 22, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = active ? '#38e8ff' : '#9aa7ba';
    ctx.font = '600 11px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stateLabel, 0, radius + 51);
  }
}
