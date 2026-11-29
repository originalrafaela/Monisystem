# Arquivos do incremento funcional

Inventário por responsabilidade; o diretório APS não dispõe de um repositório Git
reconhecido, portanto esta lista é um inventário de trabalho, não um git diff.

## Contratos e integração

- src/domain/entities.ts
- src/services/contracts.ts
- src/services/firebase/index.ts
- src/services/firebase/native.ts
- src/services/firebase/native-driver.ts
- src/services/firebase/login-error.ts (novo)

## Aplicativo

- src/app/publicar.tsx
- src/app/perfil.tsx
- src/app/detalhes.tsx
- src/app/historico.tsx
- src/components/publication.ts
- src/components/IncidentCard.tsx
- src/components/MobileProvider.tsx
- src/components/demo-data.ts
- src/components/__tests__/publication.test.cjs
- src/config/app.ts

## Backend

- backend/src/backend.ts
- backend/src/core.ts
- backend/src/persistence.ts
- backend/src/operations.ts
- backend/src/http.ts
- backend/src/index.ts
- backend/src/runtime.ts
- backend/src/retention-plan.ts (novo)
- backend/src/retention-dry-run.ts (novo)
- backend/firestore.indexes.json
- backend/package.json
- backend/tests/render-integration.test.ts
- backend/tests/integration.test.ts
- backend/IMPLEMENTATION-15-DAYS.md (novo)

## QA e manutenção da verificação

- qa/screens.test.cjs
- qa/services.test.cjs
- qa/regressions.test.cjs
- qa/login.test.cjs (novo)
- qa/run-fast.sh
- qa/functional-increment.md (novo)
- eslint.config.js: ignora caches gerados
- preview/src/app/detalhes.tsx: remove variável sem uso
- preview/tests/isolation.test.mjs: importa Buffer explicitamente

## Documentação

- docs/architecture.md
- docs/data-model.md
- docs/functional-increment.md (novo)
- docs/implementation-files.md (novo)

Nenhum arquivo de credencial ou configuração remota foi modificado. Artefatos de
build e logs locais não devem integrar commits. Revisar a lista contra o clone de
integração antes de preparar staging. Commits e push não foram executados.

## Reconciliação Android e cabeçalho — 09/11/2026

A lista acima cobre o incremento original; os arquivos adicionais desta correção são:

- src/app/_layout.tsx: cabeçalho único no navigator e histórico de navegação.
- src/components/BrandHomeLink.tsx: imagem e nome MoniSystem no botão nativo.
- src/components/Screen.tsx: insets conforme visibilidade do cabeçalho.
- qa/header.test.cjs: testes que carregam os componentes Android reais.
- qa/brand-navigation.test.cjs: cobertura adicional do Frontend, validada separadamente.
- qa/run-fast.sh: inclui testes do cabeçalho nativo.
- docs/implementation-reconciliation.md: conferência dos 43 caminhos anteriores.
- docs/google-signin-signature-evidence.md: evidências de assinatura local.
- docs/git-integration-verified.md: clone Git real e proposta de integração.

BrandLogo.tsx permanece sem alteração; AppHeader.tsx provisório foi retirado e não
integra a implementação final. Nenhum arquivo de preview foi alterado nesta correção.
As fontes reais continuam em APS/src, usando Expo Router; preview/src é outra aplicação.
