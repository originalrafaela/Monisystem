# Reconciliação dos arquivos reais — 2026-11-09

## Base efetivamente auditada

Diretório: `/home/original0x100/Área de trabalho/APS`.
O aplicativo Android usa `package.json` com `main: expo-router/entry`, rotas em
`src/app` e pacote `com.monisystem.app` em `app.json`. A composição está em modo
`firebase`. `preview/src` pertence a uma aplicação web distinta e não integra a
entrada nativa do Expo. Versão declarada: 0.1.0; essa versão sozinha não identifica
o conteúdo do build. Usar os hashes do snapshot de QA e do APK resultante.

Auditoria de presença: os 43 caminhos listados no inventário
`docs/implementation-files.md` existiam. Não foram encontrados caminhos faltantes.
Isso confirma presença, não comprova que cada requisito foi implementado ou testado.

Comparação com `qa/evidence/functional-increment/source-sha256.json`: no momento
da conferência, 65 dos 66 arquivos registrados coincidiam byte a byte. A única
alteração era `src/components/Screen.tsx`, já em edição nesta rodada para receber
o cabeçalho. Todos os arquivos backend e os contratos registrados coincidiam com
o snapshot aprovado anteriormente. Arquivos novos desta correção precisam entrar
no novo snapshot de QA; o hash antigo não certifica o cabeçalho novo.

## Implementação encontrada, separada de planejamento

| Recurso | Evidência no código real | Estado auditado |
| --- | --- | --- |
| `title` nas publicações | `src/services/contracts.ts:35`, `backend/src/core.ts:18`, `src/app/publicar.tsx:62`, `src/components/publication.ts` | Implementado; cliente exige 3–120 caracteres, API aceita ausência legada |
| DTOs legados e título representativo | `src/domain/entities.ts:76`, `backend/src/persistence.ts:18`, `backend/src/backend.ts:318` | Implementado, inclusive ocultação lógica de título vencido |
| Conta autenticada | `src/services/firebase/index.ts:50`, `backend/src/operations.ts:10`, `backend/src/backend.ts:45`, `src/app/perfil.tsx:28` | Operação e consumo implementados |
| Publicações próprias de 15 dias | `backend/src/operations.ts:11`, `backend/src/backend.ts:49`, `src/app/perfil.tsx:43` | Consulta real com cursor, proprietário do token, ordem estável, sem geofiltro ou teto global |
| Retenção nova de 15 dias | `backend/src/core.ts:8`, `backend/src/backend.ts:308` | Implementada para novas publicações/fotos; existentes não foram migradas |
| GPS automático | `src/app/publicar.tsx:29` e `src/components/device-location.ts` | Efeito e adaptador nativo implementados, pendente homologação física |
| Detalhe da publicação selecionada | `src/app/perfil.tsx:83`, `src/app/detalhes.tsx:35`, `backend/src/backend.ts:368` | Navegação com reportId e consulta paginada implementadas |
| Migração de retenção | `backend/src/retention-plan.ts`, `backend/src/retention-dry-run.ts` | Somente simulação offline; nenhuma execução remota autorizada |
| Envio de notificações | Registro e planejamento existentes | Entrega de notificações permanece pendente; não faz parte desta correção |
| Login físico M14 | Tratamento em `src/services/firebase/login-error.ts` | Diagnóstico de etapas implementado; causa e correção física ainda não comprovadas |

As operações privadas aparecem no dispatch executável da API, não apenas em
interfaces. O adaptador móvel encaminha `getOwnAccount` e `getOwnReports` às mesmas
operações. O backend não está aguardando implementação desses contratos nesta cópia.

## Origem da divergência do cabeçalho

A prévia usa `preview/src/main.tsx:17`: um botão HTML `wordmark` com o texto
`MoniSystem` navega para `/ocorrencias`. Esse arquivo não é importado pelo aplicativo
Android. A versão Android originalmente auditada tinha `headerShown: false` no
layout, `Screen` sem cabeçalho e `BrandLogo` composto por View/Image sem ação.
Assim, o comportamento web não tinha sido portado para o aplicativo nativo.

A aprovação anterior de 87 testes rápidos e 20 cenários integrados descrevia o
incremento local de título/perfil/retenção. Os 21 testes de telas usavam
`qa/screen-harness.cjs:49`, que substitui `Screen` e `BrandLogo` por elementos
simulados. Portanto não executavam o componente real do cabeçalho. A aprovação
não demonstrava clique na marca nem execução nativa; o relatório anterior já
limitava explicitamente seu alcance. Houve lacuna de implementação e de cobertura
do cabeçalho, apesar de as demais funcionalidades estarem presentes e testadas.

A correção atual deve entrar em `src/components`, seguida de testes que carreguem
os componentes reais. Novo parecer do QA e novo snapshot, não a aprovação antiga,
devem identificar a versão candidata Android.

## Relatório de backend aguardando contratos

Não foi localizado nos arquivos locais um relatório que declare literalmente que
o backend atual ainda aguarda a consolidação dos contratos. Sem a mensagem
original, não é possível atribuir com certeza essa divergência a um agente ou cópia.

Há documentos históricos que não representam o incremento atual:

- `docs/backend-validation.md` é datado de 05/11; na linha 91 diz que o Frontend
  precisa ligar os contratos. Também descreve a retenção anterior de 14 dias.
- `qa/continuous.md:42` registra a lacuna antiga de histórico pessoal.
- `docs/handoff-2026-11-06.md` registra pendências daquela data.
- `docs/architecture.md` mantém seções de planejamento histórico identificadas
  como tal no início do arquivo.

Para o backend do incremento, a fonte operacional atual é
`backend/IMPLEMENTATION-15-DAYS.md`, corroborada pelo código e por
`qa/evidence/functional-increment/backend-integration.log`: 20 subcenários mais
o teste pai, 21 passes, zero falhas, encerramento CLI com código 0. Inclui consulta
de 2.006 publicações, isolamento de cursores, título, retenção/foto, limpeza e
identidade HTTP. Esta auditoria conferiu o log e os hashes; não reexecutou a suíte.

## Escopo desta auditoria

Foi criado somente este relatório. Nenhum fonte, credencial, configuração remota,
dado de produção, commit, push, deploy ou migração foi alterado. O coordenador
mantém a investigação do clone Git e das assinaturas; Frontend e QA executam a
correção e validação do cabeçalho em áreas separadas.
