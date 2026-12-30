/**
 * Controle deslizante em escala logarítmica: os números pequenos ganham mais
 * espaço que os grandes, e o valor para em números redondos.
 */

const STEPS = 1000;

function roundToReadable(value) {
  if (value < 20) return Math.round(value);
  if (value < 100) return Math.round(value / 5) * 5;
  return Math.round(value / 10) * 10;
}

/**
 * @param {HTMLInputElement} input   <input type="range"> de 0 a 1000
 * @param {{ max: number, onInput: (value: number) => void }} options
 */
export function createLogRange(input, { max, onInput }) {
  const toPosition = (value) => (Math.log(value) / Math.log(max)) * STEPS;
  const toValue = (position) => Math.max(1, roundToReadable(Math.exp((position / STEPS) * Math.log(max))));

  const paintFill = () => input.style.setProperty('--range-fill', `${(input.value / STEPS) * 100}%`);

  input.addEventListener('input', () => {
    paintFill();
    onInput(toValue(Number(input.value)));
  });

  return {
    setValue(value) {
      input.value = toPosition(value);
      paintFill();
    },
    /** Texto lido pelos leitores de tela no lugar da posição. */
    setLabel(text) {
      input.setAttribute('aria-valuetext', text);
    },
  };
}
