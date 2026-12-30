/**
 * Medidas da tela que as cenas compartilham.
 *
 * Tudo sai do próprio layout (nav, palco e container), para o CSS continuar
 * sendo o único lugar onde esses tamanhos são definidos.
 */

const MOBILE_QUERY = window.matchMedia('(max-width: 800px)');
const MAX_RATIO = 2;

/**
 * @typedef {object} Viewport
 * @property {number} width       largura útil, sem a barra de rolagem
 * @property {number} height      altura do palco das cenas
 * @property {number} container   largura do container
 * @property {number} navHeight
 * @property {number} ratio       densidade de pixels usada nos canvas
 * @property {boolean} isMobile
 */

/** Mantém --vw igual à largura útil da tela (sem a barra de rolagem). */
export function syncViewportWidth(root = document.documentElement) {
  root.style.setProperty('--vw', `${root.clientWidth}px`);
}

/**
 * @param {{ nav: HTMLElement, stage: HTMLElement, container: HTMLElement }} elements
 * @returns {Viewport}
 */
export function readViewport({ nav, stage, container }) {
  return {
    width: document.documentElement.clientWidth,
    height: stage.offsetHeight,
    container: container.offsetWidth,
    navHeight: nav.offsetHeight,
    ratio: Math.min(MAX_RATIO, window.devicePixelRatio || 1),
    isMobile: MOBILE_QUERY.matches,
  };
}
