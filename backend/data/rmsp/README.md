# RMSP: catálogo preparado, não importado

Coleção de destino: `regions`, projeto `monisystem-f6d63`, banco `(default)`.
Nenhuma operação remota foi executada nesta preparação. Regras de segurança,
validador do backend e configuração de índices não foram alterados.

## Fonte e municípios

Composição: artigo 3º, §1º da Lei Complementar estadual 1.139/2011:
https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2011/lei.complementar-1139-16.06.2011.html
Nomes atuais e códigos: atributos `NM_MUN` e `CD_MUN` da malha do IBGE.
A lei usa Embu; o IBGE usa Embu das Artes. A grafia atual do IBGE é Biritiba Mirim.
Lista completa e IDs: [municipalities.md](municipalities.md).

Geometria: IBGE, Malha Municipal Digital 2025, arquivo SP_Municipios_2025.zip:
https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2025/UFs/SP/SP_Municipios_2025.zip
SHA-256: `3ea8041f69e10e68045ff1275616f01673d94019d8105a00212354b80a067c3c`.
Metadados, versões e hashes dos artefatos: [provenance.json](provenance.json).
Crédito geográfico: Instituto Brasileiro de Geografia e Estatística — IBGE.
Notas técnicas: https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais/15774-malhas.html

## Precisão, formato e compatibilidade

`original.geojson` preserva o recorte dos 39 municípios sem simplificação.
Datum original: SIRGAS 2000 (EPSG:4674), coordenadas em graus. Não houve
transformação de datum/época para WGS84; tolerância de simplificação não equivale
à acurácia do GPS ou do levantamento. A malha é cartografia municipal oficial,
compatível com escala de trabalho 1:250.000, não levantamento cadastral de lotes.

São Paulo tem 21.308 vértices na geometria original; sua representação como mapas
de coordenadas ultrapassa o limite de 1 MiB por documento do Firestore.
Para manter o contrato atual, foi criada uma derivação com simplificação
topológica conjunta de TODA a malha estadual, Douglas-Peucker, intervalo de 1 metro,
keep-shapes e reparação padrão de interseções. Não simplificar município por
município: isso pode criar frestas e sobreposições nas divisas.
Não foram desenhados contornos, buffers ou coordenadas substitutas.
O limiar de 1 metro é parâmetro do algoritmo, não uma certificação de erro
geodésico máximo medido por levantamento independente.

`regions.json` contém `{id,data:{name,boundary:[{points:[{latitude,longitude}]}]}}`.
Não acrescenta código IBGE ou metadados aos documentos; ficam no manifesto.
São 39 polígonos únicos, sem buracos nesta edição, 77.678 vértices no total.
Maior documento: estimativa conservadora de 705.774 bytes de armazenamento.
Total estimado: 5.209.715 bytes, antes de índices. `boundary` já possui isenção
de índices no arquivo `backend/firestore.indexes.json`; conferir sua implantação
antes da importação. O importador não implanta índices.

O contrato atual representa UM exterior seguido por buracos. MultiPolygon não é
compatível: o preparador preserva as áreas no GeoJSON e marca o conjunto como
incompatível; o importador bloqueia escrita em vez de descartar ilhas. Isso não
foi necessário para estes 39 municípios. Futuras edições exigem nova validação.

## Divisas e limites conhecidos do backend

A análise registrou zero pares com sobreposição de área positiva e 93 pares
adjacentes. Isso não elimina ambiguidades em linhas compartilhadas.
O backend considera a borda parte do polígono e exige exatamente uma região.
Um vértice real compartilhado entre Caieiras, Cajamar e São Paulo foi testado
com o `regionContains` REAL: as três regiões corresponderam. Uma publicação
nesse ponto será rejeitada como fronteira ambígua, conforme o código atual.
Imprecisão GPS e a tolerância numérica do teste de segmento também devem ser
consideradas perto de divisas; não há tolerância em metros para atribuição.

Não deslocar limites nem excluir um lado para esconder o problema. Uma política
de desempate determinístico (ex.: código IBGE) requer decisão funcional e mudança
separada do backend. O importador mantém o comportamento atual. Na aprovação,
aceitar explicitamente a limitação ou resolver o desempate antes de importar.
Catálogo completo envia geometrias pela API; carga e latência em aparelho/Render
ainda precisam de homologação. Não houve teste remoto de desempenho.

## Testes executados sem Firebase

- Conversão e validação de todos os anéis e coordenadas.
- Interseção de todos os pares com caixas envolventes sobrepostas.
- Validação Turf dos 39 polígonos e comparação de áreas com o recorte original:
  maior variação relativa de área de aproximadamente 0,00236% após simplificação.
- `Backend.getRegions` real carregando os 39 documentos via port de banco em memória.
- Um ponto interno derivado por município validado exclusivamente naquela região.
- Reprodução de ambiguidade com vértice real de divisa.
- Plano: coleção vazia cria 39; repetição ignora 39 idênticos; nome em outro ID,
  documento divergente e região alheia são recusados (cinco verificações).
- Modo offline do importador passou; não inicializa cliente Firestore.

Evidências: `validation.json`, `backend-test.json`, `geometry-quality.json`.
Não houve emulação de commits de importação nem teste de escrita em produção.

## Executar, a partir da raiz APS

Usar Node >=22 e as dependências existentes do backend. Se necessário, ajustar
PATH ao Node instalado; nenhum pacote geográfico é necessário para importar
os artefatos já preparados.

```bash
# Somente arquivos locais, sem credenciais, sem acesso ao Firebase:
node backend/scripts/import-rmsp.cjs
node backend/scripts/test-rmsp.cjs
```

Para as etapas remotas, configurar Application Default Credentials de uma conta
autorizada ou GOOGLE_APPLICATION_CREDENTIALS apontando a arquivo seguro fora do
repositório. Não colocar chave privada no código, terminal ou documentação.
Não usar credenciais Supabase nem alterar as regras do Firestore.

```bash
# Após acesso de leitura autorizado: não grava documentos.
node backend/scripts/import-rmsp.cjs --check
```

O comando recusa duplicidade de nome sob outro ID, documentos diferentes nos IDs
de destino e regiões extras (incluindo demos como centro/jardim/norte). Não exclui
nem atualiza esses documentos; requer plano separado e autorizado. Também não
consulta reports para migrar referências antigas.

SOMENTE após autorização explícita do usuário, revisão das divisas, do manifesto
e do resultado --check:

```bash
node backend/scripts/import-rmsp.cjs --apply \
  --confirm-project=monisystem-f6d63 --accept-reviewed-dataset
```

Uma transação lê a coleção e cria apenas os ausentes; documentos idênticos são
ignorados. Conflito aborta tudo. Não há sobrescrita ou exclusão. O projeto é fixo,
ambiente de emulador é recusado nesses comandos remotos. As flags não substituem
a autorização humana: o comando de escrita NÃO foi executado nesta entrega.

Depois: executar --check novamente, autenticar no app e recarregar o catálogo.
Os dados não exigem rebuild/deploy se o backend publicado tiver o contrato atual.
Resolver a ambiguidade de divisas exigiria alteração e publicação separadas.

## Reproduzir a preparação

Instalar ferramentas separadamente, fora das dependências de produção:

```bash
npm install --prefix /tmp/monisystem-geo-tools --ignore-scripts \
  mapshaper@0.7.101 @turf/turf@7.4.0
curl -fL --max-time 90 \
  https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2025/UFs/SP/SP_Municipios_2025.zip \
  -o /tmp/SP_Municipios_2025.zip
sha256sum /tmp/SP_Municipios_2025.zip
unzip /tmp/SP_Municipios_2025.zip -d /tmp/monisystem-sp-shape
/tmp/monisystem-geo-tools/node_modules/.bin/mapshaper \
  /tmp/monisystem-sp-shape/SP_Municipios_2025.shp \
  -o format=geojson /tmp/monisystem-sp-2025.geojson
/tmp/monisystem-geo-tools/node_modules/.bin/mapshaper \
  /tmp/monisystem-sp-shape/SP_Municipios_2025.shp \
  -simplify dp interval=1 keep-shapes \
  -o format=geojson /tmp/monisystem-sp-2025-1m.geojson
NODE_PATH=/tmp/monisystem-geo-tools/node_modules \
  node backend/scripts/prepare-rmsp.cjs /tmp/monisystem-sp-2025-1m.geojson \
  /tmp/monisystem-sp-2025.geojson
node backend/scripts/test-rmsp.cjs
```

Preparar novamente altera os hashes: revisar as novas evidências e atualizar o
manifesto por revisão, nunca desativar a checagem do importador para contorná-la.
