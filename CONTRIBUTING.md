# Como contribuir com o setlist-maker

## Antes de começar

- Procure o mesmo trabalho nas issues e nos pull requests, abertos e fechados. Se já existir, comente lá em vez de abrir outro.
- Antes de escrever código, assuma a issue com um comentário ("Working on this."). Sem progresso visível (um pull request em rascunho, um commit enviado, uma atualização), a reserva expira em 24 horas. Para assumir uma reserva que já tem pull request aberto, pergunte antes a quem o abriu, na issue, e espere 24 horas pela resposta. Dê crédito ao trabalho que você aproveitar com `Co-authored-by`.
- Se parar ou travar, avise na issue.

## Como o trabalho é organizado

- As ideias ficam em `docs/IDEAS.md`, a ordem do trabalho em `docs/ROADMAP.md`, e cada slice é uma issue com critérios de aceite.
- A linguagem do projeto está em `GLOSSARY.md`. Use esses termos no código, nos commits e nos textos da interface.
- Os docs são escritos em pt-BR. Issues, pull requests, commits e código são em inglês.

## Pull requests

- Uma issue por pull request, sem nada além do que ela precisa. Mover código e mudar comportamento vão em pull requests separados.
- A correção de um bug vem com um teste que falha sem ela.
- Mudanças de interface atendem à WCAG 2.2 AA e constroem todos os estados que a spec lista. Inclua capturas de antes e depois, tiradas do deploy de preview.
- Preencha o template de pull request, incluindo o que você rodou e o que não rodou.
- Não altere os workflows de CI em um pull request de funcionalidade ou correção.

## Quando dois pull requests corrigem a mesma coisa

Fica o que for melhor em pelo menos um destes pontos e pior em nenhum. O outro é fechado com um link e o motivo. Em caso de empate, vale a reserva válida mais antiga; se ainda houver dúvida, quem mantém o projeto decide.

1. Corrige só onde o problema está?
2. Trata o caso do mesmo jeito que o código vizinho?
3. Cobre todos os pontos da issue e todos os caminhos até o problema, com um teste para cada um?
4. Atualiza os docs que descrevem o comportamento?

## Uso de agentes de IA

Você pode usar agentes e responde por tudo o que o seu agente abrir ou comentar. Os agentes seguem o `AGENTS.md`.

## Segurança

Relate vulnerabilidades em particular, como explica o `SECURITY.md`. Nunca em uma issue pública.
