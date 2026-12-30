import { token } from '../core/dom.js';
import { clamp } from '../core/math.js';

const DEFAULT_THEME = 'dark';

/** Cor da barra do navegador em cada tema; os que faltam usam o fundo da página. */
const BAR_COLORS = {
  gold: '--color-gold',
  paper: '--color-paper',
  deep: '--color-deep',
  teal: '--color-teal-strong',
};

/** Tema da seção que está atrás do meio do nav. */
function themeBehind(sections, line, viewport) {
  let theme = DEFAULT_THEME;

  sections.forEach((section) => {
    if (section.hasAttribute('data-nav-skip')) return;
    const { top, bottom } = section.getBoundingClientRect();
    if (top > line || bottom <= line) return;

    // enquanto a seção está presa, ela pode pedir outro tema para o nav
    const isPinned = bottom >= viewport.height - 1;
    theme = (isPinned && section.dataset.navTheme) || section.dataset.theme;
  });

  return theme;
}

/**
 * O nav veste o tema da seção que está atrás dele e mostra, na base, quanto da
 * página já foi lido.
 *
 * @param {object} options
 * @param {HTMLElement} options.nav
 * @param {HTMLElement[]} options.sections       seções com data-theme
 * @param {HTMLElement[]} options.progressBars   barra do nav e a da cópia sobre a placa
 * @param {HTMLMetaElement} options.themeColor   acompanha a seção na barra do navegador
 */
export function initNav({ nav, sections, progressBars, themeColor, engine }) {
  let lastTheme = '';
  let lastBar = '';

  engine.onFrame((viewport) => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const amount = clamp(window.scrollY / Math.max(1, scrollable));
    progressBars.forEach((bar) => {
      bar.style.transform = `scaleX(${amount})`;
    });

    const theme = themeBehind(sections, viewport.navHeight / 2, viewport);
    const isCovered = sections.some((section) => section.hasAttribute('data-nav-covered'));
    const bar = BAR_COLORS[isCovered ? 'gold' : theme] ?? '--color-bg';
    if (bar !== lastBar) {
      lastBar = bar;
      themeColor.content = token(bar);
    }

    if (theme === lastTheme) return;
    lastTheme = theme;
    nav.dataset.theme = theme;
  });
}
