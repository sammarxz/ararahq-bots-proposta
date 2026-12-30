import { qsa } from '../core/dom.js';

/**
 * Janela modal: abre pelos botões com data-opens="<id>" e fecha no botão
 * data-close, no fundo ou com Esc (nativo do <dialog>).
 * @param {HTMLDialogElement} dialog
 */
export function initDialog(dialog) {
  if (!dialog) return;

  qsa(`[data-opens="${dialog.id}"]`).forEach((button) => {
    button.addEventListener('click', () => dialog.showModal());
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
}
