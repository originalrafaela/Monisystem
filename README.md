# Monisystem

Aplicativo acadêmico para compartilhamento de informações ambientais urbanas:
trânsito, acidentes, alagamentos, inundações, quedas de árvores e infraestrutura.

## Estado atual

Implementação Expo SDK 55/React Native/TypeScript com fluxos nativos de login
Google, câmera, GPS, publicação, feed de 5 km, perfil e preferências. A arquitetura
alvo usa Firebase Authentication/Firestore Spark, bucket privado Supabase Storage
Free e API Node.js no Render Free. Migração e resultados em
[infraestrutura gratuita](docs/free-infrastructure.md) e [QA](qa/migration.md).
Configuração ausente bloqueia o fluxo real; demonstração exige seleção explícita.

A migração passou em TypeScript, ESLint e 63 testes rápidos com Node 22.23.0.
A integração Node HTTP com Auth/Firestore emulados e Storage privado simulado
passou em 14 subcenários. Resultados anteriores constam nos relatórios históricos.
Esses resultados não homologam o Android real: faltam configuração Firebase/OAuth,
development build, dispositivo e teste completo incluindo reabertura. A triagem dos audits também permanece pendente.

Consulte [validação QA](qa/continuous.md), [backend](docs/backend-validation.md)
e [configuração Android](docs/mobile-configuration.md).

Repositório oficial: https://github.com/originalrafaela/Monisystem

## Instalação

Requisitos: Node.js 22 LTS via NVM, npm, Git e, para build Android, Android SDK e
JDK compatível com o Gradle gerado pelo Expo. O arquivo `.nvmrc` seleciona Node 22.

```bash
nvm install
nvm use
npm ci
npm run check:structure
npm run check
npx expo install --check
```

O `package-lock.json` já foi gerado pela instalação e está consistente com as
dependências raiz. Use `npm ci` para instalações reproduzíveis; revise e versione
o lockfile junto com futuras alterações de dependências.

## Execução

```bash
npm start
```

Para compilar e instalar o development build em um emulador iniciado:

```bash
npm run android
```

Após instalado, o desenvolvimento pode usar `npx expo start --dev-client`.
O projeto usa Expo Router com entrada `expo-router/entry` e rotas em `src/app`.
O identificador Android provisório é `com.monisystem.app`; confirme sua titularidade
antes de registrar OAuth/Firebase ou distribuir o aplicativo.

No Windows, use Node 22 LTS, JDK 17 para o build Android e Android Studio
com SDK Platform 36, Platform-Tools, Build-Tools e Android Emulator. Em
**Device Manager**, crie e inicie um AVD com imagem **Google Play**. Confirme
com `adb devices` que ele está pronto. Em PowerShell, rode
`Copy-Item .env.example .env.local` e ajuste o endpoint se necessário.
Coloque na raiz o `google-services.json` do aplicativo Android do Firebase.
Rode `npm run android` para compilar e instalar. Use o development build
para validar Google, câmera e GPS.
Se o login Google falhar, confira o certificado usado pelo build com
`cd android`, `./gradlew.bat signingReport` e `cd ..`. No Firebase Console,
abra **Configurações do projeto → Seus aplicativos → com.monisystem.app** e
compare SHA-1 e SHA-256 com a variante instalada. Ative o provedor Google
em **Authentication → Sign-in method**, baixe novamente o JSON se editar o
cadastro e recompile. Use na variável `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
o cliente OAuth do tipo Web do mesmo projeto.

Se o botão **Publicar** estiver desativado por falta de categorias, toque em
**Recarregar categorias**. Se elas continuarem indisponíveis, a API precisa
retornar o catálogo oficial do Firestore. Após uma falha de rede durante o
envio, use **Confirmar envio anterior** na mesma tela para reutilizar a
publicação pendente.

Para homologar, entre com Google, autorize câmera e GPS, tire uma foto,
selecione categoria e confirme as coordenadas de um ponto coberto pelo catálogo.
Publique, vá ao feed com GPS a até 5 km do ponto, abra a ocorrência e confira
a foto. No Firestore, verifique o documento em `reports` e seu vínculo com
`incidents`. Reabra o aplicativo e confirme a sessão e o relato antes de
testar o logout.

### Ambiente Linux da preparação

Para selecionar as instalações existentes somente na sessão atual:

```bash
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
nvm use
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
```

Somente Node 26.13.0 foi localizado nesta sessão. Instalar Node 22 via NVM depende
de rede; não houve alteração global. Há JBR/Java 25 em
`/opt/android-studio/jbr`, mas o build ainda precisa validar a compatibilidade.
Recomenda-se disponibilizar JDK 17 para o toolchain Android do SDK 55, selecionado
por `JAVA_HOME` na sessão; não substituir o Java global.

## Arquitetura

- `src/app`: rotas e telas dos fluxos mobile.
- `src/components`: componentes reutilizáveis.
- `src/domain`: entidades independentes de Firebase.
- `src/types`: paginação e resultado de serviços.
- `src/services`: interfaces e adaptadores Firebase/Google nativos.
- `src/config`: políticas compartilhadas.
- `scripts`: verificações locais sem dependências externas.
- `docs`: arquitetura, dados, validação e decisões técnicas.

Detalhes em [arquitetura](docs/architecture.md), [modelo de dados](docs/data-model.md)
e [decisão inicial](docs/adr/0001-application-foundation.md).

## Firebase e segurança

Análise de dependências e plano de correção em [segurança](docs/security.md).

SDKs Firebase/Google e backend estão implementados. A API Node verifica tokens
Firebase e acessa fotos privadas no Supabase pelo servidor. Não implantar Firebase
Storage ou Cloud Functions nesta arquitetura. Nenhum deploy Render ou bucket
Supabase foi criado por esta entrega. Configuração OAuth, catálogos e URLs reais
continuam pendentes. Os fluxos usam os contratos
de `src/services/contracts.ts`; notificações push e limpeza remota automática
ainda não foram configuradas.

Não versionar segredos, arquivos de contas de serviço, tokens, configurações locais,
caches ou artefatos internos de ferramentas. O `.gitignore` contém as exclusões.
Variáveis `EXPO_PUBLIC_*` são incorporadas ao aplicativo e não podem conter segredos.
A ausência de segredos deve ser revisada também nos arquivos preparados para commit.

## Versionamento

O histórico remoto foi inspecionado e preservado em clone separado. A integração
usa seleção explícita de arquivos, revisão do staging e verificação de padrões
sensíveis antes de commit e push. Arquivos internos, ambientes e credenciais ficam
fora do versionamento. A publicação dos fontes não representa aprovação funcional
do MVP Android.

Eventual declaração acadêmica de uso de IA deve seguir o regulamento da instituição.
