# Fundamentos do design system

O design system vive só no código: os valores ficam em `src/tokens.json`, e `pnpm tokens` gera o CSS a partir deles. Origem: protótipo da direção de design ([#6](https://github.com/yuricoppe/setlist-maker/issues/6)).

## Sensação

- Física, direta e quente; nunca burocrática. Fugir da cara de planilha e de painel de gestão. [dono: 2026-12-29]
- Marcante, não neutra: título com cara de cartaz de show, escala de cor própria e fundo preto de palco. [dono: 2026-12-29]
- Referência: o app Clear, pelos gestos, pelas faixas de ponta a ponta sem ícones nem bordas e pela cor que muda com a posição. [dono: 2026-12-29]

## Regras

- Densidade média: 9 ou 10 **Músicas** por tela no celular. A altura da faixa segue a duração com o **Intervalo**: 15 px por minuto, no mínimo 48 px e no máximo a altura de 15 minutos. [dono: 2026-12-30]
- A cor da faixa representa o tempo do **Show**. [dono: 2026-12-29] Sem **Tempo do show**, a escala vale uma hora, ou a **Duração total** quando passa disso: uma **Música** nova não muda a cor das outras. [dono: 2026-12-30]
- No computador, a lista fica à esquerda, com largura limitada, e a **Folha de palco** à direita. [dono: 2026-12-29]
- Fontes livres, servidas pelo próprio app, por causa do uso sem internet. [dono: 2026-12-29]

## Direção

**Fita do tempo 2:** a lista é o próprio **Show**. A cor e a altura das faixas são tempo, e o fim do **Tempo do show** é uma linha que se vê. O resultado é a manchete de um cartaz. [dono: 2026-12-29]

As escalas abaixo saíram do protótipo escolhido, a direção D da branch `prototype/direcao-setlist`. [dono: 2026-12-29]

## Tipo

| Papel | Fonte | Tamanho |
| --- | --- | --- |
| Manchete (resultado) | Anton, caixa alta | ajusta à largura, até 88 px |
| Títulos de tela e de diálogo | Anton | 36, 30 e 26 px |
| Nome da **Música** | Archivo 700 | 19 px |
| Duração | Archivo 700, algarismos tabulares, "min" em 13 px | 18 px |
| Texto e campos | Archivo 550 | 16,5 px |
| **Início** e **Anotação** | Archivo 550 | 14 e 14,5 px |

Na **Folha de palco**, tudo é medido em partes da largura do papel, e a prévia é o papel em miniatura. Em A4: nome da **Setlist**, Anton, 30 pt; **Música**, Archivo 700, de 27 a 44 pt; **Anotação**, 62% da letra da **Música**. [protótipo, direção Fita do tempo 2]

As duas fontes têm licença livre (OFL) e vão com o app.

## Cor

| Papel | Valor |
| --- | --- |
| Palco (fundo) | `#000000` |
| Faixa, do começo ao fim do **Show** | `#3730a3` → `#7e22a8` → `#b3154f` → `#b23a0e` |
| Texto na faixa | `#ffffff`, pelo menos 5,9:1 em toda a escala |
| Faixa que passa do tempo | `#000000`, texto `#c4bcb9` |
| Destaque (ação principal) | `#ffd9c7`, texto `#2a0b1f` |
| Painel | `#17131f` |
| Contorno de controles | `#8c85a0` |
| Texto secundário | `#cfc9dc` |
| Passa, No tempo, Sobram | `#ff8f6b`, `#8ff0b4`, `#ffffff`, sempre com ícone e texto |
| Fundo ao apagar, ao editar | `#a3122a`, `#0b5d3b` |
| **Folha de palco**: papel, tinta, fundo da prévia | `#ffffff`, `#000000`, `#2b2b2b` |

Em Minhas setlists, a cor vem da posição na lista, em uma escala de sete itens, ou da lista inteira quando passa disso. [protótipo, direção Fita do tempo 2]

Sem **Tempo do show**, a escala vai do começo ao fim da própria **Setlist**.

## Espaço e raio

- Espaço: 4, 8, 12 e 16 px; margem lateral de 16 px.
- Alvos de 44 px; botão de adicionar com 56 px.
- Raio de 4 px em controles; nenhum em faixas, que se encostam.
- Sombra só na faixa no ar, para ela parecer solta da lista, e um contorno fino quando ela passa do fim do **Show**, onde a sombra não aparece [dono: 2026-12-30]; véu preto translúcido atrás de um diálogo. [protótipo, direção Fita do tempo 2]

## Movimento

O movimento mostra para onde cada coisa foi. [dono: 2026-12-29]

| Momento | O que acontece | Tempo |
| --- | --- | --- |
| Toque parado | a faixa encolhe para 98%, sinal de que vai soltar da lista | começa em 120 ms |
| Levantar | a faixa inteira, com o **Início**, cresce para 104% e ganha sombra | em 350 ms de toque |
| Arrastar | segue o dedo sem atraso; as vizinhas deslizam para abrir espaço, sem passar do ponto | 240 ms, `cubic-bezier(.2,.8,.2,1)` |
| Cruzar o fim do **Show** | a faixa apaga, ou acende, e a linha do fim desliza junto | 250 ms |
| Soltar | pousa no lugar, passando um pouco do ponto | 300 ms, `cubic-bezier(.3,1.35,.5,1)` |
| Apagar | a **Música** sai pela esquerda, o vão fica vazio por um instante e só então as de baixo sobem para ocupá-lo [dono: 2026-12-29] | sair em 170 ms, pausa de 120 ms, subir em 240 ms |
| Desfazer | o contrário: a lista abre o vão e a **Música** volta por onde saiu | abrir em 240 ms, voltar em 170 ms |
| Abrir e fechar a edição | as **Músicas** de baixo deslizam até o lugar [dono: 2026-12-30] | 240 ms |
| Abrir a **Folha de palco** no celular | a prévia aparece aos poucos sobre a lista, como um diálogo | 250 ms |
| Ir para outra tela | a tela aparece aos poucos | 250 ms |
| Abrir um diálogo | o véu e o diálogo aparecem aos poucos [dono: 2026-12-30] | 250 ms |
| Mover pelo menu ou teclado | as faixas trocam de lugar com o mesmo deslizar | 240 ms |

A animação nunca segura a ação: a **Música** já saiu da **Setlist**, o Desfazer já está na tela e o foco já mudou enquanto ela corre.

Com movimento reduzido, nada desliza nem cresce: a faixa só acompanha o dedo e a ordem muda na hora.
