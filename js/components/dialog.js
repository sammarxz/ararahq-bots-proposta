import { qsa } from '../core/dom.js';

const GESTURES = ['wheel', 'touchmove'];

/**
 * Janela modal: abre pelos botões com data-opens="<id>" e fecha no botão
 * data-close, no fundo ou com Esc (nativo do <dialog>).
 * @param {HTMLDialogElement} dialog
 */
export function initDialog(dialog) {
  if (!dialog) return;

  qsa(`[data-opens="${dialog.id}"]`).forEach((button) => {
    button.addEventListener('click', () => {
      dialog.showModal();
      GESTURES.forEach((type) => document.addEventListener(type, holdPage, { passive: false }));
    });
  });

  // A página não rola por trás. Esconder a barra de rolagem resolveria, mas
  // mudaria a largura da página; por isso o gesto é barrado aqui. Quem ouve é o
  // documento, e só com a janela aberta: o fundo escuro não conta como área dela.
  const holdPage = (event) => {
    const canScroll = dialog.scrollHeight > dialog.clientHeight;
    const isPinch = event.ctrlKey || event.touches?.length > 1;
    if (!isPinch && (event.target === dialog || !canScroll)) event.preventDefault();
  };
  dialog.addEventListener('close', () => {
    GESTURES.forEach((type) => document.removeEventListener(type, holdPage));
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
}
