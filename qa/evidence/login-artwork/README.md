# Login Android — download.png

## Alterações

- `src/app/index.tsx`: ilustração exclusiva de boas-vindas substitui BrandLogo nesta tela. Nome/tagline agrupados com gap de 8 dp; removido título promocional redundante; ação Google antes do texto secundário. Corpo da função de autenticação preservado.
- `src/components/LoginArtwork.tsx` (novo): usa `../../download.png`, resizeMode contain, dimensões intrínsecas resolvidas pelo React Native e tamanho calculado pela janela, escala de fonte e safe insets. Não usa a ilustração como logo de outras telas.
- `src/components/login-artwork-layout.ts` (novo): escala proporcional limitada ao espaço horizontal e a até 30% da altura útil (máximo 240 dp); reserva mais espaço para conteúdo quando a fonte aumenta. Nenhum corte ou deformação da imagem original.
- `src/components/Screen.tsx`: opção compact aplicada somente no login (gap 12, topo 12, base 16 dp). Safe area inferior incluída nas telas sem cabeçalho; o login tem a barra de abas oculta, portanto precisa desse inset. Rolagem continua disponível para janelas pequenas, fontes grandes, erros ou conteúdo adicional.
- `logo-aps.png`: restaurada na raiz. Estava ausente e impedia a exportação de BrandHomeLink. Restaurada da cópia preservada em preview/logo-aps.png, cujo SHA256 coincide com o original registrado em preview/baseline.json. Não foi redesenhada nem substituída por download.png.
- `qa/screen-harness.cjs`: porta do novo componente para os testes existentes.
- `qa/login-artwork.test.cjs` (novo): componente real, restrições de proporção, prioridade da ação e estado vazio do histórico.

## Imagem utilizada

Arquivo encontrado em `APS/download.png`, PNG RGBA 1254 × 1254 px, utilizado sem edição dos bytes. A ilustração é do login; `BrandLogo`, `BrandHomeLink`, ícone do aplicativo e demais usos da marca foram preservados.

## Revisão das outras telas

Feed e Histórico mantêm os estilos fluidos compartilhados, seus estados vazios e os controles atuais. Os testes existentes verificam abertura/fechamento dos filtros, preservação da seleção e consulta aos catálogos. O navigator autenticado continua com Feed, Histórico, Publicar e Perfil. Perfil, navigator e telas de Feed/Histórico não foram modificados nesta entrega; seus hashes foram comparados com o baseline desta execução.

## Validação

- `npm run check`: TypeScript e ESLint aprovados.
- `bash qa/run-fast.sh`: aprovado, 102 testes em 13 grupos, incluindo unitários locais do backend, serviços, telas, filtros, vazios, transporte, login e navegação. Não executa os emuladores Firebase nem acessa serviços reais.
- `node qa/login-artwork.test.cjs`: 3 testes aprovados. Geometria/props de imagem verificadas em 40 combinações: 240×320, 320×568, 360×640, 384×856, 412×915, 600×960, 800×1280 e 640×360 dp, com fontes em 1×, 1,1×, 1,3×, 2× e 3×. Também verifica proporção de imagens não quadradas para evitar dependência do formato atual.
- Exportação Android Hermes aprovada com `EXPO_NO_DOTENV=1 EXPO_OFFLINE=1 node node_modules/expo/bin/cli export --platform android --output-dir /tmp/monisystem-login-artwork-android`. Falha inicial por ausência de logo-aps.png foi resolvida pela restauração exata do asset oficial.

Logs neste diretório e matriz em dimensions.json. Verificações geométricas/props e exportação não representam teste de renderização ou toque no Android. **Não houve instalação nem validação física no Samsung Galaxy M14 nesta entrega.** O cenário 384×856 dp / fonte 1,1× usa as dimensões aproximadas anteriormente lidas nesse aparelho. Revalidar fisicamente imagem, botão Google, mensagens de erro e safe areas no novo build.

## APK e escopo

Para o aplicativo instalado por APK, gerar e instalar um novo APK com o bundle e os assets atualizados. Em development build usando Metro, recarregar o bundle é suficiente para conferir estas alterações. Não é necessário prebuild, limpeza do Android ou mudança nativa. Nenhum APK foi gerado por esta tarefa; o artefato em /tmp é um bundle Hermes de verificação.

Sem alterações em Firebase, OAuth, Render, contratos, regras, credenciais, configurações de produção ou dependências. Não houve commit, push ou edição de preview/. O asset recuperado da prévia é a cópia binária exata da logo original, não uma implementação web.
