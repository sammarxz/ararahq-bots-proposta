/**
 * Texto digitado letra por letra, com um cursor de terminal.
 *
 * As letras já ocupam o lugar delas desde o começo, transparentes, então nada
 * se desloca enquanto o texto aparece.
 */

const DELAY = { letter: 24, jitter: 34, space: 62, lineEnd: 340 };

function splitLetters(line, className) {
  const letters = [...line.textContent].map((char) => {
    const letter = document.createElement('span');
    letter.className = className;
    letter.textContent = char;
    return letter;
  });
  line.replaceChildren(...letters);
  return letters;
}

function delayAfter(letter, lineEnds) {
  if (lineEnds.has(letter)) return DELAY.lineEnd;
  if (letter.textContent === ' ') return DELAY.space;
  return DELAY.letter + Math.random() * DELAY.jitter;
}

/**
 * @param {object} options
 * @param {HTMLElement[]} options.lines
 * @param {HTMLElement} options.cursor
 * @param {string} options.letterClass
 * @param {(amount: number) => void} options.onProgress   de 0 a 1, a cada letra
 */
export function createTypewriter({ lines, cursor, letterClass, onProgress }) {
  const byLine = lines.map((line) => splitLetters(line, letterClass));
  const letters = byLine.flat();
  const lineEnds = new Set(byLine.map((line) => line.at(-1)));
  let typed = 0;
  let timer = 0;

  function placeCursor() {
    const letter = letters[Math.max(0, typed - 1)];
    const left = letter.offsetLeft + (typed ? letter.offsetWidth : 0);
    cursor.style.transform = `translate(${left}px, ${letter.offsetTop}px)`;
  }

  /** Vai direto para uma quantidade de letras, sem animar. */
  function jumpTo(count) {
    clearTimeout(timer);
    timer = 0;
    typed = count;
    letters.forEach((letter, index) => letter.classList.toggle('is-visible', index < count));
    cursor.classList.remove('is-typing');
    placeCursor();
    onProgress(count / letters.length);
  }

  function type() {
    const letter = letters[typed];
    if (!letter) {
      timer = 0;
      cursor.classList.remove('is-typing');
      return;
    }
    cursor.classList.add('is-typing');
    letter.classList.add('is-visible');
    typed += 1;
    placeCursor();
    onProgress(typed / letters.length);
    timer = setTimeout(type, delayAfter(letter, lineEnds));
  }

  window.addEventListener('resize', placeCursor);

  return {
    start(delay = 0) {
      if (typed || timer) return;
      timer = setTimeout(type, delay);
    },
    reset: () => jumpTo(0),
    complete: () => jumpTo(letters.length),
  };
}
