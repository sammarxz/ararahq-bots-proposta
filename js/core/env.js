/**
 * Preferências do ambiente, lidas uma vez na carga da página.
 *
 * Com "reduzir movimento" ligado as cenas não ficam presas ao scroll: cada
 * seção mostra o estado final e a página rola normalmente.
 */

const isStatic = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const env = Object.freeze({ isStatic });

export function applyEnvClasses(root = document.documentElement) {
  root.classList.toggle('is-static', env.isStatic);
  root.classList.toggle('is-animated', !env.isStatic);
}
