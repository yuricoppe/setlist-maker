# Manutenção

O principal risco de manutenção é o arrasto próprio, que disputa com a rolagem de cada navegador ([ADR 0003](adr/0003-arrasto-proprio.md)). As versões das dependências são fixas no `package.json`.

## Rotinas

| Rotina | Cadência | Como | Última vez |
| --- | --- | --- | --- |
| Bloco keel do `AGENTS.md` | A cada versão nova do keel | Rodar `/keel:setup` de novo; um pull request só com essa mudança | 0.3.0, 2026-12-29 |
| Dependências | npm semanal, GitHub Actions mensal | Dependabot; um pull request por atualização, e versão maior com o changelog lido | |

## Dados externos

| Dado | Arquivo | Fonte | Lido em |
| --- | --- | --- | --- |

## Divergências de upstream

Nenhuma: o projeto não é um fork.
