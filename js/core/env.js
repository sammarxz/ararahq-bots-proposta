/**
 * Preferências do ambiente, lidas uma vez na carga da página.
 *
 * Quem decide é o script no <head> do index.html, antes da primeira pintura. Com
 * "reduzir movimento" ligado, ou numa tela baixa demais, as cenas não ficam presas ao scroll: cada
 * seção mostra o estado final e a página rola normalmente.
 */

const isStatic = document.documentElement.classList.contains('is-static');

export const env = Object.freeze({ isStatic });
