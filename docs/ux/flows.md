# Fluxos críticos

## F1 - Montar a Setlist [job: J1]

Estados: Vazia, Editando, Conferindo, Desfazer disponível, Sem salvar, Dados ilegíveis, Apagada em outra aba

| De | Evento | Para | O que a tela mostra |
| --- | --- | --- | --- |
| (primeira visita) | abre o app | Vazia | uma **Setlist** vazia, pronta para receber **Músicas** |
| (volta ao app) | abre o app | Editando | a última **Setlist** aberta |
| Vazia, Editando | digita uma **Música** | Editando | a **Música** na lista, o tempo atualizado e o campo pronto para a próxima |
| Vazia, Editando | cola uma lista | Conferindo | as **Músicas** encontradas e quantas estão sem duração |
| Conferindo | confirma | Editando | as novas **Músicas** depois das que já existiam, ou no topo se a lista foi colada em "Música no topo" [dono: 2026-12-30] |
| Conferindo | cancela | Vazia ou Editando | a **Setlist** como estava |
| Editando | digita uma duração que não dá para entender | Editando | erro no campo, com o texto digitado preservado |
| Editando | apaga uma **Música** ou a **Setlist** | Desfazer disponível | o item sai, com a opção de desfazer |
| Desfazer disponível | desfaz | Editando | o item de volta ao mesmo lugar |
| Desfazer disponível | faz outra ação ou dispensa o aviso | Editando | o aviso de desfazer sai |
| qualquer um | falha ao salvar | Sem salvar | aviso persistente e a opção de copiar como texto; a edição continua |
| Sem salvar | volta a salvar | Editando | o aviso sai |
| (volta ao app) | os dados gravados não dá para ler | Dados ilegíveis | o aviso, com os dados intactos, baixar os dados ou começar do zero |
| Dados ilegíveis | começa do zero | Vazia | uma **Setlist** vazia |
| Editando | a **Setlist** é apagada em outra aba | Apagada em outra aba | o aviso, com restaurar ou ir para Minhas setlists |
| Apagada em outra aba | restaura | Editando | a **Setlist** de volta |
| Apagada em outra aba | vai para Minhas setlists | F4:Lista de setlists | as outras **Setlists** |

Decisões:

- Um toque fora da **Conferência** não a fecha, para não perder o texto: só "Cancelar" e Esc fecham. [dono: 2026-12-30]
- Com a lista já colada no campo de nome, o texto da **Conferência** não recebe o foco, para o teclado do celular não cobrir o que foi encontrado. [dono: 2026-12-30]
- Na lista colada, a duração também vale entre parênteses, "Maré (3:45)", depois de um traço, "Maré - 3:45", e antes do nome, "3:45 Maré". [dono: 2026-12-30]
- Antes do nome, de 15:00 para cima é horário e fica no nome: "20:00 Passagem de som". [dono: 2026-12-30]
- O nome da **Setlist** que vem no texto copiado só é usado numa **Setlist** vazia e sem nome. [dono: 2026-12-30]
- A primeira linha em negrito só é o nome da **Setlist** quando a segunda não está em negrito. [dono: 2026-12-30]
- O erro da **Conferência** só aparece depois de colar, de sair do campo ou de uma pausa de 1,2 s. [dono: 2026-12-30]
- Uma **Música** entra digitada ou em uma lista colada, uma por linha. [dono: 2026-12-29]
- Na lista colada, numeração e marcadores saem sozinhos. Só `3:45` e `3.45` viram duração; números soltos ficam no nome ("Blink 182"), e a pessoa corrige na conferência. O que vem depois da duração é **Anotação**. [dono: 2026-12-29]
- Uma **Música** pode entrar sem duração. A **Duração total** então se mostra incompleta e nunca conta a falta como zero em silêncio. [dono: 2026-12-29]
- Só o campo de duração aceita também espaço e números soltos: `3:45`, `3.45`, `3 45` e `345` valem 3min45s, e `4` vale 4 minutos. O campo mostra o valor interpretado. [dono: 2026-12-29]
- O **Intervalo** começa em 30 segundos, é ajustável por **Setlist** e aparece na **Duração total**. [dono: 2026-12-29]
- O **Tempo do show** é informado em minutos e é opcional. Sem ele, a tela mostra a **Duração total** e um convite para informá-lo, sem valor padrão. [dono: 2026-12-29]
- "No tempo" vai do tempo exato até 2 minutos de sobra; acima disso, "Sobram"; 1 segundo além já é "Passa". O estado é dito em texto, nunca só pela cor. [dono: 2026-12-29]

Casos de borda considerados: primeira visita, dado parcial, entrada inválida, armazenamento cheio ou bloqueado, duas abas abertas, sem internet. Não se aplicam: sessão expirada, permissões, erro de servidor.

## F2 - Reordenar [job: J2]

Entra por F1:Editando; sai para F1:Editando.

Estados: Parada, Arrastando, Escolhendo posição

| De | Evento | Para | O que a tela mostra |
| --- | --- | --- | --- |
| F1:Editando | segura a faixa, ou pega a alça | Arrastando | a **Música** destacada e o lugar onde vai cair |
| Arrastando | solta | F1:Editando | a nova ordem |
| Arrastando | cancela | F1:Editando | a ordem anterior |
| F1:Editando | sobe ou desce uma posição | F1:Editando | a nova ordem, com o foco ainda na **Música** |
| F1:Editando | pede para mover | Escolhendo posição | as posições possíveis |
| Escolhendo posição | escolhe | F1:Editando | a nova ordem, com o foco na **Música** movida |
| Escolhendo posição | cancela | F1:Editando | a ordem anterior |

Decisões:

- Três caminhos: arrastar por uma alça, subir ou descer uma posição, e mover para uma posição escolhida. Os dois últimos dispensam o arrasto. [dono: 2026-12-29]
- Gestos: puxar a lista para baixo cria uma **Música** no topo; segurar e arrastar reordena; deslizar para a esquerda apaga, com desfazer; deslizar para a direita edita, e tocar na faixa também. [dono: 2026-12-30] Todos têm um caminho visível. As pinças ficam fora, porque disputam com o zoom do navegador. [dono: 2026-12-29]
- Cada gesto se revela por uma dica curta, depois que a pessoa usa o caminho visível, e a dica não volta depois que o gesto é usado. [dono: 2026-12-29] Cada dica aparece uma vez só, em aparelho com toque, quando a tarefa termina: ao fechar a edição, ao dispensar ou desfazer o aviso de apagar, ao fechar os campos de adicionar. No topo entra uma **Música** por vez, e os campos fecham depois dela. [dono: 2026-12-30] A dica de arrastar aparece depois de mover pelo menu. [dono: 2026-12-30]
- A **Setlist** só muda ao soltar. Enquanto a **Música** está no ar, as outras abrem o lugar onde ela vai cair, e os **Inícios** e as cores já mostram a nova ordem. [protótipo, direção Fita do tempo 2]
- Sair da alça com a **Música** no ar deixa a **Música** onde está; só Esc devolve ao lugar de antes. [dono: 2026-12-30]
- Com uma **Música** só, "Mover para a posição…" fica desabilitado, como "Subir" e "Descer". [dono: 2026-12-30]
- Cada movimento é anunciado: "Música X, posição 3 de 15". [dono: 2026-12-29]

- Em cada **Música** ficam sempre visíveis **Início**, nome, duração e o botão de menu, discreto; a alça aparece com mouse ou foco de teclado, e no toque se segura e arrasta a faixa inteira; a **Anotação**, só quando existe. Editar, subir, descer, mover para uma posição e apagar ficam no menu. [dono: 2026-12-29]

Casos de borda considerados: uma **Música** só, primeira e última posição, lista mais longa que a tela.

## F3 - Levar para o palco [job: J3]

Entra por F1:Editando; sai para F1:Editando.

Estados: Prévia, Copiado, Falha ao copiar

| De | Evento | Para | O que a tela mostra |
| --- | --- | --- | --- |
| F1:Editando | pede a **Folha de palco** | Prévia | a folha como vai sair no papel |
| Prévia | imprime | Prévia | a impressão do navegador, que também salva em PDF; a prévia continua aberta, porque o navegador não avisa se a pessoa cancelou [dono: 2026-12-30] |
| Prévia | volta | F1:Editando | a lista, onde estava |
| F1:Editando | copia como texto | Copiado | confirmação de que o texto foi copiado |
| F1:Editando | o navegador recusa a cópia | Falha ao copiar | o texto selecionável, para copiar à mão |

Decisões:

- A **Folha de palco** leva o nome da **Setlist** e, para cada **Música**, número, nome em letra grande e **Anotação** menor. Não leva durações. [dono: 2026-12-29]
- A letra se ajusta para caber em uma página até 20 **Músicas**; acima disso, a folha ganha uma segunda página em vez de encolher mais. [dono: 2026-12-29]
- A primeira página é a mesma com 20 ou 21 **Músicas**: a 21ª vai para outra página, com a mesma letra. Com nomes longos, que quebram, a folha pode passar de uma página antes das 20, e nada é cortado. [dono: 2026-12-29]
- Com mais de uma página, cada uma leva "1 de 2" ao lado do nome. Uma **Setlist** sem nome sai sem título. [dono: 2026-12-30]
- No celular, a prévia cobre a lista; "Voltar" ou Esc fecha, e o foco volta ao botão "Folha de palco". Imprimir pelo menu do navegador também imprime só a folha. [protótipo, direção Fita do tempo 2; issue #12]
- O texto copiado pode ser colado de volta para refazer a **Setlist**. Formato: `*Nome da setlist*` na primeira linha, que a colagem não conta como **Música**, e depois uma linha por **Música**, `1. Nome 3:45 anotação`, com `--:--` quando falta a duração. [dono: 2026-12-29]
- **Intervalo**, **Tempo do show** e data não vão no texto. [dono: 2026-12-29]
- Nomes que a colagem leria errado, "Live 4:20" ou "Pausa:", levam na cópia espaços que não quebram, só nessas linhas, para o app saber onde o nome acaba. Se um chat trocar esses espaços por comuns, "Live 4:20" volta como "Live", 4:20. [dono: 2026-12-30]
- O aviso de não salvo fica embaixo da lista, para não empurrar as **Músicas**. Com o teclado aberto ou letra muito grande, mostra só a primeira frase, e o botão de copiar é o da barra logo abaixo. Com a **Setlist** vazia, o texto é o mesmo e o botão de copiar fica desabilitado. [dono: 2026-12-30]

Casos de borda considerados: **Setlist** vazia, mais de 20 **Músicas**, nome longo, cópia recusada pelo navegador.

## F4 - Partir de uma Setlist anterior [job: J4]

Entra por F1:Editando; sai para F1:Editando.

Estados: Lista de setlists, Desfazer disponível

| De | Evento | Para | O que a tela mostra |
| --- | --- | --- | --- |
| F1:Editando | abre Minhas setlists | Lista de setlists | as **Setlists** deste aparelho |
| Lista de setlists | abre uma, duplica uma ou cria outra | F1:Editando | a **Setlist** escolhida, a cópia ou uma vazia |
| Lista de setlists | dá uma data ao **Show**, muda ou tira | Lista de setlists | a **Setlist** no novo lugar |
| Lista de setlists | apaga uma | Desfazer disponível | a **Setlist** sai da lista, com a opção de desfazer |
| Desfazer disponível | desfaz, faz outra ação ou dispensa o aviso | Lista de setlists | a lista atual |

Decisões:

- A cópia leva **Músicas**, **Anotações**, **Intervalo** e **Tempo do show**. A data fica em branco e o nome ganha "(cópia)". [dono: 2026-12-29]
- Cada tela tem seu endereço, e o botão voltar do navegador vai de uma à outra, inclusive da prévia da **Folha de palco** para a lista. [dono: 2026-12-30]
- O título da página é o nome da **Setlist**, e o navegador o sugere como nome do PDF. [dono: 2026-12-30]
- Na volta a Minhas setlists, o foco vai para a **Setlist** de onde a pessoa veio. Ao apagar, segue a regra da lista de **Músicas**. [issue #13]
- Cada aba grava só as **Setlists** que mudou, então duas abas em **Setlists** diferentes não se atrapalham. Uma mudança que uma aba não conseguiu salvar continua nela e é gravada depois. [princípio 3]
- Se outra aba apaga a **Setlist** aberta, o que estava sendo digitado volta com "Restaurar", enquanto a página não for recarregada. [princípio 3]
- Uma **Setlist** nova e ainda em branco não é dada como apagada: não há o que restaurar. [princípio 3]

Casos de borda considerados: nenhuma **Setlist** depois de apagar a última, muitas **Setlists**, nomes iguais.

## Em todos os fluxos

- A interface avisa, com discrição, que os dados ficam só neste aparelho. [dono: 2026-12-29]
- O app abre e funciona sem internet depois da primeira visita. [dono: 2026-12-29]
- Com a mesma **Setlist** aberta em duas abas, a outra se atualiza sozinha e vale a última gravação. [dono: 2026-12-29]
- Sem analytics e sem cookies. [dono: 2026-12-29]
- Sem limite de **Músicas** nem de tamanho do nome: o nome longo quebra em mais linhas, na tela e na folha. A interface continua fluida com 100 **Músicas**. [dono: 2026-12-29]

## Inventário de telas

| Tela | Para que serve | Fluxos | Estados | Origem do design |
| --- | --- | --- | --- | --- |
| Setlist aberta | montar, reordenar e conferir o tempo | F1, F2, F3 | Vazia, Editando, Conferindo, Arrastando, Escolhendo posição, Desfazer disponível, Sem salvar, Dados ilegíveis, Apagada em outra aba, Copiado, Falha ao copiar | protótipo, direção Fita do tempo 2 |
| Minhas setlists | abrir, criar, duplicar e apagar | F4 | Lista de setlists, Desfazer disponível | protótipo, direção Fita do tempo 2 |
| Folha de palco | prévia e impressão em A4 | F3 | Prévia | protótipo, direção Fita do tempo 2 |
