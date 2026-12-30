import { ref, refs, setText } from '../core/dom.js';
import { clamp, progressIn, smoothstep } from '../core/math.js';

const DAMPING = 9;
const DAY_COUNT = 14;

/** Último dia de cada fase, na ordem em que elas aparecem na página. */
const PHASE_ENDS = [5, 12, 14];

/**
 * 04 · Os 14 dias: as colunas sobem com o scroll e a fase troca junto.
 */
export function createTimelineScene(root, { isStatic }) {
  if (isStatic) return null;

  const day = ref(root, 'day');
  const columns = refs(root, 'column');
  const phases = refs(root, 'phase');
  let currentDay = 0;

  /** A cena acaba quando a seção seguinte, que passa por cima desta, começa a cobrir. */
  function distance(rect, viewport) {
    const nextTop = root.nextElementSibling.getBoundingClientRect().top - rect.top;
    const isCovered = nextTop < rect.height - 1;
    return isCovered ? nextTop : rect.height - viewport.height;
  }

  function renderDay(today) {
    if (today === currentDay) return;
    currentDay = today;
    setText(day, String(today));
    const phase = PHASE_ENDS.findIndex((end) => today <= end);
    phases.forEach((el, index) => el.classList.toggle('is-current', index === phase));
  }

  function update({ progress }) {
    // começa com a primeira coluna já aparecendo e termina com a última cheia
    const elapsed = 0.45 + progressIn(progress, 0, 0.96) * 14.2;

    columns.forEach((column, index) => {
      column.style.setProperty('--fill', smoothstep(progressIn(elapsed, index + 0.4, index + 1.05)));
      column.classList.toggle('is-done', elapsed > index + 0.62);
    });
    renderDay(clamp(Math.floor(elapsed), 1, DAY_COUNT));
  }

  return { el: root, damping: DAMPING, distance, update };
}
