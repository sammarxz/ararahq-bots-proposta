import { ref, refs } from '../../core/dom.js';
import { clamp, lerp, progressIn } from '../../core/math.js';

/**
 * A placa do hero: mede as letras e faz a passagem da tela cheia para o tamanho
 * pendurado. Junto com ela, recorta a cópia do nav que fica por cima.
 */

/** Medidas que mudam entre computador e celular. */
const LAYOUT = {
  desktop: {
    gap: 0.038,
    maxGap: 0.058,
    fill: 0.9,
    text: 0.85,
    pad: 0.156,
    bottom: 110,
    width: 0.72,
    height: 0.62,
    top: 0.62,
    grip: 0.71,
    lift: -12,
  },
  mobile: {
    gap: 0.043,
    maxGap: 0.1,
    fill: 0.8,
    text: 0.8,
    pad: 0.24,
    bottom: 150,
    width: 0.8,
    height: 0.6,
    top: 0.45,
    grip: 0.68,
    lift: 0,
  },
};

const FULL_SCREEN = {
  desktop: { inset: 7, stroke: 3, hole: 25, holeSize: 13 },
  mobile: { inset: 5, stroke: 2, hole: 18, holeSize: 8 },
};

/** Altura das maiúsculas em relação ao corpo da fonte, igual ao line-height da placa. */
const LINE_HEIGHT = 0.74;
const BASE_FONT = 100;

const isShown = (el) => getComputedStyle(el).display !== 'none';

export function createSign(root) {
  const el = ref(root, 'sign');
  const lettering = ref(root, 'lettering');
  const overlay = ref(root, 'overlay');
  let viewport = null;
  let mode = 'desktop';
  let hung = null;
  let gaps = null;
  let lastAmount = null;

  /** Ajusta cada linha para a mesma largura e devolve a altura do bloco de texto. */
  function fitLettering() {
    const { container, height, navHeight } = viewport;
    const { gap, maxGap, fill, bottom } = LAYOUT[mode];
    const lines = refs(lettering, 'line').filter(isShown);
    lines.forEach((line) => {
      line.style.fontSize = `${BASE_FONT}px`;
    });

    const widths = lines.map((line) => line.offsetWidth);
    const stacked = widths.reduce((total, width) => total + (BASE_FONT * LINE_HEIGHT) / width, 0);
    const gapCount = lines.length - 1;
    const available = height - navHeight - bottom;
    const width = Math.min(container, available / (stacked + gap * gapCount));

    lines.forEach((line, index) => {
      line.style.fontSize = `${(width / widths[index]) * BASE_FONT}px`;
    });

    // na tela cheia as linhas podem respirar mais, se sobrar altura
    const looseGap = clamp(((available * fill) / width - stacked) / gapCount, gap, maxGap);
    gaps = { full: looseGap * width, hung: gap * width };
    return { width, ratio: stacked + gap * gapCount };
  }

  function measure(nextViewport) {
    viewport = nextViewport;
    mode = viewport.isMobile ? 'mobile' : 'desktop';
    lastAmount = null;

    const layout = LAYOUT[mode];
    const text = fitLettering();
    const free = viewport.height - viewport.navHeight;
    const ratio = text.ratio * layout.text + layout.pad;
    const width = Math.min(viewport.container * layout.width, (free * layout.height) / ratio);
    const height = width * ratio;
    const hole = width * 0.04475;

    hung = {
      width,
      height,
      x: (viewport.width - width) / 2,
      y: viewport.navHeight + (free - height) * layout.top,
      hole,
      holes: { left: { x: hole, y: hole }, right: { x: width - hole, y: hole } },
      grip: { x: width * layout.grip, y: width * 0.004 },
      textScale: (width * layout.text) / text.width,
    };
    el.classList.add('is-ready');
    return hung;
  }

  function applyBox(box, amount) {
    const full = FULL_SCREEN[mode];
    const { width } = hung;
    const between = (from, to) => `${lerp(from, to, amount)}px`;

    el.style.width = `${box.width}px`;
    el.style.height = `${box.height}px`;
    el.style.setProperty('--sign-radius', between(0, width * 0.0205));
    el.style.setProperty('--sign-depth', between(0, width * 0.0135));
    el.style.setProperty('--sign-inset', between(full.inset, width * 0.0175));
    el.style.setProperty('--sign-stroke', between(full.stroke, width * 0.0056));
    el.style.setProperty('--sign-hole', `${box.hole}px`);
    el.style.setProperty('--sign-hole-size', between(full.holeSize, width * 0.0175));
    el.style.setProperty('--sign-hole-opacity', viewport.isMobile ? progressIn(amount, 0.5, 0.9) : 1);
    el.style.setProperty('--sign-gap', between(gaps.full, gaps.hung));

    const lift = lerp(LAYOUT[mode].lift, 0, amount);
    const scale = lerp(1, hung.textScale, amount);
    lettering.style.transform = `translate(-50%, -50%) translateY(${lift}px) scale(${scale})`;
  }

  /** O nav em tinta só aparece onde a placa cobre a tela. */
  function clipOverlay({ x, y, width, height }) {
    const right = viewport.width - x - width;
    const bottom = Math.max(0, viewport.height - y - height);
    overlay.style.clipPath = `inset(${y}px ${right}px ${bottom}px ${x}px)`;
    overlay.style.visibility = y > viewport.navHeight ? 'hidden' : 'visible';
  }

  return {
    el,
    measure,

    /** @param {number} amount  0 na tela cheia, 1 pendurada */
    shrink(amount) {
      const box = {
        x: lerp(0, hung.x, amount),
        y: lerp(0, hung.y, amount),
        width: lerp(viewport.width, hung.width, amount),
        height: lerp(viewport.height, hung.height, amount),
        hole: lerp(FULL_SCREEN[mode].hole, hung.hole, amount),
      };
      if (amount !== lastAmount) {
        lastAmount = amount;
        applyBox(box, amount);
        clipOverlay(box);
      }
      return box;
    },

    placeAt({ x, y }) {
      el.style.transform = `translate(${x}px, ${y}px)`;
    },

    /** Posiciona pela pegada: o ponto da borda que a arara segura. */
    carryAt({ x, y, angle, scale }) {
      const { grip } = hung;
      el.style.transform = `translate(${x}px, ${y}px) rotate(${angle}rad) scale(${scale}) translate(${-grip.x}px, ${-grip.y}px)`;
    },

    setVisible(isVisible) {
      el.style.visibility = isVisible ? 'inherit' : 'hidden';
    },

    hideOverlay() {
      overlay.style.visibility = 'hidden';
      lastAmount = null;
    },
  };
}
