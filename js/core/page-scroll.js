import { clamp, easeInOutCubic } from './math.js';

const INTERRUPTIONS = ['wheel', 'touchstart', 'keydown'];

/**
 * Rolagem animada da página. Qualquer gesto da pessoa interrompe.
 * @returns {{ scrollTo: (top: number, duration: number) => void }}
 */
export function createPageScroll({ isStatic }) {
  let run = 0;

  const jump = (top) => window.scrollTo({ top, behavior: 'instant' });

  function scrollTo(top, duration) {
    run += 1;
    if (isStatic) {
      jump(top);
      return;
    }

    const id = run;
    const from = window.scrollY;
    const startedAt = performance.now();

    const step = (now) => {
      if (id !== run) return;
      const t = clamp((now - startedAt) / duration);
      jump(from + (top - from) * easeInOutCubic(t));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  INTERRUPTIONS.forEach((type) => {
    window.addEventListener(
      type,
      () => {
        run += 1;
      },
      { passive: true },
    );
  });

  return { scrollTo };
}
