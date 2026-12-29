---
status: accepted
---

# Arrasto feito no próprio app

O dono decidiu em 2026-12-29 reordenar com um arrasto feito no próprio app, em vez do que vem no React Aria. Ele experimentou os dois no protótipo da direção de design e preferiu o próprio: segura-se a faixa inteira, ela segue o dedo e as vizinhas abrem espaço. Isso muda em parte o [ADR 0001](0001-vite-react-e-react-aria.md); menus, diálogos e campos continuam no React Aria.

## Considered Options

- **Arrasto do React Aria**: traz teclado e leitor de tela prontos, mas perdeu na mão do dono.
- **`@dnd-kit/react`**: era o plano B do ADR 0001. Não foi experimentado; ainda está na versão 0.5, e o mesmo código próprio já precisa cuidar de deslizar e puxar.

## Consequences

- Teclado, anúncios e movimento reduzido passam a ser responsabilidade nossa. A alça, o menu e "Mover para a posição…" são o caminho sem arrasto e têm teste.
- Os gestos disputam com a rolagem do navegador, então cada mudança neles pede uma conferência em um iPhone de verdade.
- O protótipo passou nos testes com toque simulado no Chromium. Falta conferir no Safari a versão final, com as animações.
