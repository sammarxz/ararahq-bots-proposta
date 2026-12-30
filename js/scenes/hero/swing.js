import { clamp } from '../../core/math.js';

const STIFFNESS = 34;
const DAMPING = 5.5;
const RESPONSE = 0.0011;
const MAX_ACCELERATION = 8000;
const MAX_ANGLE = 0.4;

/** Balanço da placa no voo: ela atrasa quando o scroll acelera e assenta quando ele para. */
export function createSwing() {
  let angle = 0;
  let speed = 0;
  let lastX = null;
  let lastVelocity = 0;

  return {
    /** Recebe a posição horizontal da pegada e devolve o ângulo extra. */
    step(x, dt) {
      const velocity = lastX === null ? 0 : (x - lastX) / dt;
      const acceleration = clamp((velocity - lastVelocity) / dt, -MAX_ACCELERATION, MAX_ACCELERATION);
      lastX = x;
      lastVelocity = velocity;

      speed += (-STIFFNESS * angle - DAMPING * speed - acceleration * RESPONSE) * dt;
      angle = clamp(angle + speed * dt, -MAX_ANGLE, MAX_ANGLE);
      return angle;
    },
    reset() {
      angle = 0;
      speed = 0;
      lastX = null;
      lastVelocity = 0;
    },
  };
}
