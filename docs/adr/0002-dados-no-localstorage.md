---
status: accepted
---

# Dados no localStorage, com versão no formato

O dono decidiu em 2026-12-29 guardar as Setlists no `localStorage` do navegador, com um número de versão no formato gravado. O volume é pequeno, a gravação é imediata e uma aba avisa as outras quando grava.

## Considered Options

- **IndexedDB**: aguenta mais volume, mas é assíncrono e não avisa as outras abas sozinho. O produto não precisa do volume.
- **Backend com conta**: fora do piloto por decisão do dono.

## Consequences

- O navegador pode apagar tudo, e trocar de aparelho não leva os dados. O app avisa, e a Setlist copiada como texto é a única cópia (a cópia em arquivo é a ideia I-10).
- Toda mudança de formato lê as versões anteriores. Dados que não dá para ler nunca são sobrescritos em silêncio.
- A versão 2, de 2026-12-30, tem a data do Show e aceita nenhuma Setlist. Ela lê a versão 1. Quem voltar a um app da versão 1 vê a tela de dados ilegíveis, sem perder nada.
- Cada gravação lê o que está guardado e junta, Setlist por Setlist, o que esta aba mudou. Na mesma Setlist, vale a última gravação.
