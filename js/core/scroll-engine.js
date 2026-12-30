import { clamp, follow } from './math.js';

/**
 * @typedef {object} Frame
 * @property {number} progress                          de 0 a 1 dentro da seção
 * @property {number} dt                                segundos desde o último quadro
 * @property {DOMRect} rect                             posição da seção na tela
 * @property {import('./viewport.js').Viewport} viewport
 */

/**
 * @typedef {object} Scene
 * @property {HTMLElement} el                           seção que controla a cena
 * @property {(frame: Frame) => void} update            chamada enquanto a seção está na tela
 * @property {(viewport: object) => void} [measure]     recalcula tamanhos
 * @property {() => void} [leave]                       a seção saiu da tela
 * @property {(rect: DOMRect, viewport: object) => number} [distance]
 *           quanto de scroll leva a cena de 0 a 1 (padrão: o trecho em que o palco fica preso)
 * @property {number} [damping]                         suaviza o progresso; sem isso ele é imediato
 */

const MIN_DT = 0.001;
const MAX_DT = 0.034;
const SNAP = 0.0003;

/** Variação de altura ignorada: a barra de endereço do celular aparecendo e sumindo. */
const HEIGHT_TOLERANCE = 90;

/** Janela minimizada ou aba ainda sem tamanho: não há o que medir. */
const isEmpty = ({ container, height }) => container <= 0 || height <= 0;

const pinnedDistance = (rect, viewport) => rect.height - viewport.height;

/**
 * Loop único de animação ligado ao scroll. Ele mede, calcula o progresso de cada
 * seção e avisa as cenas; o que cada cena faz com isso é problema dela.
 *
 * @param {{ readViewport: () => object, isStatic: boolean }} options
 */
export function createScrollEngine({ readViewport, isStatic }) {
  const scenes = [];
  const frameHooks = [];
  let viewport = null;
  let lastTime = 0;

  function addScene(scene) {
    scenes.push({ distance: pinnedDistance, ...scene, current: null, isVisible: true });
  }

  /** Função chamada a cada quadro, depois das cenas, com o viewport atual. */
  function onFrame(fn) {
    frameHooks.push(fn);
  }

  function measure(next) {
    viewport = next;
    scenes.forEach((scene) => scene.measure?.(viewport));
  }

  function progressOf(scene, rect, dt) {
    if (isStatic) return 1;
    const target = clamp(-rect.top / Math.max(1, scene.distance(rect, viewport)));
    if (!scene.damping || scene.current === null) return target;

    const next = scene.current + (target - scene.current) * follow(scene.damping, dt);
    return Math.abs(target - next) < SNAP ? target : next;
  }

  function updateScene(scene, dt) {
    const rect = scene.el.getBoundingClientRect();
    const wasVisible = scene.isVisible;
    scene.isVisible = rect.top <= viewport.height && rect.bottom > 0;

    if (!scene.isVisible) {
      if (wasVisible) scene.leave?.();
      return;
    }
    scene.current = progressOf(scene, rect, dt);
    scene.update({ progress: scene.current, dt, rect, viewport });
  }

  function frame(now) {
    const dt = clamp((now - lastTime) / 1000, MIN_DT, MAX_DT);
    lastTime = now;
    scenes.forEach((scene) => updateScene(scene, dt));
    frameHooks.forEach((fn) => fn(viewport));
    requestAnimationFrame(frame);
  }

  function handleResize() {
    const next = readViewport();
    if (isEmpty(next)) return;
    const isSameWidth = next.width === viewport.width;
    if (isSameWidth && Math.abs(next.height - viewport.height) < HEIGHT_TOLERANCE) return;
    measure(next);
  }

  /** Espera a página ter tamanho para começar. */
  function start() {
    const initial = readViewport();
    if (isEmpty(initial)) {
      requestAnimationFrame(start);
      return;
    }
    measure(initial);
    window.addEventListener('resize', handleResize);
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  return { addScene, onFrame, start };
}
