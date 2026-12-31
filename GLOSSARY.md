# setlist-maker

Um montador de setlist para quem organiza o show de uma banda: monta a lista de músicas, reordena, compara a duração total com o tempo do show e leva a lista para o palco, impressa ou exportada. Funciona no navegador, sem conta, e os dados ficam no aparelho.

## Linguagem

**Setlist**:
A lista ordenada de **Músicas** de um **Show**, com nome e data opcional.
_Evitar_: playlist, repertório

**Música**:
Um item da **Setlist**, com nome, duração e uma **Anotação** opcional. Pode estar sem duração.
_Evitar_: faixa, canção

**Show**:
A apresentação para a qual a **Setlist** é montada.
_Evitar_: evento, gig

**Tempo do show**:
O tempo disponível para o **Show**, em minutos, contra o qual a **Duração total** é comparada.
_Evitar_: limite, slot

**Anotação**:
Um texto curto e livre de uma **Música**, como o tom ou "capo na 2", que sai na **Folha de palco**.
_Evitar_: observação, comentário

**Intervalo**:
O tempo médio entre duas **Músicas** seguidas (fala, afinação, aplauso), único para toda a **Setlist**.
_Evitar_: pausa, gap

**Duração total**:
A soma das durações das **Músicas** com os **Intervalos** entre elas. É incompleta enquanto houver **Música** sem duração.
_Evitar_: tempo total

**Início**:
Quanto tempo de **Show** já passou quando uma **Música** começa, com os **Intervalos**. Escreve-se `0h06`, para não se confundir com a duração, `3:42 min`.
_Evitar_: hora, horário

**Folha de palco**:
A **Setlist** impressa em A4, para a banda ler durante o **Show**.
_Evitar_: impressão, PDF

**Conferência**:
O passo entre colar uma lista e as **Músicas** entrarem na **Setlist**, em que a pessoa vê o que foi encontrado.
_Evitar_: importação, revisão

**Minhas setlists**:
A tela com todas as **Setlists** guardadas neste aparelho.
_Evitar_: biblioteca, histórico
