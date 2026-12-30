/**
 * Helpers de DOM.
 */

export const qs = (selector, root = document) => root.querySelector(selector);

export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Primeiro elemento marcado com data-ref="name" dentro de root. */
export const ref = (root, name) => root.querySelector(`[data-ref="${name}"]`);

/** Todos os elementos marcados com data-ref="name" dentro de root. */
export const refs = (root, name) => [...root.querySelectorAll(`[data-ref="${name}"]`)];

/** Troca o texto só quando ele muda, para não mexer no DOM a cada quadro. */
export function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

/** Valor de um token de CSS, para o canvas usar as mesmas cores da página. */
export const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
