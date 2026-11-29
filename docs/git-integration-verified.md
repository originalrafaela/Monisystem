# Clone verificado e integração preservando APS

Em 09/11/2026 foi criado um clone separado, sem checkout, em:

`/tmp/monisystem-integration-20261109`

- Origem: `https://github.com/originalrafaela/Monisystem.git`.
- Branch padrão observada: `main` (`origin/HEAD -> origin/main`).
- HEAD: `aa668f17d57dcc1088efe1260d02b1d733f9420e`.
- Último assunto: `style: apply Monisystem visual identity and official logo [skip render]`.
- `git rev-parse --show-toplevel` e `git log` reconheceram o clone.
- Nenhum checkout, staging, commit, push ou alteração remota foi executado.

A comparação dos 106 arquivos rastreados nesse HEAD com APS encontrou 71 idênticos
em bytes e 35 diferentes, sem arquivo remoto ausente localmente. Esse resultado é
uma comparação de conteúdo, não uma indicação para copiar os 106 arquivos.
O manifesto detalhado está em `/tmp/monisystem-integration-comparison.json`.
Arquivos locais novos precisam ser acrescentados pela lista revisada, não aparecem
como diferenças de um caminho já rastreado no remoto.

## Integração proposta

1. Preservar APS integralmente como diretório de execução Android e seus arquivos
   locais de configuração; não fazer git init nem clone por cima dele.
2. No clone separado, criar branch baseada no HEAD observado e efetuar checkout.
3. Aplicar somente fontes, testes, contratos, índices e documentação do inventário
   revisado, incluindo novos arquivos. Comparar cada arquivo já rastreado antes de
   substituí-lo; não usar espelhamento com exclusão nem sobrescrever configs.
4. Não copiar `.env*` locais, `google-services.json`, `android/app/google-services.json`,
   keystores, `android/local.properties`, SDKs, node_modules, caches ou APKs.
   Preservar modelos públicos já rastreados e revisar lockfiles por conteúdo.
5. Conferir diff, arquivos novos, segredos e exclusões; verificar que os hashes dos
   fontes correspondem ao snapshot aprovado pelo QA. Executar checks no clone
   quando preparado, sem depender de credenciais de produção.
6. Preparar commits somente após QA sobre a candidata integrada; nenhum push,
   deploy, mudança remota ou migração faz parte dessa proposta.

O clone em /tmp é descartável e não substitui APS nem um checkout permanente.
Não há configuração de identidade Git, credencial ou assinatura alterada.
