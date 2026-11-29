# Entrega para QA — prévia isolada

Validação realizada em 09/11/2026, com Node.js 26.13.0, React 19.2.0, React Native Web 0.21.4 e Vite 7.3.8.

- `npm run build`: aprovado (TypeScript e geração local de `dist/`). O bundler emite avisos por ignorar diretivas `use client` do React Native Web; a compilação concluiu normalmente.
- `npm test`: 2 testes aprovados. Os hashes de 573 arquivos originais registrados antes da implementação permaneceram iguais. Verificação de importações e chamadas de rede no código local também aprovada.
- `PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/browsers" npm run test:browser`: 1 cenário integrado aprovado no Firefox headless (9,4 segundos no resultado completo).
- Cobertura do cenário: login fictício, carregar feed com posição fictícia, abrir detalhes, preencher publicação e confirmar, encontrar o relato no histórico, abrir perfil, navegar pelas sete telas, descartar publicação ao recarregar e capturar telas.
- Nenhum erro JavaScript não tratado e nenhuma solicitação HTTP externa observados nesse cenário.
- Viewport de 390 × 844: sem transbordamento horizontal. Capturas de perfil desktop e feed mobile inspecionadas.
- `npm run dev -- --host 0.0.0.0`: recusado antes de abrir o servidor, conforme esperado. O servidor foi iniciado em `127.0.0.1:4173` para o teste do navegador.
- Instalação isolada: npm informou 0 vulnerabilidades no momento da instalação. Pacotes, cache npm e navegador de teste ficam em `preview/`.

As tentativas iniciais de baixar dependências e abrir o servidor foram bloqueadas pelo sandbox. Os mesmos comandos foram executados com autorização de rede/execução, mantendo os caminhos de instalação dentro de `preview/`.

## Evidências

`test-results/perfil-desktop.png`, `test-results/feed-mobile.png` e `test-results/tela-*.png`. São artefatos locais ignorados pelo `.gitignore`, regeneráveis pelo teste de navegador.

## Limites

A navegação adicional no topo pertence à prévia. Os testes não validam Android, serviços reais, autenticação, regras de negócio nem fidelidade de renderização nativa. As telas e os componentes são cópias locais da interface atual; os dados e adaptadores são fictícios. Nenhum commit, push ou deploy foi realizado.

## Atualização conforme desenho de referência

O período solicitado foi confirmado em 14 dias. A implementação permanece somente em `preview/`.

- Cabeçalho e ações reposicionados conforme o desenho; cartões compactos com detalhes.
- Filtros recolhidos, seleção múltipla e aplicação explícita.
- Nome da ocorrência e GPS automático após permissão simulada.
- Minhas publicações por conta fictícia, criação dentro de 14 dias, ordem decrescente, estado vazio e detalhes individuais.
- Testes de isolamento e seleção: 3 aprovados. Seleção testada com 126 registros válidos, limite exato, outros autores, datas antigas e futuras.
- Fluxo atualizado no Firefox: aprovado; sem erros JavaScript ou HTTP externo.
- Capturas atualizadas: `test-results/feed-desktop.png`, `test-results/feed-mobile.png`, `test-results/perfil-desktop.png`.
- A compilação local continua aprovada, com os avisos conhecidos de `use client` do React Native Web.
