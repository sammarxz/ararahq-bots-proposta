import { qs, ref, refs, setText } from '../core/dom.js';
import { lerp, progressIn, smoothstep } from '../core/math.js';

const DAY_COUNT = 14;
const GUARANTEE_DAYS = 90;

/** A cena usa só o começo da seção; o resto é tempo de leitura. */
const ACTIVE = 0.66;
const GROW = [0, 0.74];
const CONTENT = [0.64, 0.84];
const COUNT = [0.66, 1];
const COVERED = 0.97;

/** Do menta da última coluna ao teal da seção. */
const FROM_COLOR = [155, 232, 234];
const TO_COLOR = [19, 111, 122];

const mixColors = (from, to, t) => `rgb(${from.map((channel, i) => Math.round(lerp(channel, to[i], t))).join(', ')})`;

/**
 * 05 · A última coluna do calendário cresce até cobrir a tela, e o 14 vira 90.
 * No celular a seção só vem depois da outra, sem cobrir nada.
 */
export function createGuaranteeScene(root, { isStatic }) {
  if (isStatic) return null;

  const stage = ref(root, 'stage');
  const number = ref(root, 'number');
  const content = refs(root, 'content');
  const calendar = qs('[data-calendar]');
  let isOverlay = false;

  function measure({ isMobile }) {
    isOverlay = !isMobile;
    if (isOverlay) return;
    stage.removeAttribute('style');
    content.forEach((el) => el.removeAttribute('style'));
    root.removeAttribute('data-nav-skip');
    setText(number, String(GUARANTEE_DAYS));
  }

  /** Recorte que sai da última coluna e chega à tela inteira. */
  function growFromLastDay(amount, { width }) {
    if (amount >= 1) return 'none';
    const { top, right, width: calendarWidth } = calendar.getBoundingClientRect();
    const left = right - calendarWidth / DAY_COUNT;
    return `inset(${lerp(top, 0, amount)}px ${lerp(width - right, 0, amount)}px 0 ${lerp(left, 0, amount)}px)`;
  }

  function update({ rect, viewport }) {
    if (!isOverlay) return;

    const progress = progressIn(-rect.top, 0, (rect.height - viewport.height) * ACTIVE);
    const grown = smoothstep(progressIn(progress, ...GROW));
    const opacity = progressIn(progress, ...CONTENT);
    const days = lerp(DAY_COUNT, GUARANTEE_DAYS, smoothstep(progressIn(progress, ...COUNT)));

    stage.style.visibility = rect.top <= 0 ? 'visible' : 'hidden';
    stage.style.clipPath = growFromLastDay(grown, viewport);
    stage.style.backgroundColor = mixColors(FROM_COLOR, TO_COLOR, progressIn(grown, 0.25, 0.95));
    content.forEach((el) => {
      el.style.opacity = opacity;
    });
    setText(number, String(Math.round(days)));

    // o nav só troca de tema quando a seção cobriu a tela
    root.toggleAttribute('data-nav-skip', grown <= COVERED);
  }

  return { el: root, measure, update };
}
