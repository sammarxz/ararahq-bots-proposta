import { fillCircle, fitCanvas } from '../core/canvas.js';
import { ref, setText, token } from '../core/dom.js';
import { follow, progressIn } from '../core/math.js';
import { createLogRange } from '../components/log-range.js';
import { createHangingSigns, signTransform } from '../effects/hanging-signs.js';
import { paintJobSign } from '../effects/sign-art.js';

const JOBS = ['VENDEDOR', 'ATENDENTE', 'COMPRADOR', 'FINANCEIRO', 'LOGÍSTICA'];

/** Salário médio com 75% de encargos. */
const COST_PER_JOB = 3500 * 1.75;
const MAX_JOBS = 500;
const COUNT_SPEED = 7;

/** Onde cada placa fica: `x` em frações do container, `rope` em frações da tela. */
const HANG = {
  desktop: { rope: [0.13, 0.215, 0.15, 0.235, 0.17] },
  mobile: { x: [0.22, 0.78, 0.5, 0.2, 0.8], rope: [0.045, 0.055, 0.14, 0.225, 0.232] },
  short: { x: [0.22, 0.78, 0.5, 0.2, 0.8], rope: [0.03, 0.036, 0.11, 0.185, 0.19] },
};
const SHORT_SCREEN = 740;

function signLayout({ width, height, container, isMobile }) {
  const isShort = isMobile && height < SHORT_SCREEN;
  const signWidth = isMobile
    ? Math.min(container * 0.4, height * (isShort ? 0.155 : 0.19))
    : Math.min(container * 0.172, height * 0.27);

  const left = (width - container) / 2;
  const hang = HANG[isShort ? 'short' : isMobile ? 'mobile' : 'desktop'];
  const spread = (index) => signWidth / 2 + (index * (container - signWidth)) / (JOBS.length - 1);
  const anchorX = (index) => left + (hang.x ? hang.x[index] * container : spread(index));

  return { signWidth, items: hang.rope.map((rope, index) => ({ anchorX: anchorX(index), rope: rope * height })) };
}

function formatCost(value) {
  const isMillions = value >= 999500;
  const isHundreds = !isMillions && value >= 99500;
  return {
    isMillions,
    isHundreds,
    number: isMillions ? (value / 1e6).toFixed(1).replace('.', ',') : String(Math.round(value / 1000)),
    unit: isMillions ? 'milhões' : 'mil',
  };
}

/** No celular as placas ficam em fileiras: só batem as que dividem a mesma. */
const sharesRow = (a, b) => b - a === 1 && a % 3 === 0;

/**
 * 02 · Cada placa pendurada soma uma vaga ao valor. O scroll pendura as cinco;
 * depois disso o controle vai até 500.
 */
export function createCostScene(root, { isStatic }) {
  const canvas = ref(root, 'signs');
  const value = ref(root, 'value');
  const number = ref(root, 'number');
  const unit = ref(root, 'unit');
  const phrase = ref(root, 'phrase');
  const count = ref(root, 'count');
  const range = createLogRange(ref(root, 'range'), {
    max: MAX_JOBS,
    onInput: (jobs) => {
      chosenJobs = jobs;
    },
  });
  const hanging = createHangingSigns({ canvas, area: ref(root, 'stage') });
  const lineColor = token('--color-text');

  let ctx = null;
  let art = [];
  let chosenJobs = null;
  let shownJobs = null;
  let shownCost = 0;

  function measure(viewport) {
    const { signWidth, items } = signLayout(viewport);
    ctx = fitCanvas(canvas, viewport.width, viewport.height, viewport.ratio);
    art = JOBS.map((job) => paintJobSign(job, signWidth, viewport.ratio));
    const { height } = art[0];
    hanging.setLayout({
      width: signWidth,
      height,
      anchorY: viewport.navHeight,
      items: items.map(({ anchorX, rope }) => ({ anchorX, ropeLength: rope + height / 2 })),
    });
  }

  /** Quantas placas o scroll já pendurou. */
  function jobsFromScroll(rect, { height }) {
    if (isStatic) return JOBS.length;
    const amount = progressIn(-rect.top, -height * 0.45, rect.height - height * 1.5);
    return amount <= 0 ? 0 : Math.min(JOBS.length, 1 + Math.floor(amount * 5.4));
  }

  function renderJobs(jobs) {
    if (jobs === shownJobs) return;
    shownJobs = jobs;
    const isSingle = jobs <= 1;
    const label = isSingle ? '1 vaga' : `${jobs} vagas`;
    setText(phrase, isSingle ? 'essa vaga custaria' : 'essas vagas custariam');
    setText(count, label);
    range.setLabel(label);
    if (chosenJobs === null) range.setValue(Math.max(1, jobs));
  }

  function renderCost(jobs, dt) {
    shownCost += (jobs * COST_PER_JOB - shownCost) * follow(COUNT_SPEED, dt);
    const cost = formatCost(shownCost);
    setText(number, cost.number);
    setText(unit, cost.unit);
    value.classList.toggle('is-millions', cost.isMillions);
    value.classList.toggle('is-hundreds', cost.isHundreds);
  }

  /** No computador os fios formam um triângulo; no celular, um Y, para não cruzarem. */
  function drawRopes(sign, toCanvas, { width, height }, { navHeight, isMobile }) {
    const left = toCanvas(-width * 0.43, -height * 0.36);
    const right = toCanvas(width * 0.43, -height * 0.36);

    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    if (isMobile) {
      const knot = toCanvas(0, -height * 0.95);
      ctx.moveTo(sign.anchorX, navHeight);
      ctx.lineTo(...knot);
      ctx.moveTo(...left);
      ctx.lineTo(...knot);
      ctx.lineTo(...right);
    } else {
      ctx.moveTo(...left);
      ctx.lineTo(sign.anchorX, navHeight);
      ctx.lineTo(...right);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawSign(sign, index, viewport) {
    const { canvas: image, width, height, fullHeight } = art[index];
    if (!sign.isHung && sign.length < -height * 1.6) return;

    const angle = sign.tilt - sign.swing;
    drawRopes(sign, signTransform(sign, angle), { width, height }, viewport);
    ctx.save();
    ctx.translate(sign.x, sign.y);
    ctx.rotate(angle);
    ctx.drawImage(image, -width / 2, -height / 2, width, fullHeight);
    ctx.restore();
  }

  function draw(viewport) {
    const { width, height, navHeight } = viewport;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, navHeight, width, height);
    ctx.clip();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    // de trás para a frente
    for (let i = hanging.signs.length - 1; i >= 0; i -= 1) drawSign(hanging.signs[i], i, viewport);
    ctx.restore();

    ctx.globalAlpha = 0.45;
    ctx.fillStyle = lineColor;
    hanging.signs
      .filter((sign) => sign.isHung || sign.length > -art[0].height)
      .forEach((sign) => fillCircle(ctx, sign.anchorX, navHeight, 3));
    ctx.globalAlpha = 1;
  }

  function update({ dt, rect, viewport }) {
    const scrolledJobs = jobsFromScroll(rect, viewport);
    // enquanto o scroll ainda pendura placas, é ele quem manda
    if (scrolledJobs < JOBS.length) chosenJobs = null;
    const jobs = chosenJobs ?? scrolledJobs;

    renderJobs(jobs);
    renderCost(jobs, dt);
    hanging.signs.forEach((_, index) => hanging.setHung(index, index < jobs, (index % 2 ? -1 : 1) * 1.6));

    if (isStatic) hanging.settle();
    else hanging.step(dt, rect.top, viewport.isMobile ? sharesRow : undefined);
    draw(viewport);
  }

  return { el: root, measure, update, leave: hanging.clearPointer };
}
