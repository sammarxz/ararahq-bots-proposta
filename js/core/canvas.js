/**
 * Canvas em pixels de CSS: quem desenha não precisa pensar na densidade da tela.
 */

/** Ajusta o tamanho do canvas e devolve o contexto já na escala certa. */
export function fitCanvas(canvas, width, height, ratio) {
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

/** Canvas fora da tela, para desenhar uma vez e reaproveitar em todo quadro. */
export function createBuffer(width, height, ratio) {
  const canvas = document.createElement('canvas');
  return { canvas, ctx: fitCanvas(canvas, width, height, ratio) };
}

export function fillCircle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
