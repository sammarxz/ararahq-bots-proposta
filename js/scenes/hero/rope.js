import { fillCircle } from '../../core/canvas.js';
import { progressIn } from '../../core/math.js';

const OPACITY = 0.38;
const NAIL_RADIUS = 3;

/** Ponta solta depois que o fio arrebenta: chicoteia e para. */
function traceSnapped(ctx, nail, length, snapped) {
  const whip = Math.cos(snapped * 15) * Math.exp(-snapped * 3) * length * 0.55;
  const drop = length * (0.86 - snapped * 0.1);
  ctx.bezierCurveTo(
    nail.x + whip * 0.1,
    nail.y + drop * 0.4,
    nail.x + whip * 0.7,
    nail.y + drop * 0.7,
    nail.x + whip,
    nail.y + drop,
  );
}

/**
 * Fio entre o prego e o furo da placa.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} rope
 * @param {{ x: number, y: number }} rope.nail
 * @param {{ x: number, y: number }} rope.end
 * @param {number} rope.length
 * @param {string} rope.color
 * @param {number} [rope.opacity]
 * @param {number} [rope.snapped]   0 inteiro; acima disso, quanto já passou da quebra
 */
export function drawRope(ctx, { nail, end, length, color, opacity = 1, snapped = 0 }) {
  const alpha = OPACITY * opacity * (1 - progressIn(snapped, 0.6, 1));
  if (alpha <= 0) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(nail.x, nail.y);
  if (snapped > 0) traceSnapped(ctx, nail, length, snapped);
  else ctx.lineTo(end.x, end.y);
  ctx.stroke();
  fillCircle(ctx, nail.x, nail.y, NAIL_RADIUS);
  ctx.restore();
}
