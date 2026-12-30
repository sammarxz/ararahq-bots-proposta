import { qsa, ref, refs } from '../core/dom.js';
import { createTypewriter } from './typewriter.js';

const START_DELAY = 380;
const TITLE_VISIBLE = 0.6;

/**
 * Chamada final: o título é digitado quando a seção chega e o resto aparece em
 * sequência (data-reveal-at diz em que ponto da digitação). Volta ao começo se
 * a pessoa sobe a página.
 */
export function initClosing(root, { isStatic }) {
  if (!root) return;

  const title = ref(root, 'title');
  const details = qsa('[data-reveal-at]', root).map((el) => ({ el, at: Number(el.dataset.revealAt) }));

  const typewriter = createTypewriter({
    lines: refs(title, 'line'),
    cursor: ref(title, 'cursor'),
    letterClass: 'closing__letter',
    onProgress: (amount) => {
      details.forEach(({ el, at }) => el.classList.toggle('is-visible', amount >= at));
    },
  });

  if (isStatic) {
    typewriter.complete();
    return;
  }

  typewriter.reset();
  // quem chega pelo teclado não espera a animação para ver onde está o foco
  root.addEventListener('focusin', () => typewriter.complete());

  new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) typewriter.start(START_DELAY);
    },
    { threshold: TITLE_VISIBLE },
  ).observe(title);

  new IntersectionObserver(([entry]) => {
    const isBelow = !entry.isIntersecting && entry.boundingClientRect.top > 0;
    if (isBelow) typewriter.reset();
  }).observe(root);
}
