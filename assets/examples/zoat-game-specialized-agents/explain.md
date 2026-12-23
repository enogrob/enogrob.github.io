# ZOAT — Explain da geração da ilha

## Resultado

A seleção local examinou 21 papéis do catálogo e escolheu Level Designer, Technical Artist e Game Designer. Os três especialistas foram acionados como agentes no ambiente de conversa. Suas contribuições foram repassadas ao agente Web Game Developer, que gerou uma nova proposta de código Three.js.

A execução foi coordenada pelo ambiente de conversa. O arquivo Ruby representa a intenção e a orquestração proposta; ele não foi interpretado como um programa Ruby executável. O executor Node selecionou e carregou as definições, mas não despachou esses agentes automaticamente.

## Sequência observada

1. Intenção: criar uma ilha 3D jogável no navegador.
2. Seleção local: `node orchestration/run.mjs` no projeto da demonstração.
3. Level Designer: início (0, 5.8), cristais (-5, 1), (4, 3), (3, -5), portal (0, -8), no plano X/Z. Sugeriu uma pista após duas coletas.
4. Technical Artist: materiais com flat shading, cristais emissivos, portal transparente, iluminação quente e ambiente frio, limite de resolução e alternativa SVG.
5. Game Designer: movimento por teclado ou clique, salto, coleta com raio 0,85, contador, reinício e conclusão perto do portal.
6. Web Game Developer: gerou `game.generated.js` a partir das contribuições e da orientação Three.js. Incluiu pista direcional para a última pedra.
7. Verificação: `node --check` e empacotamento com esbuild passaram. A proposta ainda não foi testada interativamente nem publicada.

## Fontes

- [Agency Agents](https://github.com/msitarzewski/agency-agents/tree/main/game-development), definições de Level Designer, Technical Artist e Game Designer.
- [Three WebGL Game](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/three-webgl-game/SKILL.md), orientação para o desenvolvedor Web.

## Arquivos

- `game.zoat.rb` representa a orquestração experimental.
- `game.generated.js` contém a nova proposta de implementação.
- `agent-run.json` registra a seleção, as contribuições resumidas e o hash da proposta.

## Execução automática

O modo de chamada ao modelo do executor Node requer `OPENAI_API_KEY` e `OPENAI_MODEL`. A tentativa com `--execute` terminou antes de chamar o modelo porque essas variáveis estavam ausentes. Nenhuma chamada de API foi validada. A seleção e as respostas dos agentes descritas acima foram realizadas separadamente no ambiente de conversa.

## Integração

No projeto original, a proposta pode substituir `src/game.js` após revisão. Ela usa os mesmos identificadores HTML e a dependência Three.js. Faça uma cópia antes de substituir e rode `npm run build`. Depois valide movimento, coleta, reinício e conclusão no navegador. O jogo já publicado permanece inalterado.

## Expressão ZOAT usada como referência

```ruby
# Experimental ZOAT representation. This file is not executed as Ruby.
intention "Criar uma ilha 3D jogável no navegador"

source :agency,
  uri: "https://github.com/msitarzewski/agency-agents",
  ref: "main"

source :game_studio,
  uri: "https://github.com/openai/plugins",
  ref: "main"

agent :game_director do
  inquire :game_requirements

  agents do
    discover :roles, from: :agency, path: "game-development"

    select :roles, by: :game_requirements do
      justify :selected_roles
    end

    activate :selected_roles, when: :relevant
  end
end

agent :web_game_developer do
  apply_skill :"three-webgl-game",
    from: :game_studio,
    path: "plugins/game-studio/skills/three-webgl-game/SKILL.md"
end

assess :understanding, for: :sufficiency

```
