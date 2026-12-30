const DURATION = 1500;

/**
 * Posição de uma seção no scroll. Cenas presas podem pedir para parar alguns
 * "palcos" adiante (data-anchor-offset), quando o conteúdo já apareceu. O recuo
 * só vale se a seção for alta o bastante para ele.
 */
function anchorTop(target) {
  const { top, height } = target.getBoundingClientRect();
  const offset = Number(target.dataset.anchorOffset || 0);
  const hasRoom = height >= (1 + offset) * window.innerHeight;
  return top + window.scrollY + (hasRoom ? offset * window.innerHeight : 0);
}

/** Links internos rolam a página até a seção. */
export function initAnchors(pageScroll) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]:not([data-native])');
    if (!link) return;

    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;

    event.preventDefault();
    pageScroll.scrollTo(anchorTop(target), DURATION);
  });
}
