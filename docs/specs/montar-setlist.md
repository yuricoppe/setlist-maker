# Montar a Setlist e levar para o palco

Spec escrita em 2026-12-29. Issue pai: [#2](https://github.com/yuricoppe/setlist-maker/issues/2). Origem: sessão de grill de 2026-12-29, ideias I-01 a I-05, I-07, I-11 e I-12.

## Problema

Quem organiza o show monta a lista no WhatsApp ou no bloco de notas e soma o tempo de cabeça, ou nem soma. Só descobre no palco que a **Setlist** estoura ou sobra. Quando algo muda em cima da hora, o papel escrito à mão já não serve.

## Solução

Um app que abre no celular, sem conta e sem internet. A pessoa digita ou cola as **Músicas**, vê o tempo todo se elas cabem no **Tempo do show**, reordena com ou sem arrasto e sai com uma **Folha de palco** em A4 ou um texto para o WhatsApp.

## Histórias de usuário

A persona é sempre quem organiza o show, salvo indicação.

1. Quero começar a digitar assim que abro o app pela primeira vez, para não configurar nada antes. [job: J1]
2. Quero voltar direto à última **Setlist** aberta, para continuar de onde parei. [job: J2]
3. Quero adicionar uma **Música** e já digitar a próxima, para montar a lista rápido. [job: J1]
4. Quero colar a lista que já tenho, para não digitar tudo de novo. [job: J1]
5. Quero conferir o que foi encontrado antes de a lista colada entrar, para corrigir erros. [job: J1]
6. Quero adicionar uma **Música** sem saber a duração, para não travar a montagem. [job: J1]
7. Quero saber que o total é parcial quando falta duração, para não confiar em um número errado. [job: J1]
8. Quero ver se a **Setlist** sobra, está no tempo ou passa, para acertar antes do show. [job: J1]
9. Quero ajustar o **Intervalo**, para o total refletir quanto a banda fala e afina. [job: J1]
10. Quero montar a lista sem informar o **Tempo do show**, para começar antes de saber. [job: J1]
11. Quero corrigir nome, duração e **Anotação** de uma **Música**, para manter a lista certa. [job: J2]
12. Quero arrastar uma **Música** para outra posição, para ajustar a ordem. [job: J2]
13. Quero subir, descer ou mover uma **Música** para uma posição sem arrastar, para reordenar com teclado, leitor de tela ou uma mão só. [job: J2]
14. Quero desfazer o que apaguei, para não perder nada com um toque errado. [job: J2]
15. Quero imprimir a **Folha de palco** ou salvá-la em PDF, para levar ao show. [job: J3]
16. Como quem lê no palco, quero ler a folha de pé, a cerca de 1,5 m e com pouca luz, para saber a próxima **Música**. [job: J3]
17. Quero copiar a **Setlist** como texto, para mandar à banda. [job: J3]
18. Quero colar de volta um texto copiado, para refazer a **Setlist**. [job: J4]
19. Quero duplicar uma **Setlist**, para montar o próximo show a partir dela. [job: J4]
20. Quero dar nome e data à **Setlist**, para achá-la depois. [job: J4]
21. Quero usar o app sem internet, para mudar a lista na casa de show. [job: J2]
22. Quero ser avisado quando as mudanças não estão sendo salvas, para copiar a lista antes de perdê-la. [job: J2]

## UX

**Origem do design:** protótipo: branch [`prototype/direcao-setlist`](https://github.com/yuricoppe/setlist-maker/tree/prototype/direcao-setlist), direção Fita do tempo 2 (`?variant=D`). Escalas e movimento: [design-system.md](../ux/design-system.md). Referência do dono: o app Clear, pelos gestos e pela cor que muda com a posição na lista. [dono: 2026-12-29]

**Fluxos:** [F1, F2, F3 e F4](../ux/flows.md).

**Matriz de estados:**

| Elemento | Estados necessários | Fonte (direção Fita do tempo 2) |
| --- | --- | --- |
| Resultado do tempo | sem **Tempo do show**, sobra, no tempo, passa, cada um completo ou parcial | protótipo |
| Lista de **Músicas** | vazia, com itens, muitos itens (100) | protótipo, com 15 itens; 100 itens, a conferir no app |
| Linha de **Música** | padrão, com **Anotação**, sem duração, nome longo, sendo arrastada, destino do arrasto, em edição | protótipo |
| Alça | hover, foco, pressionada, arrastando | protótipo |
| Botão de menu e menu | hover, foco, aberto; Subir desabilitado na primeira posição, Descer na última | protótipo |
| Campo de nome | foco, preenchido, erro (vazio) | protótipo; o erro, a derivar do campo de duração |
| Campo de duração | foco, preenchido com valor interpretado, erro | protótipo |
| Campos de **Tempo do show** e **Intervalo** | foco, preenchido, erro | protótipo; o erro, a derivar do campo de duração |
| Botões de ação | hover, foco, pressionado; desabilitado quando não há **Músicas** (Folha de palco, Copiar como texto) | protótipo |
| Copiar como texto | padrão, copiado, falha com texto selecionável | protótipo |
| Conferência | com **Músicas**, com **Músicas** sem duração, nenhuma encontrada | protótipo |
| Mover para a posição | padrão, erro (fora do intervalo de posições) | protótipo |
| Aviso de desfazer | visível, ausente | protótipo |
| Aviso de não salvo | visível, ausente | protótipo |
| Aviso de dados ilegíveis | visível, ausente | protótipo |
| Aviso de **Setlist** apagada em outra aba | visível, ausente | protótipo |
| Minhas setlists | vazia, com itens, muitos itens, nome longo | protótipo, só com itens; vazia e menu do item, a derivar da lista de **Músicas** |
| **Folha de palco** | uma página, duas ou mais, nome longo, com e sem **Anotação** | protótipo |

Não há estado de carregamento: os dados são lidos do próprio aparelho. [ADR 0002]

**Casos de borda:**

- **Primeira visita:** uma **Setlist** vazia, pronta para digitar.
- **Nenhuma Setlist** depois de apagar a última: a lista vazia oferece criar outra.
- **Nome longo:** quebra em mais linhas, na tela e na folha.
- **Toque duplo em Adicionar:** o campo já está vazio depois do primeiro, então nada entra duas vezes.
- **Nome vazio ou só com espaços:** a **Música** não entra.
- **Duração inválida** (`3:75`, letras): erro no campo, com o texto preservado.
- **Número no nome da lista colada** ("Blink 182"): fica no nome.
- **Lista colada sem nenhuma Música:** a conferência diz isso e mantém o texto.
- **Uma Música só, ou nenhuma:** nenhum **Intervalo** no total.
- **Início depois de uma Música sem duração:** é só um mínimo, então leva `+` (`0h11 +`). [princípio 2]
- **Total parcial que já passa:** mostra "Passa", sem "até", porque só pode piorar.
- **Duas abas:** a outra se atualiza sozinha e vale a última gravação.
- **Armazenamento cheio ou bloqueado:** aviso persistente; a edição continua.
- **Dados gravados que não dá para ler:** o app avisa, mantém os dados intactos e oferece baixá-los ou começar do zero. [ADR 0002] [dono: 2026-12-29]
- **Setlist aberta apagada em outra aba:** o app avisa e oferece restaurar ou ir para Minhas setlists. [dono: 2026-12-29]
- **Edição com o teclado do celular aberto:** só a lista rola, até a **Música** em edição, com todos os campos e o botão Salvar, ficar visível acima do teclado. O resultado do tempo continua no topo. Ao fechar a edição, a **Música** continua à vista. [dono: 2026-12-29]
- **Sem internet:** tudo funciona depois da primeira visita, sem aviso.

**Acessibilidade:**

- **Lista:** ordenada, com posição e total de cada **Música**. [dono: 2026-12-29]
- **Alça:** botão que diz qual **Música** move. Enter pega, setas movem, Enter solta, Esc cancela. [dono: 2026-12-29] Ativada pelo leitor de tela sem teclado, abre "Mover para a posição…". [dono: 2026-12-30]
- **Menu:** padrão Menu Button das WAI-ARIA Authoring Practices. [dono: 2026-12-29]
- **Conferência e Mover para a posição:** padrão Dialog (Modal); ao fechar, o foco volta para onde estava ou para a **Música** movida. [dono: 2026-12-29]
- **Anúncios, sem interromper:** **Música** adicionada, posição depois de mover, resultado do tempo depois de cada mudança, apagar, desfazer e copiar. [dono: 2026-12-29]
- **Foco ao apagar:** vai para a **Música** seguinte; sem ela, para a anterior; em lista vazia, para o campo de nome. [dono: 2026-12-29]
- **Teclado do celular:** numérico onde só se digita número: duração, **Tempo do show**, **Intervalo** e posição. Na duração, `345` vale 3:45, porque o teclado numérico do iPhone não tem dois-pontos. [dono: 2026-12-29]
- **Alvos:** 44 px nas ações principais. [persona: quem organiza o show]
- **Tarefas principais** por teclado, leitor de tela e ampliação: [accessibility.md](../ux/accessibility.md).

**Microcopy:** os textos finais estão em [voice.md](../ux/voice.md).

**Design de interação:** a primeira coisa que se vê é, na **Setlist** aberta, se ela cabe no tempo; em Minhas setlists, a do próximo show; na **Folha de palco**, a próxima **Música**. [dono: 2026-12-29]

| Elemento | Prioridade | Quando aparece | Componente | Por quê |
| --- | --- | --- | --- | --- |
| Resultado do tempo | principal | sempre, no topo, inclusive ao rolar | manchete em texto, com cor e ícone de apoio | é a resposta que a pessoa veio buscar [job: J1; princípio 1] [dono: 2026-12-29] |
| **Tempo do show** | secundário | sempre: valor ao lado do resultado, ou o convite quando falta | campo numérico em minutos | sem ele não há resultado [job: J1] |
| **Intervalo** | sob demanda | o valor aparece junto da **Duração total**; o campo, ao tocar nele | campo numérico com botões de mais e menos | muda pouco, mas altera o resultado, então o valor nunca se esconde [princípio 2; craft 2] |
| Adicionar **Música** | principal | o botão, sempre no fim da lista; os campos, ao tocar nele, e já abertos na **Setlist** vazia | botão que abre e fecha os campos de nome e duração; depois de adicionar, continuam abertos | a lista ocupa a tela, e quem digita várias seguidas não reabre nada [job: J1] [dono: 2026-12-29] |
| Colar lista | secundário | sempre, na barra de ações; em destaque na lista vazia | botão que abre a conferência | colar no campo de nome também funciona, mas ninguém adivinha [dono: 2026-12-29] |
| Conferência | sob demanda | ao colar várias linhas ou tocar em Colar lista | diálogo | é uma decisão que segura a entrada da lista [job: J1; craft 4] |
| **Início**, nome e duração | principal | sempre | linha de lista ordenada, em faixa de ponta a ponta, com altura proporcional à duração | ordem e tempo são o que se confere; o **Início** ocupa o lugar do número, que fica na **Folha de palco** e nos anúncios [job: J1; job: J2] [dono: 2026-12-29] |
| Alça | sob demanda | com mouse sobre a faixa ou foco de teclado; no toque, segura-se a faixa inteira | botão | a faixa limpa é o que faz o Clear funcionar, e o teclado não perde o caminho [dono: 2026-12-29] |
| Gestos: puxar, segurar e arrastar, deslizar | sob demanda | uma dica curta depois que a pessoa usa o caminho visível equivalente | gesto na faixa ou na lista | o gesto é o caminho rápido, nunca o único [princípio 5] [dono: 2026-12-29] |
| Cor da faixa | principal | sempre | fundo da faixa: esquenta ao longo do show e vira preto no que passa do **Tempo do show** | o estouro se vê sem ler número; o texto continua lá [princípio 1] [dono: 2026-12-29] |
| **Anotação** | secundário | quando existe; edita-se em Editar | texto na linha | vazia em toda linha seria ruído [craft 3] |
| Editar, Subir, Descer, Mover para a posição…, Apagar | sob demanda | ao abrir o menu da **Música** | menu | cinco botões por linha disputariam atenção com a ordem e o tempo [dono: 2026-12-29] |
| Desfazer | sob demanda | depois de apagar, até a próxima ação ou até ser dispensado | aviso com botão, embaixo da lista, e Ctrl+Z (Cmd+Z no Mac) | ação reversível não pede confirmação [princípio 3]; embaixo, a lista não pula, e pelo Tab o botão ficaria longe [dono: 2026-12-30] |
| Aviso de não salvo | principal | só quando a gravação falha | aviso persistente com Copiar como texto | raro, mas de alto impacto [craft 2] |
| Aviso dos dados | secundário | sempre, em Minhas setlists | texto discreto | a pessoa precisa saber antes de perder [dono: 2026-12-29] |
| **Folha de palco** | principal quando a lista está pronta | sempre, desabilitada sem **Músicas** | no celular, botão que abre a prévia; no computador, a folha ao vivo ao lado da lista | é o fim da tarefa [job: J3] [dono: 2026-12-29] |
| Copiar como texto | secundário | sempre, desabilitado sem **Músicas** | botão que muda para "Copiado" | [job: J3; craft 4] |
| Minhas setlists | secundário | sempre, no topo da **Setlist** | link para a outra tela | uso entre shows, não durante a montagem [job: J4] |
| Abrir, duplicar, apagar **Setlist** | abrir é principal; os outros, sob demanda | abrir, sempre; os outros, no menu do item | item de lista com menu | mesmo padrão da linha de **Música** [craft 6] |

Botões só com ícone, com nome acessível e dica: alça, "Mover *Nome*"; menu, "Mais ações para *Nome*".

## Decisões de implementação

- Stack: Vite, React, TypeScript e React Aria Components. [ADR 0001]
- O arrasto é código próprio; menus e diálogos seguem no React Aria. [ADR 0003]
- Dados no `localStorage`, com versão no formato. [ADR 0002]
- Um **módulo de regras** sem interface interpreta durações e listas coladas, calcula a **Duração total**, dá o resultado do tempo, reordena e converte a **Setlist** em texto e de volta. A interface não repete nenhuma dessas regras.
- Um **módulo de armazenamento** lê, grava, avisa mudanças de outra aba e informa falhas.
- **Duração total** = soma das durações conhecidas + **Intervalo** × (número de **Músicas** − 1).
- Resultado, com sobra = **Tempo do show** − **Duração total**: menor que zero, "Passa"; de zero a 2 minutos, "No tempo"; acima, "Sobram". [dono: 2026-12-29]
- A **Folha de palco** usa a impressão do navegador, sem gerar PDF no app. [dono: 2026-12-29]

## Seams e testes

- **Seams:**
  - **O app no navegador (Playwright), o principal:** pega montar, colar, reordenar, desfazer, duas abas, falha ao salvar, uso sem internet e número de páginas da folha. Não pega Safari real, impressora nem leitor de tela. [dono: 2026-12-29]
  - **O módulo de regras (Vitest):** pega durações, listas coladas, totais, resultado do tempo e ida e volta do texto. Não pega problemas de tela. [dono: 2026-12-29]
- **Precisa de:** projeto base com CI e os comandos do repositório; ligação com a Vercel (dono); direção de design (feita, ver Origem do design).
- **O que torna um teste bom aqui:** confere o que a pessoa vê e consegue fazer, não a estrutura dos componentes nem o formato gravado.
- **Testes de UI:** lista vazia; adicionar só com teclado; colar e conferir; cada resultado do tempo, completo e parcial; reordenar pela alça com teclado e pelo menu; foco depois de mover e apagar; desfazer; falha ao salvar; cópia recusada; folha com 20 e 21 **Músicas**; texto a 200%.
- **Conferência manual (dono):** arrasto com o dedo, VoiceOver, uma folha impressa e NVDA, se houver um Windows.
- **Referências:** `src/rules.test.ts` e `e2e/type-songs.spec.ts`.

## Fora de escopo

- Repertório (I-06), bis (I-08), blocos (I-09) e cópia em arquivo (I-10).
- Backend, contas, mais de um tema, analytics.

## Notas

- **Arrasto com o dedo:** o dono comparou no protótipo o do React Aria com o feito à mão e preferiu o segundo. As animações vieram depois e ainda não foram sentidas em um aparelho de verdade. [ADR 0003]
- **Não verificado:** a regra do Safari que apaga os dados de um site depois de 7 dias sem interação veio de memória, sem fonte. Ela pesou na decisão de só avisar.
