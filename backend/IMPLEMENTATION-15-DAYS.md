# Implementação local: publicações próprias e retenção

- `getOwnReports` usa identidade verificada, janela `(end - 15 dias, end]`, ordenação `createdAt DESC / documentId DESC` e páginas de 1 a 50 itens. Sem geofiltro nem teto global de candidatos.
- `getIncidentReports` mantém `Page<Report>` com páginas de 25 e usa a mesma consulta por posição, vinculando cursor ao incidente. Histórico regional permanece independente.
- Cursores são UUIDs de documentos privados `ownReportCursors`, com proprietário, consulta, limite, janela, última posição e validade de 10 minutos. A limpeza existente remove cursores expirados.
- Novos títulos presentes são aparados e validados em 3–120 caracteres. Ausência segue aceita para clientes antigos e retorna `null`; título entra na idempotência quando presente.
- O agrupamento recebe título do relato titulado mais recente, com desempate por ID decrescente. Relatos sem título não apagam o título representativo. Limpeza recalcula título e referência. O DTO oculta título vencido pelo prazo do relato representativo mesmo antes da limpeza física.
- Novos relatos e fotos vinculadas usam 15 × 24 horas. Alerta continua independente. Registros existentes não são estendidos automaticamente.
- `getOwnAccount` recebe nome/email dos claims verificados na fronteira HTTP/Functions; nunca do corpo enviado pelo cliente.

## Simulação offline

`npm --prefix backend run retention:dry-run` lê JSON no stdin:

```json
{"now":100000000,"candidates":[{"reportId":"synthetic","createdAt":99999999,"deleteAfter":1309599999,"deletionState":"retained","uploadId":"synthetic-upload","photoAvailable":true,"cleanupPending":false}]}
```

A saída é somente uma proposta, sem SDK, credenciais, rede ou escrita. Registros vencidos, em exclusão, com limpeza pendente ou foto indisponível são ignorados. A execução futura precisará coordenar relato, upload, operação e agrupamento e exige autorização separada; conteúdo já excluído não será recuperado.

## Aplicação remota pendente

Antes de liberar aplicativo novo: publicar índices definidos em `firestore.indexes.json`, aguardar disponibilidade e implantar API no Render, somente mediante autorização. Não há mudança de regras Firestore nem de bucket Supabase. Não foi realizado deploy, modificação remota, migração, commit ou push nesta implementação.
