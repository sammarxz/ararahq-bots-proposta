import { createBuffer, fillCircle } from '../core/canvas.js';
import { token } from '../core/dom.js';

/**
 * Placas de "contrata-se" pintadas uma vez em canvas e reaproveitadas em todo
 * quadro. As medidas são frações da largura da placa.
 */

const HEADLINE = 'CONTRATA-SE';
const SEPARATOR = ' · ';

const setFont = (ctx, size) => {
  ctx.font = `800 ${size}px "Barlow Condensed"`;
};

function fillPanel(ctx, { y, width, height, radius, color }) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(0, y, width, height, radius);
  ctx.fill();
}

/** Chapa com espessura, moldura e os dois furos. */
function paintBoard({ width, height, depth, radius, frame, hole, ratio }) {
  const { canvas, ctx } = createBuffer(width, height + depth * 1.2, ratio);

  fillPanel(ctx, { y: depth, width, height, radius, color: token('--color-gold-edge') });
  fillPanel(ctx, { y: 0, width, height, radius, color: token('--color-gold') });

  ctx.strokeStyle = token('--color-ink');
  ctx.fillStyle = token('--color-ink');
  ctx.lineWidth = frame.stroke;
  ctx.beginPath();
  ctx.roundRect(frame.inset, frame.inset, width - frame.inset * 2, height - frame.inset * 2, frame.radius);
  ctx.stroke();

  fillCircle(ctx, hole.inset, hole.inset, hole.radius);
  fillCircle(ctx, width - hole.inset, hole.inset, hole.radius);

  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

/** Placa de uma vaga só. */
export function paintJobSign(job, width, ratio) {
  const unit = width / 230;
  const height = width * 0.487;
  const { canvas, ctx } = paintBoard({
    width,
    height,
    depth: 5 * unit,
    radius: 7 * unit,
    frame: { inset: 6.5 * unit, stroke: 2.2 * unit, radius: 4 * unit },
    hole: { inset: 16 * unit, radius: 3 * unit },
    ratio,
  });

  ctx.textAlign = 'center';
  setFont(ctx, 39 * unit);
  ctx.fillText(HEADLINE, width / 2, 57 * unit);
  setFont(ctx, 27 * unit);
  ctx.fillText(job, width / 2, 85 * unit);

  return { canvas, width, height, fullHeight: height + 6 * unit };
}

/**
 * Placa com quatro vagas, duas por linha. Devolve também onde está cada palavra
 * (`words`), para quem quiser riscar por cima.
 */
export function paintListSign(rows, width, ratio) {
  const height = width * 0.422;
  const { canvas, ctx } = paintBoard({
    width,
    height,
    depth: width * 0.0135,
    radius: width * 0.02,
    frame: { inset: width * 0.02, stroke: width * 0.0056, radius: width * 0.011 },
    hole: { inset: width * 0.049, radius: width * 0.009 },
    ratio,
  });

  ctx.textAlign = 'center';
  setFont(ctx, width * 0.174);
  ctx.fillText(HEADLINE, width / 2, width * 0.186);

  ctx.textAlign = 'left';
  setFont(ctx, width * 0.082);
  const widthOf = (text) => ctx.measureText(text).width;

  const words = rows.flatMap(([first, second], row) => {
    const baseline = width * (0.274 + row * 0.078);
    const text = first + SEPARATOR + second;
    const left = (width - widthOf(text)) / 2;
    ctx.fillText(text, left, baseline);
    return [
      { x: left, y: baseline, width: widthOf(first) },
      { x: left + widthOf(first + SEPARATOR), y: baseline, width: widthOf(second) },
    ];
  });

  return { canvas, width, height, fullHeight: height + width * 0.0162, words };
}
