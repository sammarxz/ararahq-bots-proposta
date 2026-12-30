import { fitCanvas } from '../../core/canvas.js';
import { ref, refs, token } from '../../core/dom.js';
import { easeOutCubic, lerp, progressIn, smoothstep } from '../../core/math.js';
import { createMacaw } from '../../effects/macaw.js';
import { macawPose, signPose } from './flight-path.js';
import { drawRope } from './rope.js';
import { createSign } from './sign.js';
import { createSwing } from './swing.js';
import { TIMING, WINGBEATS } from './timing.js';

const DAMPING = 8;
const SKIP_DURATION = 7200;
const HINT_GONE = 0.04;
const SNAP_LENGTH = 0.17;
const RIGHT_ROPE_SNAPS = TIMING.grab + 0.004;

/** Ordem em que a oferta ocupa o espaço que a placa deixa. */
const OFFER_REVEAL = [
  [0.53, 0.63],
  [0.57, 0.68],
  [0.66, 0.77],
];
const OFFER_RISE = 60;
const OFFER_CLICKABLE = 0.7;

/** Leva um ponto da placa para a tela, já com a rotação e a escala do voo. */
function toScreen(point, pose, grip) {
  const dx = point.x - grip.x;
  const dy = point.y - grip.y;
  const cos = Math.cos(pose.angle);
  const sin = Math.sin(pose.angle);
  return {
    x: pose.x + (cos * dx - sin * dy) * pose.scale,
    y: pose.y + (sin * dx + cos * dy) * pose.scale,
  };
}

/**
 * 01 · A placa ocupa a tela, encolhe com o scroll e a arara a leva embora.
 */
export function createHeroScene(root, { isStatic, pageScroll }) {
  if (isStatic) return null;

  const flight = ref(root, 'flight');
  const backCanvas = ref(root, 'back');
  const frontCanvas = ref(root, 'front');
  const plumage = ref(root, 'plumage');
  const hint = ref(root, 'hint');
  const offerDetails = ref(root, 'offerDetails');
  const offer = [...refs(root, 'offerLine'), offerDetails];

  const sign = createSign(root);
  const swing = createSwing();
  const macaw = createMacaw();
  const ropeColor = token('--color-text');
  let layout = null;
  let back = null;
  let front = null;

  sign.el.addEventListener('click', () => {
    pageScroll.scrollTo(root.offsetHeight - window.innerHeight, SKIP_DURATION);
  });

  function measure(viewport) {
    layout = sign.measure(viewport);
    back = fitCanvas(backCanvas, viewport.width, viewport.height, viewport.ratio);
    front = fitCanvas(frontCanvas, viewport.width, viewport.height, viewport.ratio);
    swing.reset();
  }

  const ropeLength = (viewport) => Math.max(40, layout.y + layout.hole - viewport.navHeight);

  /** Enquanto encolhe: os fios surgem retos, dos pregos até os furos. */
  function drawShrinking(amount, box, viewport) {
    sign.placeAt(box);
    const y = box.y + box.hole;
    if (y <= viewport.navHeight) return;

    [box.x + box.hole, box.x + box.width - box.hole].forEach((x) => {
      drawRope(front, {
        nail: { x, y: viewport.navHeight },
        end: { x, y },
        length: ropeLength(viewport),
        color: ropeColor,
        opacity: progressIn(amount, 0.55, 1),
      });
    });
  }

  function drawHanging(progress, pose, viewport) {
    sign.carryAt(pose);
    const ropes = [
      { hole: layout.holes.left, snapsAt: TIMING.lift },
      { hole: layout.holes.right, snapsAt: RIGHT_ROPE_SNAPS },
    ];
    ropes.forEach(({ hole, snapsAt }) => {
      drawRope(front, {
        nail: { x: layout.x + hole.x, y: viewport.navHeight },
        end: toScreen(hole, pose, layout.grip),
        length: ropeLength(viewport),
        color: ropeColor,
        snapped: progressIn(progress, snapsAt, snapsAt + SNAP_LENGTH),
      });
    });
  }

  function drawMacaw(progress, pose, viewport) {
    if (progress <= TIMING.enter || progress >= TIMING.gone) return;
    const bird = {
      ...macawPose(progress, pose, layout, viewport),
      wingbeat: (progress * WINGBEATS) % 1,
    };
    // antes de agarrar ela passa na frente; depois, a cauda fica atrás da placa
    macaw.draw(progress < TIMING.above ? front : back, 'tail', bird);
    macaw.draw(front, 'body', bird);
  }

  function revealOffer(progress) {
    offer.forEach((el, index) => {
      const amount = easeOutCubic(progressIn(progress, ...OFFER_REVEAL[index]));
      el.style.opacity = amount;
      el.style.transform = `translateY(${(1 - amount) * OFFER_RISE}px)`;
    });
    offerDetails.style.pointerEvents = progress > OFFER_CLICKABLE ? 'auto' : 'none';
  }

  function update({ progress, dt, rect, viewport }) {
    flight.style.visibility = 'visible';
    flight.style.transform = `translateY(${Math.min(0, rect.bottom - viewport.height)}px)`;
    plumage.style.transform = `scale(${lerp(1.16, 1, progress)}) translateY(${-2.5 * progress}%)`;
    hint.style.opacity = 1 - progressIn(progress, 0, HINT_GONE);

    back.clearRect(0, 0, viewport.width, viewport.height);
    front.clearRect(0, 0, viewport.width, viewport.height);

    const shrunk = smoothstep(progressIn(progress, 0, TIMING.shrunk));
    const box = sign.shrink(shrunk);
    root.toggleAttribute('data-nav-covered', box.y < viewport.navHeight / 2);
    const pose = signPose(progress, layout, viewport);
    pose.angle += swing.step(pose.x, dt) * progressIn(progress, TIMING.lift, TIMING.lift + 0.08);

    if (shrunk < 1) drawShrinking(shrunk, box, viewport);
    else drawHanging(progress, pose, viewport);
    sign.setVisible(progress < TIMING.gone);

    drawMacaw(progress, pose, viewport);
    revealOffer(progress);
  }

  function leave() {
    flight.style.visibility = 'hidden';
    sign.hideOverlay();
    root.removeAttribute('data-nav-covered');
  }

  return { el: root, damping: DAMPING, measure, update, leave };
}
