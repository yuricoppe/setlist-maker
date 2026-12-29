# Documentação

## Onde está cada coisa

| Caminho | O que guarda |
|---|---|
| [`../AGENTS.md`](../AGENTS.md) | Regras para agentes e dados deste repositório |
| [`../GLOSSARY.md`](../GLOSSARY.md) | A linguagem do projeto: um nome para cada coisa |
| [`../CHANGELOG.md`](../CHANGELOG.md) | O que cada versão publicada mudou |
| [`ux/`](./ux/README.md) | Fundamentos de UX, rodadas (`rounds/`) e handoffs (`handoffs/`) |
| [`specs/`](./specs/) | Uma funcionalidade por arquivo |
| [`adr/`](./adr/) | Decisões difíceis de reverter |
| [`research/`](./research/) | Pesquisas com fontes |
| [`audits/`](./audits/) | Retratos datados de divergências |
| [`ROADMAP.md`](./ROADMAP.md) | Slices em ordem |
| [`IDEAS.md`](./IDEAS.md) | Ideias, com origem e estado |
| [`OPEN-QUESTIONS.md`](./OPEN-QUESTIONS.md) | O que o dono decidiu, o que foi assumido e o que está em aberto |
| [`MAINTENANCE.md`](./MAINTENANCE.md) | Manutenção recorrente |

## Quem vence quando duas fontes divergem

1. **O código na `main`** é a verdade sobre o que o software faz hoje.
2. **ADRs** dizem o porquê; um ADR aceito vence uma spec ou um doc de UX que o contradiga.
3. **Specs e critérios de aceite** dizem o que uma funcionalidade deve fazer; vencem os fundamentos de UX para aquela funcionalidade.
4. **Fundamentos de UX** (`docs/ux/`) vencem telas e protótipos.
5. **Handoffs** (este projeto não usa Figma) são a fonte da intenção visual e do design system: tokens, componentes, layout. Os tokens chegam ao código só por um arquivo gerado, nunca editado à mão.
6. **Issues** guardam só o estado de execução. Nunca vencem um doc.

Uma divergência entre fontes é um achado a registrar (em `audits/` ou em uma nota no pull request), nunca algo a corrigir em silêncio.
