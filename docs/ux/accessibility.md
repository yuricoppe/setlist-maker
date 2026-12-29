# Acessibilidade

## Nível

WCAG 2.2 AA, pela regra 17 do [`AGENTS.md`](../../AGENTS.md).

## Tecnologias assistivas e formas de entrada

Toque, mouse e teclado completo; VoiceOver no iPhone e no Mac; NVDA no Windows; zoom de 200% e texto ampliado. [dono: 2026-12-29]

## Padrões de interação

- **Reordenar:** subir, descer e mover para uma posição dispensam o arrasto, e cada movimento é anunciado ("Música X, posição 3 de 15"). [dono: 2026-12-29]
- **Alça:** botão; Enter pega, setas movem, Enter solta, Esc cancela. [dono: 2026-12-29]
- **Gestos:** puxar, segurar e deslizar têm sempre um caminho visível ou de teclado. [princípio 5] [dono: 2026-12-29]
- **Movimento reduzido:** sem deslizar nem crescer; a ordem muda na hora. [dono: 2026-12-29]
- **Menu da Música:** Menu Button. [dono: 2026-12-29]
- **Conferência e "Mover para a posição…":** Dialog (Modal). [dono: 2026-12-29]
- **Resultado do tempo:** anunciado depois de cada mudança, sem interromper. [dono: 2026-12-29]

## Tarefas principais

- **Teclado:** digita o nome, Tab, duração, Enter, e o foco volta ao nome. Reordena pela alça ou pelo menu. [dono: 2026-12-29]
- **Leitor de tela:** ouve a **Música** adicionada com posição e tempo, cada movimento e o resultado de desfazer. [dono: 2026-12-29]
- **Ampliação a 200%:** uma coluna, sem rolagem horizontal, com o tempo visível sem cobrir a **Música** em edição. [dono: 2026-12-29]

## Definição de pronto de UX

- Todos os estados do fluxo desenhados e construídos.
- Textos seguem [`voice.md`](./voice.md).
- O caminho pelo teclado funciona.
- Nomes e anúncios conferidos para leitor de tela.
- Contraste e tamanho dos alvos conferidos.
- Movimento reduzido e texto a 200% funcionam.
- Estados vazios e de erro alcançáveis em um teste.
- Evidência no pull request.
