# UX/UI e responsividade — Android real

Estado: implementação e verificações locais concluídas; **aprovação visual pendente no Samsung Galaxy M14**. As alterações pertencem a src/, sem uso de preview/ e sem conversão para web.

## Auditoria por tela

| Tela | Problema identificado no código | Ajuste |
|---|---|---|
| Login | Logo podia ocupar 260 dp além do padding; título promocional grande competia com a marca | Logo limitado pela largura e altura; marca/tagline centralizadas; texto promocional com hierarquia menor |
| Feed | Categorias e regiões sempre ocupavam a primeira dobra; Publicar ficava depois de toda a lista | Publicar e Filtros no topo; painel recolhível, resumo da seleção e ação Limpar; critérios da consulta preservados |
| Filtros | Botões de nomes longos sem limite de largura | Botões com maxWidth 100%, flexShrink, texto em múltiplas linhas; linhas com wrap e estado expandido acessível |
| Publicação | Campos e fotos sem regras compartilhadas de largura; ajuste de altura do teclado duplicava adjustResize nativo | Campos limitados ao contêiner, imagem proporcional, etapas numeradas e scroll com tratamento de teclado |
| Detalhes | Títulos, descrições e fotos dependiam de estilos sem restrições explícitas | Tipografia, cartões e fotos compartilhados agora limitam largura e crescem verticalmente |
| Perfil | Cartões aninhados somavam dois paddings de 20 dp de cada lado | Cartão externo de 16 dp, interno de 12 dp; texto e botões flexíveis |
| Histórico | Título longo, filtros e relatos usavam as mesmas restrições frágeis | Reutiliza novos estilos de texto, cartões, botões, fotos e scroll |
| Preferências | Texto de notificações disputava largura com o Switch e podia isolá-lo em outra linha | Texto flexível e alvo mínimo de 48 dp no controle; filtros de interesse e prioridades com wrap |
| Câmera modal | Preview com minHeight 200/flex podia comprimir controles em alturas menores | Preview proporcional e limitado; conteúdo completo rolável dentro de safe area |

## Componentes e áreas seguras

- Screen mede a janela em dp com useWindowDimensions; margens de 12/16/24 dp, gap de 16/20 dp e coluna com limite de 640 dp. A largura é fluida e as mudanças de janela são refletidas pelo hook; não depende de identificar modelo de aparelho.
- SafeAreaView aplica insets laterais e o inset superior da entrada; o navigator continua responsável pelo topo das telas autenticadas e pela área inferior das abas. O modal da câmera aplica suas próprias áreas seguras.
- AndroidManifest existente já usa adjustResize. Removido KeyboardAvoidingView com behavior height no Android para evitar um segundo redimensionamento. O ScrollView mantém toques dos botões com teclado aberto e permite dispensá-lo arrastando; abas se ocultam ao digitar. A interação real com diferentes teclados ainda deve ser verificada no dispositivo.
- Cabeçalho e barra de abas têm altura baseada na escala de fonte e nos insets reais. Ícones decorativos não escalam como texto; os rótulos continuam usando a escala de acessibilidade. O rótulo curto Feed reduz a pressão na primeira aba. Nome/logo continuam clicáveis e preservam navegação/histórico.
- Botões têm mínimo de 48 × 48 dp, texto multilinha e limites de largura. Textos de conteúdo não desativam a escala de fonte do sistema. A marca do cabeçalho mantém uma linha e pode elidir em condições extremas, conservando o nome completo no rótulo de acessibilidade.

## Dimensões exercitadas

Ensaios de geometria em dp: 240×320, 280×653, 320×568, 360×640, 360×800, 384×854, 393×852, 412×915, 430×932, 540×720, 600×960, 800×1280, 640×360, 844×390 e 360×340 (janela reduzida como no teclado). Cada dimensão foi exercitada com fontes em 1×, 1,3×, 2× e 3×; mais o cenário 384×856 com fonte 1,1×. Total: **61 cenários**.

O teste compila as fontes do Yoga que já acompanham o React Native instalado e aplica as métricas de margem, cartões, botões e tipografia do código real a uma árvore representativa com títulos longos, linha de botões, texto longo, cartão aninhado, imagem e formulário. Não há dependência instalada. A medição de texto é sintética: não reproduz shaping de fontes Android, teclado nativo nem renderiza todas as telas. Todos os cenários passaram sem transbordamento horizontal dessa árvore e com botões de pelo menos 48 dp. Estes resultados NÃO equivalem a screenshots ou aprovação visual.

O M14 conectado foi consultado somente para leitura: 1080×2408 px, 450 dpi, fontScale 1,1. Isso equivale a aproximadamente 384×856,18 dp de display, antes dos insets e do teclado. Nenhuma configuração do telefone foi modificada e nenhum APK atualizado foi instalado. Metadados em m14-display.json.

O emulador foi aberto pelo portal, mas não permaneceu inicializado; o portal informou Device isn't booted e /dev/kvm está ausente. Sem evidência visual nativa nova nesta entrega. O aplicativo continua com sua configuração de orientação original; os casos horizontais verificam restrições geométricas de janelas, não habilitam rotação.

## Verificações e reprodução

Com Node 22.13+ no PATH, na raiz APS:

```bash
npm run typecheck
npm run lint
node qa/responsive.test.cjs
node --test qa/screens.test.cjs qa/header.test.cjs qa/brand-navigation.test.cjs qa/regressions.test.cjs qa/login.test.cjs qa/location.test.cjs qa/startup.test.cjs src/components/__tests__/publication.test.cjs
EXPO_NO_DOTENV=1 EXPO_OFFLINE=1 node node_modules/expo/bin/cli export --platform android --output-dir /tmp/monisystem-responsive-android
```

O teste de geometria usa g++ com suporte a C++20, já disponível no ambiente da entrega, e compila somente em /tmp. Logs e matriz JSON estão neste diretório. A exportação Android gera bundle Hermes; não é um APK instalado nem prova de renderização. A exportação desativa leitura de dotenv e não acessa serviços de produção.

TypeScript e lint passaram. As oito suítes de frontend e os dois testes de responsividade passaram. A exportação Android passou. app.json, package.json e package-lock.json permanecem iguais ao baseline; backend, Firebase, autenticação e regras de negócio não foram editados. Não houve commit ou push.

## Revalidação obrigatória no Galaxy M14

Instalar o build revisado pelo fluxo habitual do projeto. Verificar login; cabeçalho; feed com e sem resultados; painel de categorias/regiões; detalhes com título e descrição longos; perfil com publicações; histórico; preferências; câmera e mensagens de permissão. Na publicação, focar nome, descrição e coordenadas, usar teclado aberto, rolar até Publicar e voltar. Repetir com fontes ampliadas e navegação Android por gestos e por botões. Confirmar que status bar, teclado e navegação não encobrem conteúdo e que os alvos continuam acessíveis. Não marcar responsividade como aprovada até concluir esse reteste físico.

## Arquivos de implementação modificados

- `src/app/perfil.tsx`
- `src/app/ocorrencias.tsx`
- `src/app/_layout.tsx`
- `src/app/index.tsx`
- `src/app/publicar.tsx`
- `src/app/preferencias.tsx`
- `src/components/BrandLogo.tsx`
- `src/components/Button.tsx`
- `src/components/ReportPhoto.tsx`
- `src/components/NativeCamera.tsx`
- `src/components/Screen.tsx`
- `src/components/BrandHomeLink.tsx`
- `src/components/theme.ts`
- `src/components/layout-metrics.ts`

Testes: qa/screens.test.cjs, qa/header.test.cjs, qa/brand-navigation.test.cjs; novos qa/responsive.test.cjs e qa/responsive-yoga.cpp. Hashes finais em source-sha256.json.
