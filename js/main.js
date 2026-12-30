import { qs, qsa, ref, refs } from './core/dom.js';
import { env } from './core/env.js';
import { createPageScroll } from './core/page-scroll.js';
import { createScrollEngine } from './core/scroll-engine.js';
import { readViewport, syncViewportWidth } from './core/viewport.js';
import { initAnchors } from './components/anchors.js';
import { initBookingForm } from './components/booking-form.js';
import { initClosing } from './components/closing.js';
import { initDialog } from './components/dialog.js';
import { initNav } from './components/nav.js';
import { createDotWordmark } from './effects/dot-wordmark.js';
import { createClosingField } from './effects/glyph-field.js';
import { createApprovalScene } from './scenes/approval.js';
import { createCostScene } from './scenes/cost.js';
import { createGuaranteeScene } from './scenes/guarantee.js';
import { createHeroScene } from './scenes/hero/index.js';
import { createTimelineScene } from './scenes/timeline.js';

const SCENES = {
  hero: createHeroScene,
  cost: createCostScene,
  approval: createApprovalScene,
  timeline: createTimelineScene,
  guarantee: createGuaranteeScene,
};

const FONT_TIMEOUT = 2500;

/** As placas são medidas e pintadas com a fonte: espera por ela, mas não para sempre. */
function fontsReady() {
  const fonts = [
    document.fonts.load('800 40px "Barlow Condensed"', 'CONTRATA-SE'),
    document.fonts.load('600 40px Geist'),
  ];
  const timeout = new Promise((resolve) => {
    setTimeout(resolve, FONT_TIMEOUT);
  });
  return Promise.race([Promise.allSettled(fonts), timeout]);
}

const nav = qs('[data-nav]');
const hero = qs('[data-scene="hero"]');
const pageScroll = createPageScroll(env);

const engine = createScrollEngine({
  isStatic: env.isStatic,
  readViewport: () => {
    syncViewportWidth();
    return readViewport({ nav, stage: ref(hero, 'stage'), container: ref(nav, 'container') });
  },
});

function initScenes() {
  qsa('[data-scene]').forEach((root) => {
    const create = SCENES[root.dataset.scene];
    const scene = create?.(root, { ...env, pageScroll });
    if (scene) engine.addScene(scene);
  });
}

function initComponents() {
  initNav({
    nav,
    sections: qsa('section[data-theme], footer[data-theme]'),
    progressBars: refs(document, 'progress'),
    themeColor: qs('meta[name="theme-color"]'),
    engine,
  });
  initAnchors(pageScroll);
  initDialog(qs('[data-dialog]'));
  initBookingForm(qs('[data-booking]'));
}

/** Efeitos que dependem da largura final dos textos. */
function initEffects() {
  initClosing(qs('[data-closing]'), env);
  createClosingField(qs('[data-closing-field]'), env);
  createDotWordmark(qs('[data-wordmark]'), env);
}

syncViewportWidth();
initComponents();

fontsReady().then(() => {
  initScenes();
  // as camadas do hero só ficam fixas depois que as cenas desenharam o primeiro quadro
  engine.onFrame(() => document.documentElement.classList.add('is-running'));
  engine.start();
  initEffects();
});
