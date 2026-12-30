---
status: accepted
---

# Site estático com Vite, React e React Aria Components

O dono decidiu em 2026-12-29 construir o app com Vite, React e TypeScript, com React Aria Components para menu, diálogo e reordenação e `vite-plugin-pwa` para abrir sem internet. O produto tem duas telas e nenhum backend, e a parte difícil é reordenar com toque, teclado e leitor de tela, que o React Aria já traz.

## Considered Options

- **`@dnd-kit` para arrastar**: `@dnd-kit/core` não é atualizado desde 2024 e o sucessor, `@dnd-kit/react`, está na versão 0.5. Continua como plano B.
- **Next.js com exportação estática**: traz servidor e rotas que duas telas não usam.

## Consequences

- O arrasto do React Aria com o dedo não foi testado. O protótipo da direção de design confere isso em um celular de verdade; se for ruim, só o arrasto passa para `@dnd-kit/react`, com um ADR novo.
- O deploy é só de arquivos estáticos na Vercel.
