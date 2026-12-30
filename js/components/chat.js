import { qsa, ref, setText } from '../core/dom.js';

const STATUS = { online: 'online', typing: 'digitando…' };

/**
 * Conversa que anda conforme uma posição externa. Cada mensagem diz quando
 * entra em data-at, e cada resposta diz quando é tocada em data-press-at.
 * @param {HTMLElement} root
 */
export function createChat(root) {
  const status = ref(root, 'status');
  const messages = qsa('[data-at]', root).map((el) => ({ el, at: Number(el.dataset.at) }));
  const replies = qsa('[data-press-at]', root).map((el) => ({ el, at: Number(el.dataset.pressAt) }));

  return {
    /** @param {number} position  -1 mostra só a conversa antiga */
    seek(position) {
      messages.forEach(({ el, at }) => el.classList.toggle('is-visible', position >= at));
      replies.forEach(({ el, at }) => el.classList.toggle('is-pressed', position >= at));
    },
    setTyping(isTyping) {
      setText(status, isTyping ? STATUS.typing : STATUS.online);
      status.classList.toggle('is-typing', isTyping);
    },
  };
}
