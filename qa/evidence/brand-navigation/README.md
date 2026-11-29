# Revalidação QA — marca clicável no Android

Entrega local em src/, sem commit/push. Não depende de preview/.

Implementação consolidada com Architect: um único cabeçalho compartilhado no Tabs nativo. BrandHomeLink contém imagem e nome MoniSystem na mesma área de toque acessível. A navegação usa router.navigate('/ocorrencias'), sem ação quando o pathname já é /ocorrencias. backBehavior="history" mantém o histórico das abas para Voltar. O MobileProvider permanece acima do navigator, sem operações de autenticação disparadas pelo botão. Cabeçalho oculto no login e sem sessão/durante carga. Screen deixa o inset superior a cargo do cabeçalho nativo nas telas autenticadas.

Arquivos de implementação: src/app/_layout.tsx, src/components/BrandHomeLink.tsx (novo), src/components/Screen.tsx. BrandLogo.tsx foi inspecionado e preservado para o logo grande do login. qa/header.test.cjs foi adaptado na consolidação; qa/brand-navigation.test.cjs foi acrescentado para testar as cinco origens e histórico usando o TabRouter real.

Validação executada:
- npm run typecheck: aprovado.
- npm run lint: aprovado.
- node qa/header.test.cjs: 4 testes aprovados.
- node qa/brand-navigation.test.cjs: 7 testes aprovados.
- node qa/screens.test.cjs: 21 testes aprovados.
- node qa/regressions.test.cjs: 3 testes aprovados.

Os testes carregam componentes reais de src/ com portas de sessão/host/routing, além do TabRouter real. Não são um teste de toque/renderização em emulador. Revalidação manual Android pendente: logar, abrir Perfil/Histórico/Preferências/Publicar/Detalhes, tocar nome e imagem, verificar retorno ao feed, tocar repetidamente no feed, usar Voltar, conferir sessão e safe area. Não usar a prévia web como evidência Android.

Snapshot em source-sha256.json. Nenhuma alteração realizada por esta entrega em backend, Firebase, credenciais, Gradle, configuração de produção ou preview/.

## Encaminhamento ao QA

Enviado ao agente conectado “QA e Segurança” pela skill maestri, com os caminhos do relatório e snapshot. O QA confirmou os seis hashes do snapshot, mas sua sessão atingiu o limite de uso antes de concluir a revalidação. Não há aprovação final do QA nem evidência de toque/renderização em Android nesta entrega. Após a interrupção, os seis hashes foram conferidos novamente e permanecem iguais ao snapshot enviado.
