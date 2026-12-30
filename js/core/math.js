/**
 * Funções numéricas usadas pelas cenas.
 */

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const lerp = (from, to, t) => from + (to - from) * t;

/** Progresso de `value` dentro do intervalo [start, end], de 0 a 1. */
export const progressIn = (value, start, end) => clamp((value - start) / (end - start));

export const smoothstep = (t) => t * t * (3 - 2 * t);

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - 4 * Math.pow(1 - t, 3));

/** Quanto andar até o alvo neste quadro, igual em telas de 60 Hz e de 120 Hz. */
export const follow = (rate, dt) => 1 - Math.exp(-dt * rate);
