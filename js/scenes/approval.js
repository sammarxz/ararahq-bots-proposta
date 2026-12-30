import { fillCircle, fitCanvas } from '../core/canvas.js';
import { ref, token } from '../core/dom.js';
import { easeOutCubic, progressIn } from '../core/math.js';
import { createChat } from '../components/chat.js';
import { createHangingSigns, signTransform } from '../effects/hanging-signs.js';
import { paintListSign } from '../effects/sign-art.js';

const JOBS = [
  ['VENDEDOR', 'ATENDENTE'],
  ['COMPRADOR', 'FINANCEIRO'],
];
const REQUEST_COUNT = JOBS.flat().length;

/** Cada pedido da conversa ocupa um trecho igual do scroll. */
const FIRST_REQUEST = 0.02;
const REQUEST_LENGTH = 0.2;
const FALL = [FIRST_REQUEST + REQUEST_LENGTH * REQUEST_COUNT + 0.015, 0.985];

/** Dentro de um pedido: quando a Arara digita e quando a vaga é riscada. */
const TYPING_ANSWER = [0.5, 0.62];
const TYPING_REQUEST = 0.05;
const STRIKE = [0.66, 0.86];

/** A seção chega já com o primeiro pedido na conversa. */
const ARRIVES_AT = 0.55;
const OPENING = 0.1;
const OUTRO_AT = 0.6;
const POINTER_STRENGTH = 0.4;

/** Em que pedido a conversa está. A posição 1.62 é o segundo pedido, a 62% dele. */
function requestAt(progress) {
  const index = Math.min(REQUEST_COUNT, Math.floor(Math.max(0, progress - FIRST_REQUEST) / REQUEST_LENGTH));
  if (index === REQUEST_COUNT) return { index, amount: 1, position: REQUEST_COUNT };
  const start = FIRST_REQUEST + index * REQUEST_LENGTH;
  const amount = progressIn(progress, start, start + REQUEST_LENGTH);
  return { index, amount, position: index + amount };
}

function isTyping({ index, amount }) {
  if (index === REQUEST_COUNT) return false;
  const isAsking = index > 0 && amount > 0 && amount < TYPING_REQUEST;
  const isAnswering = amount > TYPING_ANSWER[0] && amount < TYPING_ANSWER[1];
  return isAsking || isAnswering;
}

/**
 * 03 · Cada "Pode." resolve um pedido e risca uma vaga da placa. Com as quatro
 * riscadas, o fio solta e a placa cai na frente do texto.
 */
export function createApprovalScene(root, { isStatic }) {
  if (isStatic) return null;

  const canvas = ref(root, 'sign');
  const outro = ref(root, 'outro');
  const chat = createChat(ref(root, 'chat'));
  const hanging = createHangingSigns({ canvas, area: ref(root, 'stage'), strength: POINTER_STRENGTH });
  const ink = token('--color-ink');
  const gold = token('--color-gold');
  let ctx = null;
  let art = null;
  let lastPosition = null;

  function measure(viewport) {
    const { width, height, container, navHeight, ratio, isMobile } = viewport;
    const free = height - navHeight;
    const signWidth = isMobile ? Math.min(container * 0.8, free * 0.42) : Math.min(container * 0.385, free * 0.62);
    const rope = height * (isMobile ? 0.045 : 0.12);

    ctx = fitCanvas(canvas, width, height, ratio);
    art = paintListSign(JOBS, signWidth, ratio);
    hanging.setLayout({
      width: signWidth,
      height: art.height,
      anchorY: navHeight,
      items: [
        {
          anchorX: isMobile ? width / 2 : (width - container) / 2 + signWidth / 2 + container * 0.03,
          ropeLength: rope + art.height / 2,
        },
      ],
    });

    // no celular o texto começa embaixo da placa
    const signSpace = navHeight + rope + art.height + Math.min(44, height * 0.045);
    root.style.setProperty('--sign-space', `${signSpace}px`);
  }

  function playChat(request, hasArrived) {
    const position = hasArrived ? Math.max(OPENING, request.position) : -1;
    if (position === lastPosition) return;
    lastPosition = position;
    chat.seek(position);
    chat.setTyping(hasArrived && isTyping(request));
  }

  /** O fio inteiro ou, depois de solto, as duas pontas que recolhem e somem. */
  function drawRope(sign, toCanvas, fall, navHeight) {
    const { width, height } = art;
    const recoil = progressIn(fall, 0, 0.3);
    ctx.globalAlpha = 0.42 * (1 - recoil);
    ctx.beginPath();

    if (fall <= 0) {
      ctx.moveTo(...toCanvas(-width * 0.451, -height / 2 + width * 0.049));
      ctx.lineTo(sign.anchorX, navHeight);
      ctx.lineTo(...toCanvas(width * 0.451, -height / 2 + width * 0.049));
    } else {
      const slack = 1 - easeOutCubic(recoil);
      [-1, 1].forEach((side) => {
        ctx.moveTo(sign.anchorX, navHeight);
        ctx.quadraticCurveTo(
          sign.anchorX + side * width * 0.2 * slack,
          navHeight + sign.ropeLength * 0.3 * slack,
          sign.anchorX + side * width * (0.42 * slack + 0.05),
          navHeight + sign.ropeLength * 0.42 * slack,
        );
      });
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Apaga um pouco a palavra e passa o risco por cima. */
  function drawStrike(word, amount) {
    const { width } = art;
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = gold;
    ctx.fillRect(word.x - 2, word.y - width * 0.062, (word.width + 4) * amount, width * 0.066);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.fillStyle = ink;
    ctx.translate(word.x - width * 0.008, word.y - width * 0.029);
    ctx.rotate(-0.012);
    ctx.fillRect(0, -width * 0.0055, (word.width + width * 0.016) * amount, width * 0.011);
    ctx.restore();
  }

  function strikeAmount(wordIndex, { index, amount }) {
    if (wordIndex < index) return 1;
    return wordIndex === index ? progressIn(amount, ...STRIKE) : 0;
  }

  function draw(progress, request, viewport) {
    const { width, height, navHeight } = viewport;
    const [sign] = hanging.signs;
    const fall = progressIn(progress, ...FALL);
    const dropped = fall * fall;
    const angle = sign.tilt - sign.swing + dropped * 0.55;
    const center = {
      x: sign.x + dropped * art.width * 0.12,
      y: sign.y + dropped * height * 1.05,
    };

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, navHeight, width, height);
    ctx.clip();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    drawRope(sign, signTransform(center, angle), fall, navHeight);

    if (dropped < 1) {
      ctx.translate(center.x, center.y);
      ctx.rotate(angle);
      ctx.translate(-art.width / 2, -art.height / 2);
      ctx.drawImage(art.canvas, 0, 0, art.width, art.fullHeight);
      art.words.forEach((word, index) => {
        const amount = strikeAmount(index, request);
        if (amount) drawStrike(word, amount);
      });
    }
    ctx.restore();

    ctx.globalAlpha = 0.6 * (1 - progressIn(fall, 0.1, 0.4));
    ctx.fillStyle = ink;
    fillCircle(ctx, sign.anchorX, navHeight, 3);
    ctx.globalAlpha = 1;

    outro.classList.toggle('is-visible', fall > OUTRO_AT);
  }

  function update({ progress, dt, rect, viewport }) {
    const hasArrived = rect.top < viewport.height * ARRIVES_AT;
    const request = requestAt(progress);

    playChat(request, hasArrived);
    hanging.setHung(0, hasArrived);
    hanging.step(dt, rect.top);
    draw(progress, request, viewport);
  }

  return { el: root, measure, update, leave: hanging.clearPointer };
}
