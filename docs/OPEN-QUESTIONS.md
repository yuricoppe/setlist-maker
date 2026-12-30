# Decisões e suposições

Modo de decisão: perguntar, definido pelo dono em 2026-12-29 (ver `AGENTS.md`).

## Decididas pelo dono

- **Licença** (2026-12-29): MIT.
- **Deploy** (2026-12-29): site estático na Vercel.
- **Escopo da primeira spec** (2026-12-29): F1 a F4 em uma spec só, cortada em slices. Ficam fora repertório, bis, blocos e cópia em arquivo (I-06, I-08, I-09, I-10).

## Assumidas em nome do dono

Nenhuma.

## Em aberto

Feito no app à espera do dono:

- O aviso com Desfazer e as dicas ficam embaixo da lista. No protótipo ficavam no topo e empurravam a lista inteira para baixo, na hora em que as **Músicas** deveriam subir.
- Um toque na faixa abre a edição, como no protótipo. A spec não registrava isso.
- A dica de cada gesto aparece uma vez só, quando a tarefa termina ([flows.md](ux/flows.md), F2).
- Ctrl+Z (Cmd+Z no Mac) desfaz a exclusão enquanto o aviso está na tela. Pelo Tab, o botão Desfazer fica depois da lista inteira.
- Ao abrir e fechar a edição, as **Músicas** de baixo deslizam até o lugar, em 240 ms. A tabela de Movimento não tinha essa linha.
