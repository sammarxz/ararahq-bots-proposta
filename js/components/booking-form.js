import { qs, qsa, ref } from '../core/dom.js';

const FIRST_STEP = '1';
const STEP_COUNT = 5;
const ADVANCE_DELAY = 220;

const MESSAGES = {
  missing: 'Preencha os quatro campos para ver os horários.',
  invalid: 'Confira o e-mail.',
  done: 'Protótipo: nada foi enviado. Na página final, os horários do Micael aparecem aqui.',
};

/** Passos da agenda, guardando o caminho para o botão de voltar. */
function createSteps(root) {
  const steps = qsa('[data-step]', root);
  const counter = ref(root, 'counter');
  const back = ref(root, 'back');
  const path = [FIRST_STEP];

  /** Numa lista comprida, a pergunta seguinte pode nascer acima da tela. */
  function keepInView(question) {
    const margin = parseFloat(getComputedStyle(question).scrollMarginTop);
    if (question.getBoundingClientRect().top < margin) {
      question.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  /** @param {'forward'|'back'} [direction]  lado de onde o passo entra; vazio na carga da página */
  function render(direction) {
    const current = path.at(-1);
    const isNumbered = /^\d$/.test(current);

    if (direction) root.dataset.direction = direction;
    steps.forEach((step) => {
      step.hidden = step.dataset.step !== current;
    });
    counter.textContent = isNumbered ? `${current} de ${STEP_COUNT}` : '';
    back.hidden = path.length < 2;

    if (!direction) return;
    const question = ref(
      steps.find((step) => !step.hidden),
      'question',
    );
    question.focus({ preventScroll: true });
    keepInView(question);
  }

  back.addEventListener('click', () => {
    path.pop();
    render('back');
  });

  return {
    goTo(step) {
      if (path.at(-1) === step) return;
      path.push(step);
      render('forward');
    },
  };
}

function initChoices(root, steps) {
  let advance = 0;

  root.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-next]');
    if (!choice) return;

    qsa('[data-next]', choice.parentElement).forEach((item) => {
      item.setAttribute('aria-pressed', String(item === choice));
    });
    // um instante para a pessoa ver o que marcou; se ela mudar de ideia, vale a última
    clearTimeout(advance);
    advance = setTimeout(() => steps.goTo(choice.dataset.next), ADVANCE_DELAY);
  });
}

function initContact(form, message) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const inputs = qsa('input', form);
    inputs.forEach((input) => {
      if (input.checkValidity()) input.removeAttribute('aria-invalid');
      else input.setAttribute('aria-invalid', 'true');
    });

    const firstInvalid = qs('[aria-invalid]', form);
    message.classList.toggle('is-error', Boolean(firstInvalid));
    if (!firstInvalid) {
      message.textContent = MESSAGES.done;
      return;
    }
    message.textContent = firstInvalid.value ? MESSAGES.invalid : MESSAGES.missing;
    firstInvalid.focus();
  });

  // o aviso sai do campo assim que ele fica certo
  form.addEventListener('input', ({ target }) => {
    if (target.checkValidity()) target.removeAttribute('aria-invalid');
  });
}

/** Agenda em passos. É um protótipo: nada é enviado. */
export function initBookingForm(root) {
  if (!root) return;
  initChoices(root, createSteps(root));
  initContact(ref(root, 'contact'), ref(root, 'message'));
}
