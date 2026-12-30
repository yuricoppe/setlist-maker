# Decisões e suposições

Modo de decisão: perguntar, definido pelo dono em 2026-12-29 (ver `AGENTS.md`).

## Decididas pelo dono

- **Licença** (2026-12-29): MIT.
- **Deploy** (2026-12-29): site estático na Vercel.
- **Escopo da primeira spec** (2026-12-29): F1 a F4 em uma spec só, cortada em slices. Ficam fora repertório, bis, blocos e cópia em arquivo (I-06, I-08, I-09, I-10).

## Assumidas em nome do dono

Nenhuma.

## Em aberto

Feito no app à espera do dono (#11):

- **Música com jeito de duração no nome**, "Live 4:20": na cópia, o espaço antes do "4:20" é um espaço que não quebra. Parece igual, e é o que deixa o app saber qual é a duração ao colar de volta. Se um chat trocar esse espaço, a **Música** volta como "Live", 4:20.
- **Aviso de não salvo com a Setlist vazia:** o texto continua igual, e o botão de copiar fica desabilitado.

Sem resposta, à espera do dono (#11):

- **Nome da Setlist ao colar de volta:** a colagem ignora a linha do nome, como diz a spec. Numa **Setlist** vazia e sem nome, ela poderia usar esse nome.
