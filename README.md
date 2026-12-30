# AraraHQ · proposta para a página de agentes

Proposta de nova página para <https://bots.ararahq.com/>. A história é contada pelo scroll: uma placa de "contrata-se" ocupa a tela, encolhe e uma arara a leva embora. Depois vêm o custo das vagas, a conversa em que a pessoa autoriza cada tarefa, os 14 dias de implantação, a garantia de 90 dias e a agenda.

Site estático, sem build e sem dependências: HTML, CSS e JavaScript em módulos.

## Rodando localmente

Os scripts são módulos ES, então a página precisa ser servida por HTTP (abrir o arquivo direto no navegador não funciona). Qualquer servidor estático serve:

```bash
python -m http.server 8000
```

Depois é só abrir <http://localhost:8000>.

## Estrutura

```
index.html
assets/img/          logo, símbolo, plumagem, foto do Micael e os quadros da arara em voo
css/
  tokens.css         cores, tipografia, grid e curvas
  themes.css         temas das seções (escuro, claro, azul, teal) e do nav
  base.css           reset, foco, entrada dos elementos e movimento reduzido
  layout.css         container, linhas-guia, cruzes, colunas e cenas presas ao scroll
  components/        botão, nav, placa, controle deslizante, conversa, formulário, perguntas, janela, rodapé
  sections/          estilos próprios de cada seção, na ordem da página
  utilities.css      ajustes de uma função só, carregados por último
js/
  main.js            ponto de entrada: registra cenas, componentes e efeitos
  core/              DOM, matemática, ambiente, medidas da tela, canvas, loop de scroll e rolagem animada
  components/        nav, âncoras, janela, conversa, agenda, controle deslizante e título digitado
  effects/           arara, pintura das placas, física das placas penduradas, campo de ícones e marca em pontos
  scenes/            uma cena por seção presa ao scroll
```

### Convenções

- CSS em BEM (`bloco__elemento--modificador`), organizado em camadas como no SMACSS; estados com `is-*`.
- Cada seção declara seu tema em `data-theme`. Os componentes só usam as variáveis do tema e não sabem em que seção estão.
- O JavaScript encontra os elementos por `data-*` (`data-scene`, `data-ref`), nunca por classes de estilo.
- Uma cena é uma função que recebe a seção e devolve `{ el, measure, update, leave }`. O loop em `core/scroll-engine.js` calcula o progresso; a cena só desenha.
- Com "reduzir movimento" ligado, ou em telas com até 480px de altura (celular deitado), as cenas não ficam presas: cada seção mostra o estado final e a página rola normalmente.

### Para criar uma cena nova

1. Crie o arquivo em `js/scenes/` e exporte a função `createNomeScene(root, env)`.
2. Registre em `SCENES`, no `js/main.js`.
3. Marque a seção com `data-scene="nome"` no HTML.

## O que falta para publicar

- O formulário da agenda é de demonstração: valida os campos, mas não envia nada (`js/components/booking-form.js`).
- Textos, preços e condições precisam da aprovação da Arara.

## Publicação

O workflow `.github/workflows/pages.yml` publica a raiz do repositório no GitHub Pages a cada push na `main`. No repositório, em **Settings → Pages**, a origem deve estar como **GitHub Actions**.
