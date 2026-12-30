# Decisões e suposições

Modo de decisão: perguntar, definido pelo dono em 2026-12-29 (ver `AGENTS.md`).

## Decididas pelo dono

- **Licença** (2026-12-29): MIT.
- **Deploy** (2026-12-29): site estático na Vercel.
- **Escopo da primeira spec** (2026-12-29): F1 a F4 em uma spec só, cortada em slices. Ficam fora repertório, bis, blocos e cópia em arquivo (I-06, I-08, I-09, I-10).

## Assumidas em nome do dono

Nenhuma.

## Em aberto

- Três textos de erro que a spec pedia e ninguém tinha escrito, no molde do erro de duração. Estão no app à espera do dono: "Digite o nome da música.", "Não entendi esse tempo. Para 55 minutos, digite 55." e "Não entendi esse intervalo. Para 30 segundos, digite 30.".
- Quando falta a duração de alguma **Música** e o resto já ocupa o **Tempo do show** inteiro, o app diz "Sobram até 0 min". Antes dizia "até 1 min", o que prometia tempo que não existe. O texto espera o dono.
- "Começar do zero" não avisa que os dados guardados serão substituídos na primeira mudança. Proposta para a tela de dados ilegíveis: "Eles continuam guardados neste aparelho. Se começar do zero, serão substituídos: baixe antes."
- Uma **Música** de duração enorme (99 min) vira uma faixa mais alta que a tela, porque a altura segue a duração sem limite. Falta decidir se há um máximo.
- Ligar o repositório à Vercel. Ticket [#5](https://github.com/yuricoppe/setlist-maker/issues/5); espera o projeto base e bloqueia os previews por pull request.
