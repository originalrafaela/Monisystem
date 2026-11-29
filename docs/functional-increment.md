# Incremento funcional: título e perfil de 15 dias

## Contratos

`src/domain/entities.ts` e `src/services/contracts.ts` são a fonte compartilhada.
O aplicativo exige `CreateReportInput.title` aparado com 3–120 caracteres.
A API aceita ausência para clientes antigos; `Report.title` e `Incident.title`
retornam `null` para legados. A interface usa a categoria como alternativa visual.
O título integra o conteúdo idempotente da publicação.

O título do agrupamento representa o relato titulado retido mais recente, com
ordem `createdAt DESC, documentId DESC`. Referências internas permitem recalcular
a representação na limpeza; título não altera as regras de agrupamento.

`getOwnAccount` retorna nome, email disponível e provedor somente ao titular.
`getOwnReports({cursor, limit})` retorna publicações individuais e janela temporal.
Identidade vem do token verificado, sem UID enviado pelo consumidor. Não se aplica
raio, região, preferências, vigência de alerta ou teto global de candidatos.
Limite padrão 20, máximo 50 por página; ordenação por criação e ID decrescentes.
A janela fixa é `(windowStart, windowEnd]`, de 15 períodos de 24 horas em UTC.
Cursores vinculam identidade, janela e posição; retenção é revalidada por página.
Atualizar a lista abre nova janela. Histórico regional permanece independente.

## Compatibilidade e retenção

Novos relatos e fotos vinculadas duram 15 dias a partir da criação. A duração
do alerta e a retenção de métricas são políticas separadas. Agrupar ou consultar
não renova a retenção individual. Adaptadores leem título ausente como `null`.
A simulação de migração não deve efetuar escritas nem ressuscitar registros em
exclusão. Nenhuma migração de dados existentes está autorizada em produção.
Dados já excluídos não são recuperáveis por alteração de prazo.

## Investigação Google no Galaxy M14

Verificação local de 09/11/2026: APK debug disponível tem SHA-1
`5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`.
O OAuth Android no arquivo local google-services.json referencia
`C7:F1:EF:EE:C6:D6:FE:29:0B:82:6C:44:7E:32:79:F2:F1:0A:23:B0`.
Pacote local: `com.monisystem.app`. Isso demonstra divergência entre artefatos
locais, não prova a assinatura instalada nem o cadastro remoto atual.
ADB retornou lista de dispositivos vazia. Sem log do teste físico, causa ainda
não confirmada. Não houve alteração de assinatura, credencial ou configuração.

O tratamento de erros distingue etapas Google, Firebase e sessão na API. Mensagens
nativas arbitrárias não são exibidas; códigos conhecidos recebem diagnósticos
seguros, inclusive código 10, cancelamento, rede e ausência de ID token.
Para concluir: conectar M14, identificar APK instalado e assinatura, reproduzir,
registrar etapa/código sanitizados e comparar OAuth por leitura. Se necessária
mudança remota, apresentar correção específica para autorização antes de executar.

## Integração e limites de autorização

Backend possui backend/**; Frontend possui src/app/**, src/components/** e
src/config/app.ts; QA possui qa/**; coordenação possui contratos e adaptadores.
Primeiro validar API/contratos localmente, depois consumidores e regressão.
QA deve cobrir mais de 2.000 relatos pessoais, isolamento entre contas, títulos
legados, desempates, cursores, fronteiras temporais, GPS e erros de autenticação.
Homologação física não pode ser substituída por exportação Android ou emuladores.

Futuras implantações: índices Firestore antes da API consumidora; API no Render;
novo build Android. Não há deploy, alteração remota Firebase, migração de produção,
modificação de credenciais, commit ou push autorizado nesta etapa. Commits só após
validação QA; publicação e operações remotas exigem autorização específica.

## Resultado local validado

QA aprovou a integração local em 09/11/2026. TypeScript e ESLint passaram;
87 testes rápidos passaram; integração passou 20 cenários mais o teste pai.
Exportação Android passou com 1.190 módulos em /tmp/monisystem-functional-android.
Relatório e evidências: [QA](../qa/functional-increment.md).
A correção de expiração lógica do título foi identificada e retestada pelo QA.
M14 e serviços hospedados permanecem pendentes. Nenhum commit foi executado:
APS continua sem repositório Git reconhecido. Mensagem de commit preparada em
/tmp/monisystem-commit-message.txt; staging depende do clone de integração válido.
