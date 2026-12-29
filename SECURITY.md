# Política de segurança

## Como relatar uma vulnerabilidade

Use o relato privado de vulnerabilidades do GitHub: https://github.com/yuricoppe/setlist-maker/security/advisories/new. Não abra uma issue pública com um exploit funcional, um segredo, dados pessoais ou um arquivo malicioso.

Inclua: a versão ou o commit afetado, o ambiente, o componente, o impacto e o acesso de que um atacante precisa, os passos exatos para reproduzir e os comportamentos esperado e observado. Remova dos logs credenciais, caminhos pessoais e conteúdo privado.

Se um arquivo provoca o problema, descreva-o primeiro (formato, tamanho, hash, efeito) e espere um meio privado para enviá-lo.

## Escopo

- Leitura de dados digitados, importados ou guardados no navegador.
- Exposição dos dados guardados no navegador.
- Dependências e cadeia de suprimentos.
- Integridade do CI e dos deploys.
- O site publicado.

O projeto não tem backend nem contas.

## O que acontece depois

Quem mantém o projeto lê os relatos e dá a primeira resposta em até 7 dias. Um defeito corrigido ganha um teste de regressão quando for seguro escrevê-lo.
