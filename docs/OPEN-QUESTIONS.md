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

- **Nomes que a colagem leria errado**, "Live 4:20" ou "Pausa:": na cópia, só nessas linhas, os espaços até a duração são espaços que não quebram. Parecem iguais, e é o que deixa o app saber onde o nome acaba. Se um chat trocar esses espaços por comuns, "Live 4:20" volta como "Live", 4:20.
- **Lugar do aviso de não salvo:** embaixo da lista, como no protótipo, e não mais no topo. Assim ele não empurra as **Músicas**. Com o teclado aberto ou letra muito grande, ele fica só com a primeira frase, e o botão de copiar é o da barra logo abaixo.
- **Aviso de não salvo com a Setlist vazia:** o texto continua igual, e o botão de copiar fica desabilitado.

Sem resposta, à espera do dono (#11):

- **Nome da Setlist ao colar de volta:** a colagem ignora a linha do nome, como diz a spec. Numa **Setlist** vazia e sem nome, ela poderia usar esse nome.
- **Horário colado antes do nome**, "20:00 Passagem de som": hoje vira uma **Música** de 20 minutos, como "3:45 Maré" vira uma de 3:45.
- **Texto da cópia recusada:** "Selecione o texto abaixo." aparece com o texto já selecionado. Proposta: "O navegador não deixou copiar. O texto já está selecionado: é só copiar."
