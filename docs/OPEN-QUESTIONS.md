# Decisões e suposições

Modo de decisão: perguntar, definido pelo dono em 2026-12-29 (ver `AGENTS.md`).

## Decididas pelo dono

- **Licença** (2026-12-29): MIT.
- **Deploy** (2026-12-29): site estático na Vercel.
- **Escopo da primeira spec** (2026-12-29): F1 a F4 em uma spec só, cortada em slices. Ficam fora repertório, bis, blocos e cópia em arquivo (I-06, I-08, I-09, I-10).

## Assumidas em nome do dono

Nenhuma.

## Em aberto

Feito no app à espera do dono (#9):

- **Texto que explica a alça**, lido só pelo leitor de tela: "Enter pega a música, as setas movem, Enter solta e Esc cancela." A spec não tinha essa frase.
- **Sair da alça com a Música no ar**, por exemplo com Tab, deixa a **Música** onde ela está, em vez de devolver ao lugar de antes.
- **Leitor de tela:** quando ele ativa a alça sem o teclado, como no celular, abre "Mover para a posição…", porque ali não há setas. Em alguns leitores de computador isso também pode acontecer.
- **Faixa no ar depois do fim do Show:** ganha um contorno fino, porque a sombra não aparece no preto. O protótipo não tinha contorno.
- **Uma Música só:** "Mover para a posição…" fica desabilitado, como "Subir" e "Descer".
