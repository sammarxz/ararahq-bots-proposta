import { MACAW } from './macaw-frames.js';

/**
 * A arara em voo. Corpo e cauda são camadas separadas, para um objeto poder
 * passar entre as duas. Tudo é posicionado pelas garras, porque é por ali que
 * ela segura a placa.
 */

const FRAME_COUNT = MACAW.grips.length;

function loadImage(src) {
  const image = new Image();
  image.src = src;
  return image;
}

export function createMacaw() {
  const images = Object.fromEntries(Object.entries(MACAW.layers).map(([layer, src]) => [layer, loadImage(src)]));

  const isReady = () => Object.values(images).every((image) => image.complete && image.naturalWidth);

  return {
    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {'tail'|'body'} layer
     * @param {{ x: number, y: number, width: number, tilt: number, wingbeat: number }} pose
     *        x e y são as garras; wingbeat vai de 0 a 1 numa batida de asa
     */
    draw(ctx, layer, { x, y, width, tilt, wingbeat }) {
      if (!isReady()) return;

      const frame = Math.floor(wingbeat * FRAME_COUNT) % FRAME_COUNT;
      const column = frame % MACAW.columns;
      const row = Math.floor(frame / MACAW.columns);
      const scale = width / MACAW.width;
      const [gripX, gripY] = MACAW.grips[frame];

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.drawImage(
        images[layer],
        column * MACAW.width,
        row * MACAW.height,
        MACAW.width,
        MACAW.height,
        -gripX * scale,
        -gripY * scale,
        width,
        MACAW.height * scale,
      );
      ctx.restore();
    },
  };
}
