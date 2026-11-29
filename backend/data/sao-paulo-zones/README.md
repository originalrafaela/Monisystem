# Município de São Paulo — cinco regiões

Dataset preparado localmente, ainda não importado. Projeto de destino:
`monisystem-f6d63`, banco `(default)`, coleção `regions`.

## Classificação oficial adotada

A Prefeitura publica a divisão em cinco regiões no quadro
[Regiões, Subprefeituras e Distritos Municipais — 2025](https://prefeitura.sp.gov.br/documents/d/licenciamento/2025_regioes_subprefeituras_e_distritos_municipais-1-).
Não são cinco novas subprefeituras nem zonas de uso do solo. São agrupamentos
oficiais das 32 subprefeituras, compostas pelos distritos administrativos.
A camada oficial GeoSampa já fornece `cd_regiao_05` e `nm_regiao_05`.
Não se utilizou `nm_regiao_08`, classificação distinta em oito regiões, nem
uma divisão popular inferida de nomes de bairros.

| ID Monisystem | Nome | Região oficial | Código oficial | Subprefeituras |
|---|---|---|---|---|
| zona-norte | Zona Norte | Norte | 3 | 7 |
| zona-sul | Zona Sul | Sul | 5 | 9 |
| zona-leste | Zona Leste | Leste | 2 | 12 |
| zona-oeste | Zona Oeste | Oeste | 4 | 3 |
| zona-central | Centro | Centro | 1 | 1 — Sé |

A relação completa de códigos e subprefeituras de cada região está em
`grouping.json`, extraída dos atributos oficiais, sem associação manual.
No quadro oficial, Ipiranga e Vila Mariana pertencem ao Sul; Mooca e Vila
Prudente pertencem ao Leste. Mantivemos essa classificação.

## Fontes geográficas

Fonte: Prefeitura de São Paulo / SMUL, GeoSampa, serviço WFS público:
`https://wfs.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/ows`.

- `geoportal:subprefeitura`: 32 feições completas, com classificação em cinco regiões.
- `geoportal:area_contexto`, filtro `nm_area_contexto='São Paulo'`: referência
  municipal independente para confronto do limite externo.
- Consultas WFS 2.0.0, `outputFormat=application/json`, `srsName=EPSG:31983`,
  `format_options=precision:15`, obtidas em 11/11/2026.
- Atributos da camada de subprefeituras registram atualização em 27/10/2026.
- Originais em SIRGAS 2000 / UTM 23S (metros); saída reprojetada para WGS84
  geográfico, EPSG:4326 (longitude/latitude em graus).
- Atribuição: Prefeitura de São Paulo / SMUL — GeoSampa. O portal informa
  CC BY-SA para camadas geoespaciais municipais. Preservar atribuição e termos
  de compartilhamento da base derivada. https://novogeosampa.prefeitura.sp.gov.br/

URLs completas e hashes SHA-256 estão em `provenance.json`.
Os originais nativos são `source-subprefeituras-native.geojson` e
`source-municipality-native.geojson`. O arquivo `source-subprefeituras.geojson`
é uma consulta preliminar em EPSG:4326, preservada apenas como referência;
não é consumido pelo preparador nem pelo importador.

## Processamento e limites de precisão

Ferramentas isoladas em /tmp: mapshaper 0.7.101 e Turf 7.4.0.
Não houve alteração das dependências de produção.

1. Validar 32 feições, códigos únicos e todas as associações oficiais.
2. Construir topologia na projeção métrica nativa, com ajuste de vértices
   coincidentes a até 0,01 metro (`-snap interval=0.01`).
3. Sanear fendas estreitas do mosaico oficial com `-clean gap-width=1` (metro
   na projeção de origem). Foram resolvidas cinco fendas internas. Este passo
   é uma derivação topológica documentada, não uma nova delimitação oficial.
4. Dissolver por `nm_regiao_05`, remover apenas as divisões internas e reprojetar.
5. Converter cada anel para `{points:[{latitude,longitude},...]}`.
6. Conferir validade, interseções, cobertura, tamanho e validador real do backend.

Não se desenharam coordenadas, retângulos ou polígonos sintéticos. O processamento
usa os vértices e segmentos oficiais; o saneamento topológico e a reprojeção
podem ajustar coordenadas calculadas. Não houve simplificação de contornos.
Originais e resultados intermediários foram preservados para comparação.

O saneamento acrescentou aproximadamente 13,1622 m² e retirou 0,0179 m² em
relação à união bruta. Os testes verificam cobertura EXATA do mosaico
administrativo saneado: diferença e excesso medidos iguais a zero.

O limite municipal independente `area_contexto` não é idêntico ao mosaico:
diferença interna de aproximadamente 3,1577 m² e externa de 0,01324 m².
Esses resíduos estão abaixo da tolerância operacional de confronto de 5 m²
adotada neste preparo, que precisa ser aceita na revisão do dataset. Não se
afirma igualdade exata entre as duas camadas oficiais. As áreas dos testes são
calculadas pelo Turf sobre esfera; não substituem as áreas legais/planares
publicadas pela Prefeitura.

Se a política exigir coincidência exata com a camada municipal independente,
não executar --apply: será necessário escolher uma referência única e revisar
os resíduos. O importador exige `--accept-reviewed-topology` para deixar
explícita a aceitação do saneamento e dessa diferença entre fontes.

## Resultado dos testes

- Cinco Polygon válidos, cada um com um anel externo, sem buracos ou áreas
  separadas após saneamento. Nenhum MultiPolygon foi achatado ou descartado.
- Dez pares de regiões: todas as interseções com área igual a zero.
- União das regiões = união das 32 subprefeituras saneadas: zero lacunas/excessos.
- `Backend.getRegions` real carregou os cinco documentos via banco em memória.
- 32 pontos internos derivados (um por subprefeitura) corresponderam à zona oficial.
- Cinco conversões boundary/GeoJSON preservaram exatamente as coordenadas.
- Ponto externo de controle foi rejeitado.
- Plano de importação: criação, repetição idêntica, duplicidade sob outro ID,
  conflito no mesmo ID e região antiga `sao-paulo` (cinco verificações).
- Validação offline do importador e ESLint dos scripts.

| ID | Vértices | Tamanho estimado de armazenamento Firestore |
|---|---|---|
| zona-norte | 5.799 | 388.664 bytes |
| zona-sul | 9.708 | 650.563 bytes |
| zona-leste | 6.572 | 440.455 bytes |
| zona-oeste | 3.306 | 221.633 bytes |
| zona-central | 1.957 | 131.248 bytes |

Todos abaixo de 1 MiB (1.048.576 bytes). Cálculo inclui mapas, nomes de campos,
coordenadas e nome do documento; índices são separados. O backend já prevê
isenção de índices para `regions.boundary` em `firestore.indexes.json`.
Conferir a implantação dessa isenção antes de importar. Não alteramos índices.

## Ambiguidade nas divisas permanece no código atual

Zero sobreposição de área não significa autoria territorial única para pontos
na linha da divisa. O backend inclui as bordas e exige exatamente uma região.
O teste real reproduziu três correspondências no encontro de Sul, Leste e Centro.
Publicações exatamente na divisa continuam sujeitas a rejeição. Não se alterou
o backend para desempatar nem se deslocaram limites para mascarar isso.
Qualquer desempate funcional exige decisão, alteração e deploy separados.

## Usar somente o novo importador

O dataset RMSP permanece intacto como referência, mas o antigo importador
`import-rmsp.cjs` agora recusa operações remotas. O novo importador não lê
arquivos da RMSP: usa exclusivamente esta pasta. O helper compartilhado
`rmsp-import-plan.cjs` é uma função pura de conflitos, sem leitura de dataset,
credenciais ou acesso a serviços.

Na raiz APS, com Node >=22 e dependências existentes do backend:

```bash
# Offline, sem credenciais nem Firebase:
node backend/scripts/import-sp-zones.cjs
```

Após autorização para leitura remota, configurar Application Default Credentials
de uma conta autorizada ou GOOGLE_APPLICATION_CREDENTIALS apontando a um arquivo
seguro fora do repositório. Não expor credenciais no terminal/documentação.

```bash
# Somente leitura remota:
node backend/scripts/import-sp-zones.cjs --check
```

SOMENTE após autorização explícita do usuário e revisão dos resultados:

```bash
node backend/scripts/import-sp-zones.cjs --apply \
  --confirm-project=monisystem-f6d63 --accept-reviewed-topology
```

A transação cria apenas ausentes e ignora documentos exatamente iguais.
Duplicidades e conflitos abortam tudo, sem sobrescrever ou excluir. Qualquer
região extra (incluindo municípios da RMSP ou demos) também aborta: sua eventual
remoção e a migração de referências em reports/preferences exigem plano e
autorização separados. A execução --check não grava documentos. Nenhum desses
comandos remotos foi executado nesta entrega.

Depois de uma importação autorizada, repetir --check e recarregar categorias
e regiões no aplicativo autenticado. Só os dados não exigem novo APK ou deploy
se a API hospedada já executa o contrato atual. Desempenho em Render/aparelho
e escrita remota não foram homologados aqui.

## Reproduzir e revisar os artefatos

As fontes nativas estão incluídas e seus hashes estão no manifesto. Para obter
uma versão nova, repetir as consultas WFS documentadas em provenance.json,
verificar a completude (32 subprefeituras e um município) e revisar a nova versão.

```bash
npm install --prefix /tmp/monisystem-geo-tools --ignore-scripts \
  mapshaper@0.7.101 @turf/turf@7.4.0
NODE_PATH=/tmp/monisystem-geo-tools/node_modules \
  node backend/scripts/prepare-sp-zones.cjs
NODE_PATH=/tmp/monisystem-geo-tools/node_modules \
  node backend/scripts/test-sp-zones.cjs
# Somente depois de revisar testes, diferenças e composição:
node backend/scripts/seal-sp-zones.cjs
node backend/scripts/import-sp-zones.cjs
```

O manifesto não autoriza importação; apenas registra hashes e proveniência.
Revisar nova geometria antes de selar. O comando de teste escreve somente
`backend-test.json` localmente. Evidências: validation.json e backend-test.json.
