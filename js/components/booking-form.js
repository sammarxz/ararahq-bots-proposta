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

  function render({ moveFocus = false } = {}) {
    const current = path.at(-1);
    const isNumbered = /^\d$/.test(current);

    steps.forEach((step) => {
      step.hidden = step.dataset.step !== current;
    });
    counter.textContent = isNumbered ? `${current} de ${STEP_COUNT}` : '';
    back.hidden = path.length < 2;

    if (!moveFocus) return;
    const visible = steps.find((step) => !step.hidden);
    ref(visible, 'question').focus({ preventScroll: true });
  }

  back.addEventListener('click', () => {
    path.pop();
    render();
  });

  return {
    goTo(step) {
      if (path.at(-1) === step) return;
      path.push(step);
      render({ moveFocus: true });
    },
  };
}

function initChoices(root, steps) {
  root.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-next]');
    if (!choice) return;

    qsa('[data-next]', choice.parentElement).forEach((item) => {
      item.setAttribute('aria-pressed', String(item === choice));
    });
    // um instante para a pessoa ver o que marcou
    setTimeout(() => steps.goTo(choice.dataset.next), ADVANCE_DELAY);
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
    if (!firstInvalid) {
      message.textContent = MESSAGES.done;
      return;
    }
    message.textContent = firstInvalid.value ? MESSAGES.invalid : MESSAGES.missing;
    firstInvalid.focus();
  });
}

/** Agenda em passos. É um protótipo: nada é enviado. */
export function initBookingForm(root) {
  if (!root) return;
  initChoices(root, createSteps(root));
  initContact(ref(root, 'contact'), ref(root, 'message'));
}
