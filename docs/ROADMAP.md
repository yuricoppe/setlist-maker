# Roadmap

Cada slice deixa quem organiza o show fazer algo novo de ponta a ponta. Os termos em maiúscula estão em [GLOSSARY.md](../GLOSSARY.md); as decisões que moldam a ordem estão em [docs/adr/](./adr/).

Toda slice termina com: checks verdes, definição de pronto de UX atendida ([accessibility.md](./ux/accessibility.md)) e preview revisado.

## Ordem de trabalho

Primeiro montar e conferir o tempo, que é o job principal [job: J1]; depois mudar em cima da hora [job: J2], levar para o palco [job: J3] e reaproveitar [job: J4].

| # | Slice | Quem organiza o show passa a conseguir | Depende de | Issue |
| --- | --- | --- | --- | --- |
| 1 | Montar e ver o tempo | digitar músicas e ver na hora se cabem no tempo | P2, P4 | [#7](https://github.com/yuricoppe/setlist-maker/issues/7) |
| 2 | Corrigir e desfazer | corrigir, anotar e apagar uma música, e desfazer | 1 | [#8](https://github.com/yuricoppe/setlist-maker/issues/8) |
| 3 | Reordenar | mudar a ordem arrastando ou sem arrastar | 2 | [#9](https://github.com/yuricoppe/setlist-maker/issues/9) |
| 4 | Colar lista | colar a lista que já tem | 2 | [#10](https://github.com/yuricoppe/setlist-maker/issues/10) |
| 5 | Copiar como texto | mandar a setlist para a banda e refazê-la a partir do texto | 4 | [#11](https://github.com/yuricoppe/setlist-maker/issues/11) |
| 6 | Folha de palco | imprimir a folha para o palco | 2 | [#12](https://github.com/yuricoppe/setlist-maker/issues/12) |
| 7 | Várias setlists | guardar, duplicar e apagar setlists | 2 | [#13](https://github.com/yuricoppe/setlist-maker/issues/13) |
| 8 | Sem internet | abrir o app na casa de show, sem sinal | 1, P3 | [#14](https://github.com/yuricoppe/setlist-maker/issues/14) |
| 9 | Desfazer lista colada | desfazer de uma vez a lista que acabou de adicionar | 4 | [#24](https://github.com/yuricoppe/setlist-maker/issues/24) |

## Preparação

| # | Ticket | Destrava | Quem | Issue |
| --- | --- | --- | --- | --- |
| P1 | Projeto base e comandos de teste | todas | agente | [#3](https://github.com/yuricoppe/setlist-maker/issues/3) |
| P2 | CI | todas | agente | [#4](https://github.com/yuricoppe/setlist-maker/issues/4) |
| P3 | Ligar o repositório à Vercel | 8 | dono | [#5](https://github.com/yuricoppe/setlist-maker/issues/5) |
| P4 | Direção de design | todas | dono | [#6](https://github.com/yuricoppe/setlist-maker/issues/6) |

## Fora de escopo

- Backend e contas: os dados ficam no navegador. [dono: 2026-12-29]
- Mais de um tema. [dono: 2026-12-29]
