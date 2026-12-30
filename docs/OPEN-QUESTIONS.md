# Decisões e suposições

Modo de decisão: perguntar, definido pelo dono em 2026-12-29 (ver `AGENTS.md`).

## Decididas pelo dono

- **Licença** (2026-12-29): MIT.
- **Deploy** (2026-12-29): site estático na Vercel.
- **Escopo da primeira spec** (2026-12-29): F1 a F4 em uma spec só, cortada em slices. Ficam fora repertório, bis, blocos e cópia em arquivo (I-06, I-08, I-09, I-10).

## Assumidas em nome do dono

Nenhuma.

## Em aberto

Feito no app à espera do dono (#10):

- **Anúncio ao confirmar a Conferência:** "15 músicas adicionadas". Com uma só, vale o anúncio de sempre, com o nome e a posição.
- **Toque fora da Conferência** não fecha, para não perder o texto. "Cancelar" e Esc fecham.
- **Lista já colada no campo de nome:** o texto da **Conferência** não recebe o foco, para o teclado do celular não cobrir o que foi encontrado.
- **Formatos a mais na lista colada:** a duração também vale entre parênteses, "Maré (3:45)", e o traço, os dois-pontos ou a barra antes dela saem do nome, "Maré - 3:45".
- **Texto todo em negrito:** a primeira linha em negrito só é o nome da **Setlist** quando a segunda não está em negrito. Assim, uma lista toda em negrito não perde a primeira **Música**.
- **Erro na Conferência** só aparece depois de colar, de sair do campo ou de uma pausa de 1,2 s: quem digita "1." ainda não errou.
- **Abrir um diálogo** ganhou uma entrada suave de 250 ms; antes aparecia de uma vez.

Sem resposta, à espera do dono (#10):

- **Duração antes do nome**, "3:45 Maré": hoje a linha inteira vira nome, com "sem duração".
- **Colar em "Música no topo":** a lista entra no fim, como diz a spec, e não no topo.
- **Desfazer uma lista adicionada:** hoje só apagando uma a uma.
