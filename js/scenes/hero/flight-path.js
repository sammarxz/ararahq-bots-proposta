import { easeOutCubic, lerp, progressIn, smoothstep } from '../../core/math.js';
import { TIMING } from './timing.js';

/**
 * Trajetórias do hero. São funções puras: recebem o progresso e devolvem a pose,
 * então a cena anda para frente e para trás sem guardar estado.
 */

const PATH = {
  desktop: { drop: 0.13, liftX: 0.58, liftY: 0.37, liftScale: 0.56, exitScale: 0.44, dip: 0.98 },
  mobile: { drop: 0.15, liftX: 0.6, liftY: 0.33, liftScale: 0.8, exitScale: 0.7, dip: 0.92 },
};

const pathFor = (viewport) => (viewport.isMobile ? PATH.mobile : PATH.desktop);

/** Pose da placa, medida no ponto em que a arara segura. */
export function signPose(progress, sign, viewport) {
  const { width, height } = viewport;
  const path = pathFor(viewport);
  const pivot = sign.holes.left;

  // o fio da direita solta: a placa cai, passa do ponto e assenta
  const fall = progressIn(progress, TIMING.grab, TIMING.lift);
  const angle = fall ? path.drop * (1 - Math.exp(-5.2 * fall) * Math.cos(fall * 13)) : 0;

  const dx = sign.grip.x - pivot.x;
  const dy = sign.grip.y - pivot.y;
  const hanging = {
    x: sign.x + pivot.x + Math.cos(angle) * dx - Math.sin(angle) * dy,
    y: sign.y + pivot.y + Math.sin(angle) * dx + Math.cos(angle) * dy,
  };

  const lift = smoothstep(progressIn(progress, TIMING.lift, TIMING.carry));
  const exit = Math.pow(progressIn(progress, TIMING.carry - 0.03, TIMING.gone), 1.55);

  return {
    x: lerp(lerp(hanging.x, width * path.liftX, lift), width * 1.02 + sign.width * 0.45, exit),
    y: lerp(lerp(hanging.y, height * path.liftY, lift), -height * 0.75, exit),
    angle: lerp(angle, -0.05, lift),
    scale: lerp(lerp(1, path.liftScale, lift), path.exitScale, exit),
  };
}

const quadratic = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;

function macawWidth(sign, { width, height, isMobile }, lift) {
  if (isMobile) return lerp(width * 1.12, width * 1.02, lift);
  return lerp(Math.min(sign.width * 0.62, height * 0.92), Math.min(sign.width * 0.56, height * 0.84), lift);
}

/** Pose da arara, medida nas garras. */
export function macawPose(progress, grip, sign, viewport) {
  const { width, height } = viewport;
  const lift = smoothstep(progressIn(progress, TIMING.lift, TIMING.carry));
  const size = macawWidth(sign, viewport, lift);
  const above = { x: grip.x - width * 0.03, y: sign.y - size * 0.4 };
  const held = { x: grip.x, y: grip.y + sign.width * 0.004 };

  // entra por baixo, em curva, até ficar acima da placa
  if (progress < TIMING.above) {
    const t = progressIn(progress, TIMING.enter, TIMING.above);
    const eased = t * 0.8 + easeOutCubic(t) * 0.2;
    return {
      x: quadratic(-size * 0.75, width * 0.4, above.x, eased),
      y: quadratic(height * 1.02, height * pathFor(viewport).dip, above.y, eased),
      width: size,
      tilt: lerp(-0.34, -0.1, eased),
    };
  }

  // desce até a borda
  if (progress < TIMING.grab) {
    const t = progressIn(progress, TIMING.above, TIMING.grab);
    return {
      x: lerp(above.x, held.x, smoothstep(t)),
      y: lerp(above.y, held.y, smoothstep(t)),
      width: size,
      tilt: lerp(-0.1, 0.03, t),
    };
  }

  return { ...held, width: size, tilt: lerp(0.03, -0.1, lift) };
}
