# Revalidação QA/Security — UX/UI Android

Parecer: verificações automatizadas aprovadas; responsividade visual NÃO APROVADA, pendente de reteste físico com APK atualizado. Nenhum componente foi editado nesta revalidação. Sem commit, push ou deploy.

## Executado nesta revalidação

- Lidos README.md, source-sha256.json, geometry-matrix.json e m14-display.json deste diretório.
- Conferidos os 14 hashes de implementação: todos coincidem com o snapshot.
- npm run check: TypeScript e ESLint aprovados.
- node qa/responsive.test.cjs: 2 testes aprovados; compilação Yoga e 61 cenários com texto sintético, sem overflow horizontal na árvore representativa e alvos de pelo menos 48 dp. O teste regenera geometry-matrix.json.
- Oito suítes aprovadas: screens, header, brand-navigation, regressions, login, location, startup e publication.
- Exportação Android offline e sem dotenv aprovada em /tmp/monisystem-responsive-qa-retest, com bundle Hermes entry-a2469d3f953b82a2a985375ec72f2bd1.hbc. Não é um APK instalado.

## Inspeção e limites

Revisados Screen, layout-metrics, theme, Button, BrandLogo, BrandHomeLink, ReportPhoto, NativeCamera, layout de abas, feed, publicação e preferências. Confirmados no código: largura fluida, limites e wrap, scroll, mínimo de botão 48 dp, fonte escalável de conteúdo, cabeçalho e abas dimensionados por fonte/insets, filtros recolhíveis e acesso a Publicar acima da lista. Manifest existente contém adjustResize. Nenhum defeito confirmado na inspeção ou nos testes executados.

before-sha256.json confirma app.json, package.json, package-lock.json e MobileProvider preservados, além dos arquivos de frontend não alterados registrados. Esse baseline não inclui Backend/Firebase/regras; a declaração de que esses subsistemas ficaram intactos não é comprovada por esse inventário isoladamente. Não foi atribuído a esta entrega qualquer diff de baselines antigos.

M14: metadados fornecidos indicam 1080×2408 px, 450 dpi e fontScale 1,1, aproximadamente 384×856 dp antes dos insets. Não foi feita nova consulta ou interação com o telefone nesta revalidação. Nenhum APK atualizado foi instalado ou inspecionado visualmente. Yoga usa texto sintético e árvore representativa; não valida shaping Android, teclado, câmera real, safe areas reais ou todas as telas renderizadas.

## Reteste físico obrigatório

No Galaxy M14 com o APK atualizado, verificar login, feed vazio/com resultados, categorias/regiões recolhidas e expandidas, detalhes com textos longos, perfil com publicações, histórico, preferências e câmera/permissões. Na publicação, focar nome, descrição, latitude e longitude com teclado aberto, rolar até a confirmação/Publicar e dispensar o teclado. Repetir com fontes ampliadas e navegação por gestos e por botões. Conferir cortes, sobreposição, safe areas, rolagem e alvos acessíveis. Revalidar toque separado no nome/logo pelas cinco origens, repetição no feed, Voltar e preservação da sessão.

## Comunicação

Tentado maestri ask "Frontend e Mobile" com os resultados e a pendência física. Retorno: No connection to 'Frontend e Mobile'. O CLI identifica este próprio terminal como Frontend e Mobile; o destinatário não está listado entre os agentes conectados. Mensagem não entregue.
