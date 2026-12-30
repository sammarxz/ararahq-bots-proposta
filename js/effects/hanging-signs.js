import { clamp } from '../core/math.js';

/**
 * Placas penduradas: fio, peso e batida.
 *
 * O ponteiro bate nelas, elas batem umas nas outras e o scroll também balança.
 * Aqui só tem física; quem desenha é a cena.
 *
 * Cada placa tem dois ângulos: `swing`, do fio em relação à vertical, e `tilt`,
 * da placa em relação ao fio (ela demora a acompanhar, e por isso inclina).
 */

const GRAVITY = 2600;
const SUBSTEPS = 3;
const MIN_ROPE = 60;

const SPRING = {
  dropped: { stiffness: 150, damping: 9 },
  raised: { stiffness: 60, damping: 14 },
};
const SWING = { damping: 1.25, max: 9 };
const TILT = { stiffness: 95, damping: 5.2, drag: 0.02, max: 1.1 };
const SCROLL = { max: 3000, deadZone: 60, force: 0.0012 };
const HIT = { cooldown: 0.09, maxSpeed: 2600, maxSwing: 4.7, staleAfter: 0.2 };
const BUMP = { impulse: 0.43, tilt: 0.0016, separation: 0.12, maxOverlap: 14 };

/** Guarda os trajetos do ponteiro sobre a área, para bater nas placas depois. */
function trackPointer(canvas, area, onPress) {
  const strokes = [];
  let last = null;

  const locate = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, time: performance.now() };
  };

  area.addEventListener(
    'pointermove',
    (event) => {
      const point = locate(event);
      if (last) {
        const elapsed = Math.max(6, point.time - last.time) / 1000;
        if (elapsed < HIT.staleAfter) {
          strokes.push({
            from: last,
            to: point,
            vx: (point.x - last.x) / elapsed,
            vy: (point.y - last.y) / elapsed,
          });
        }
      }
      last = point;
    },
    { passive: true },
  );

  area.addEventListener('pointerleave', () => {
    last = null;
  });

  area.addEventListener('pointerdown', (event) => {
    last = locate(event);
    onPress(last);
  });

  return { take: () => strokes.splice(0) };
}

/**
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas   referência das coordenadas
 * @param {HTMLElement} options.area           onde o ponteiro é observado
 * @param {number} [options.strength]          força das batidas
 */
export function createHangingSigns({ canvas, area, strength = 1 }) {
  let signs = [];
  let size = { width: 0, height: 0 };
  let anchorY = 0;
  let lastTop = 0;

  const pointer = trackPointer(canvas, area, ({ x, y }) => {
    signs.forEach((sign) => {
      const dx = sign.x - x;
      if (Math.abs(dx) >= size.width * 0.6 || Math.abs(sign.y - y) >= size.height * 0.8) return;
      sign.swingSpeed += Math.sign(dx || 1) * 3.4 * strength;
      sign.tiltSpeed += dx * 0.02 * strength;
      sign.lengthSpeed -= 500 * strength;
    });
  });

  function place(sign) {
    sign.x = sign.anchorX + Math.sin(sign.swing) * sign.length;
    sign.y = anchorY + Math.cos(sign.swing) * sign.length;
  }

  /** Ponto do trajeto dentro da placa, no eixo da própria placa (ou null). */
  function pointInside(sign, x, y) {
    const angle = sign.tilt - sign.swing;
    const dx = x - sign.x;
    const dy = y - sign.y;
    const u = dx * Math.cos(angle) + dy * Math.sin(angle);
    const v = -dx * Math.sin(angle) + dy * Math.cos(angle);
    return Math.abs(u) <= size.width * 0.52 && Math.abs(v) <= size.height * 0.56 ? { u, v } : null;
  }

  function hit(sign, { vx, vy }, { u, v }) {
    const along = clamp(vx * Math.cos(sign.swing) - vy * Math.sin(sign.swing), -HIT.maxSpeed, HIT.maxSpeed);
    const push = clamp((along / Math.max(sign.length, MIN_ROPE)) * 0.55, -HIT.maxSwing, HIT.maxSwing) * strength;
    const isStronger = Math.abs(push) > Math.abs(sign.swingSpeed) || push * sign.swingSpeed < 0;
    if (isStronger) sign.swingSpeed = sign.swingSpeed * 0.2 + push * 0.9;

    sign.tiltSpeed += clamp((u * vy - v * vx) * 0.00014, -6, 6) * strength;
    sign.lengthSpeed += clamp(vy * 0.28, -520, 520) * strength;
    sign.cooldown = HIT.cooldown;
  }

  /** Anda pelo trajeto em passos curtos, para um gesto rápido não atravessar a placa. */
  function applyStroke(stroke) {
    const { from, to } = stroke;
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (size.height * 0.3)));

    signs.forEach((sign) => {
      if (!sign.isHung || sign.cooldown > 0) return;
      for (let i = 1; i <= steps; i += 1) {
        const x = from.x + ((to.x - from.x) * i) / steps;
        const y = from.y + ((to.y - from.y) * i) / steps;
        const point = pointInside(sign, x, y);
        if (point) {
          hit(sign, stroke, point);
          return;
        }
      }
    });
  }

  function integrate(sign, index, dt, scrollSpeed) {
    const target = sign.isHung ? sign.ropeLength : -size.height * 2.4;
    const spring = sign.isHung ? SPRING.dropped : SPRING.raised;
    sign.lengthSpeed += ((target - sign.length) * spring.stiffness - sign.lengthSpeed * spring.damping) * dt;
    sign.length += sign.lengthSpeed * dt;

    const pull = GRAVITY / Math.max(sign.ropeLength, MIN_ROPE);
    const isShaken = sign.isHung && Math.abs(scrollSpeed) > SCROLL.deadZone;
    const shake = isShaken ? (index % 2 ? 1 : -1) * scrollSpeed * SCROLL.force * strength : 0;
    sign.swingSpeed += (-pull * Math.sin(sign.swing) - sign.swingSpeed * SWING.damping + shake) * dt;
    sign.swingSpeed = clamp(sign.swingSpeed, -SWING.max, SWING.max);
    sign.swing += sign.swingSpeed * dt;

    sign.tiltSpeed +=
      (-TILT.stiffness * sign.tilt - TILT.damping * sign.tiltSpeed + sign.swingSpeed * pull * TILT.drag) * dt;
    sign.tilt = clamp(sign.tilt + sign.tiltSpeed * dt, -TILT.max, TILT.max);
    place(sign);
  }

  function collide(a, b) {
    const dx = b.x - a.x;
    const overlapX = size.width * 0.97 - Math.abs(dx);
    const overlapY = size.height * 0.98 - Math.abs(b.y - a.y);
    if (overlapX <= 0 || overlapY <= 0) return;

    const side = Math.sign(dx) || 1;
    const ropeA = Math.max(a.length, MIN_ROPE);
    const ropeB = Math.max(b.length, MIN_ROPE);
    const approach = (a.swingSpeed * a.length * Math.cos(a.swing) - b.swingSpeed * b.length * Math.cos(b.swing)) * side;

    if (approach > 0) {
      const impulse = approach * BUMP.impulse;
      a.swingSpeed -= (side * impulse) / ropeA;
      b.swingSpeed += (side * impulse) / ropeB;
      a.tiltSpeed -= side * approach * BUMP.tilt;
      b.tiltSpeed += side * approach * BUMP.tilt;
    }

    const separation = Math.min(overlapX, overlapY, BUMP.maxOverlap) * BUMP.separation;
    a.swing -= (side * separation) / ropeA;
    b.swing += (side * separation) / ropeB;
  }

  function collideAll(canCollide) {
    signs.forEach((a, i) => {
      signs.slice(i + 1).forEach((b, offset) => {
        if (a.isHung && b.isHung && canCollide(i, i + 1 + offset)) collide(a, b);
      });
    });
  }

  return {
    get signs() {
      return signs;
    },

    /**
     * Define as placas. Remedir a página mantém penduradas as que já estavam.
     * @param {{ width: number, height: number, anchorY: number,
     *           items: { anchorX: number, ropeLength: number }[] }} layout
     */
    setLayout({ width, height, anchorY: top, items }) {
      const previous = signs;
      size = { width, height };
      anchorY = top;
      signs = items.map((item, index) => {
        const isHung = previous[index]?.isHung ?? false;
        const sign = {
          ...item,
          isHung,
          length: isHung ? item.ropeLength : -height * 2,
          lengthSpeed: 0,
          swing: 0,
          swingSpeed: 0,
          tilt: 0,
          tiltSpeed: 0,
          cooldown: 0,
        };
        place(sign);
        return sign;
      });
    },

    /** Pendura ou recolhe uma placa; `kick` é o empurrão de quem acabou de chegar. */
    setHung(index, isHung, kick = 0) {
      const sign = signs[index];
      if (isHung && !sign.isHung && kick) {
        sign.swingSpeed = kick;
        sign.lengthSpeed = 0;
      }
      sign.isHung = isHung;
    },

    /**
     * @param {number} dt
     * @param {number} sectionTop   posição da seção na tela, para o scroll balançar as placas
     * @param {(a: number, b: number) => boolean} [canCollide]
     */
    step(dt, sectionTop, canCollide = () => true) {
      const scrollSpeed = clamp((sectionTop - lastTop) / dt, -SCROLL.max, SCROLL.max);
      lastTop = sectionTop;

      signs.forEach((sign) => {
        sign.cooldown = Math.max(0, sign.cooldown - dt);
        place(sign);
      });
      pointer.take().forEach(applyStroke);

      for (let i = 0; i < SUBSTEPS; i += 1) {
        signs.forEach((sign, index) => integrate(sign, index, dt / SUBSTEPS, scrollSpeed));
        collideAll(canCollide);
      }
    },

    /** Todas paradas no lugar. */
    settle() {
      signs.forEach((sign) => {
        Object.assign(sign, {
          length: sign.ropeLength,
          lengthSpeed: 0,
          swing: 0,
          swingSpeed: 0,
          tilt: 0,
          tiltSpeed: 0,
        });
        place(sign);
      });
    },

    /** Descarta gestos acumulados enquanto a cena estava fora da tela. */
    clearPointer: () => pointer.take(),
  };
}

/** Converte um ponto do eixo da placa (centro em 0, 0) para a tela. */
export function signTransform({ x, y }, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return (u, v) => [x + cos * u - sin * v, y + sin * u + cos * v];
}
