# QA do incremento funcional — 2026-11-09

## Estado

**APROVADO para integração local do incremento testado**, sem homologação de produção. Este documento não homologa o Android físico nem
serviços hospedados. Nenhum deploy, migração em produção, configuração remota,
credencial, commit ou push faz parte desta execução de QA.

## Cobertura acrescentada

- `qa/screens.test.cjs`: 21 cenários de handlers de tela, incluindo título obrigatório,
  trim/limites, GPS automático sem repetição em renderização, erro recuperável,
  perfil autenticado e publicações próprias paginadas sem geofiltro, títulos legados,
  falha parcial, ausência de sessão, navegação para relato específico além da primeira
  página, proteção contra cursor repetido, troca de conta e resposta atrasada da conta
  anterior.
- `qa/services.test.cjs`: cinco cenários, incluindo encaminhamento das operações
  privadas de conta/publicações sem seleção de autoria ou parâmetros geográficos.
- `qa/login.test.cjs`: sete cenários para código 10, cancelamento, falta de idToken,
  falha Firebase, falha da API após autenticação e ocultação de mensagens sensíveis.
- `qa/regressions.test.cjs`: preservação do título e payload completo na confirmação
  de envio cuja resposta foi perdida.
- `qa/run-fast.sh`: inclui a nova suíte de login.

## Resultados locais

Node 22.23.4:

| Verificação | Resultado |
| --- | --- |
| `node qa/screens.test.cjs` | 21/21 passaram |
| `node qa/services.test.cjs` | 5/5 passaram |
| `node qa/login.test.cjs` | 7/7 passaram |
| `node qa/regressions.test.cjs` | 3/3 passaram |
| ESLint de `qa/**` | Passou |
| `npm --prefix backend run test:render` | 20 subtestes + pai passaram; CLI saída 0 |
| Exportação Android | Passou, 1190 módulos; saída `/tmp/monisystem-functional-android` |

A execução final de `bash qa/run-fast.sh` passou em TypeScript, ESLint e **87
cenários**, incluindo a regressão de título vencido descrita abaixo. Os bloqueios
iniciais do lint foram corrigidos pelos respectivos responsáveis. Evidência:
`qa/evidence/functional-increment/fast.log`. A integração executou HTTP Node,
Firebase Auth/Firestore Emulator e fixture HTTP de Storage privado Supabase, sem
acessar serviços hospedados. Evidência:
`qa/evidence/functional-increment/backend-integration.log`. Foram verificados
2006 resultados próprios, desempate por ID, janela exata, isolamento de cursores,
detalhes sem teto de candidatos, limpeza do título e fotografia, identidade por
claims e título vencido oculto antes da limpeza. `PERMISSION_DENIED` em cenários
negativos e avisos `MetadataLookupWarning` não causaram falhas.

O snapshot revisado está registrado em
`qa/evidence/functional-increment/source-sha256.json` (66 arquivos).

## Segurança e revisão

A consulta pessoal usa o UID validado pelo token na API e não o recebe como filtro.
O índice preparado combina proprietário, data e ID. Os cursores pessoais são opacos,
armazenados no servidor com proprietário, janela, limite, posição e validade.
Firestore continua negando acesso direto do cliente; fotografias continuam privadas
no Supabase e mediadas pela API. A migração é um planejador puro, sem cliente de
banco ou caminho de escrita; não restaura conteúdo já expirado ou em exclusão.

## Achado de retenção corrigido

P1: `incidentDto` retornava o título de uma publicação já vencida enquanto o
agrupamento permanecia retido por conter publicação mais recente sem título. A
limpeza física ainda não executada deixava o texto visível. Reproduzido no terceiro
teste de `qa/regressions.test.cjs`, com relógio na fronteira de 15 dias. Backend corrigiu a leitura com validação de `titleCreatedAt + 15 dias` e
`titleDeleteAfter`, além de persistir o prazo representativo na criação e limpeza.
Reteste passou: título vencido é ocultado mesmo com grupo ativo e limpeza pendente.

## Limites da evidência e pendências

- O harness de telas executa hooks/handlers sintéticos. Não comprova layout, ciclo
  real do React, toque, permissões nativas, câmera, Google Play Services ou Android.
- A limpeza do estado na troca de UID no Provider foi revisada no código. Os testes
  de tela cobrem seus consumidores via revision e respostas antigas; não substituem
  troca real de conta no aparelho.
- M14 não disponível via ADB. A divergência de SHA observada no APK local e na
  configuração local é hipótese de configuração, sem comprovar APK instalado ou
  cadastro remoto. O tratamento de diagnóstico Google/Firebase/API foi testado;
  a causa e correção física do login permanecem pendentes.
- Firebase, Supabase e Render hospedados não foram exercitados neste QA. Índices,
  nova API, migração e APK exigem etapas posteriores com as autorizações previstas.
- Execução local não certifica prazo máximo de exclusão física enquanto a API estiver
  suspensa; leitura lógica deve respeitar o vencimento independentemente da limpeza.
- Nenhum achado bloqueante local permanece aberto no snapshot testado.
  A aprovação local permite integração e preparação de commits pelo Architect;
  não autoriza deploy, migração de produção ou alterações remotas.
- A exportação Android gera bundle e assets; não gera evidência de instalação ou
  execução nativa no M14.
