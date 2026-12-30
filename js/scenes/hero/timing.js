/**
 * Roteiro do hero, em frações do scroll da seção. Parou de rolar, parou a cena.
 *
 * 1. a placa encolhe até ficar pendurada
 * 2. a arara cruza a tela por baixo e sobe por trás
 * 3. desce e agarra a placa
 * 4. o fio da direita arrebenta, depois o da esquerda
 * 5. ela leva a placa e a oferta aparece
 */
export const TIMING = Object.freeze({
  enter: 0.12,
  shrunk: 0.17,
  above: 0.36,
  grab: 0.42,
  lift: 0.53,
  carry: 0.68,
  gone: 0.94,
});

/** Batidas de asa ao longo do hero inteiro. */
export const WINGBEATS = 12;
