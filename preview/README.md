# Prévia visual local do Monisystem

Ambiente independente para revisão visual e QA. O produto continua exclusivamente Android. Não utiliza Expo, credenciais, Firebase, Google Sign-In, Supabase, Render ou serviços de produção.

## Executar no Debian

Requer Node.js 22.13 ou superior e npm. No computador utilizado nesta entrega, se `npm` não estiver no PATH:

```bash
export PATH="/home/original0x100/.nvm/versions/node/v26.13.0/bin:$PATH"
```

A partir do diretório APS:

```bash
cd preview
npm ci --cache .cache/npm
npm run dev
```

Em outro terminal:

```bash
firefox http://127.0.0.1:4173
```

Use Ctrl+C no terminal do servidor para encerrar. O servidor recusa host diferente de `127.0.0.1`, inclusive por argumento de linha de comando. Não há comando de deploy. Não inicie o Expo para esta prévia.

## Telas e simulações

A organização segue `APS-funcionamento.png`: cabeçalho Monisystem com Perfil, Histórico e Preferências; ações Publicar ocorrência e Filtros acima do feed; cartões com acesso a detalhes. O fundo escuro do desenho é uma referência de estrutura: a prévia conserva branco, grafite, amarelo e vermelho.

No login, “Entrar com Google (simulado)” abre o feed. As categorias aparecem ao abrir Filtros; somente “Aplicar filtros” atualiza os resultados. A seleção permite múltiplas categorias. Limpar seleção e aplicar restaura todas; Cancelar descarta a edição.

Publicação tem nome, imagem fictícia, categoria, descrição e localização automática após permissão simulada. “Agora não” bloqueia o envio até permitir a localização. Nenhuma permissão real é solicitada. Publicações ficam em memória e aparecem no feed, no histórico de Centro e no perfil da conta fictícia que publicou.

“Minhas publicações” seleciona todos os relatos da conta simulada pela autoria e pelo instante de criação nos últimos **14 dias**, ordenados do mais recente para o mais antigo. Inclui o limite exato da janela; exclui datas futuras, registros antigos e de outras pessoas. Os controles “Conta com publicações” e “Conta sem publicações” demonstram autoria e estado vazio. Cada publicação abre seus próprios detalhes. O período é uma janela móvel de 14 × 24 horas, sem limite de quantidade.

Histórico e preferências continuam disponíveis no cabeçalho. Recarregar descarta publicações e preferências. Câmera, GPS, login e notificações são simulados. Novas publicações usam Centro como região fictícia. Paginação real, distância, agrupamento, retenção física e autenticação não são validados. Nenhuma mudança de backend é necessária para esta demonstração.

## Reutilização visual

`sources.json` identifica os arquivos copiados do aplicativo. As cópias ficam exclusivamente em `preview/`, sem importações para fora desse diretório. Tema, botões, cartões, logo e estrutura das telas derivam da interface atual. React Native Web renderiza os componentes no navegador. Fontes, controles e rolagem podem diferir do Android. Alterações futuras do aplicativo não se propagam automaticamente às cópias.

`src/components/MobileProvider.tsx` é uma implementação exclusivamente fictícia. `src/adapters/router.tsx` substitui a navegação nativa por navegação com hash. `Screen.tsx` usa o contêiner de navegador. O layout da prévia reproduz o cabeçalho e as ações do desenho, com um aviso discreto de simulação. A política CSP impede conexões externas e o Vite restringe o acesso a arquivos ao diretório da prévia. Não há leitura de `.env` da raiz.

## Verificação

```bash
npm run build
npm test
```

`npm test` verifica hashes dos arquivos originais registrados antes da implementação e ausência de importações de integrações ou chamadas de rede no código da prévia. `baseline.json` contém apenas caminhos e hashes, sem conteúdo de arquivos.

Para repetir o teste de navegador, instale o Firefox de teste exclusivamente no cache da prévia:

```bash
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/browsers" npx playwright install firefox
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/browsers" npx playwright test
```

O teste cobre login, filtros com aplicação explícita, feed, detalhes, publicação, permissão negada e concedida, perfil por autoria, estado vazio, viewport estreito, descarte ao recarregar, erros de JavaScript e solicitações externas. O teste da função pura inclui 126 registros válidos, a fronteira exata de 14 dias, outros autores e datas futuras. As evidências ficam em `test-results/`. A instalação do navegador pode exigir bibliotecas de sistema; esta implementação não instala pacotes Debian.

Para servir uma compilação local, após `npm run build`:

```bash
npm run serve
```

Nenhum commit, push, deploy ou alteração do aplicativo principal faz parte desta entrega.

Resultados da entrega em `QA.md`; inventário em `FILES.md`.
