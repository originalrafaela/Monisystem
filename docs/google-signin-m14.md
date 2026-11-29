# Google Sign-In no M14 — verificação de 10/11/2026

## Evidência obtida do aparelho

Dispositivo ADB: Samsung SM_M146B. O APK foi copiado por `adb pull` do caminho
retornado por `pm path com.monisystem.app`, sem modificar o aplicativo.

- Pacote extraído do manifesto: `com.monisystem.app`.
- Versão: `0.1.0`, versionCode `1`.
- Certificado: `CN=Android Debug, OU=Android, O=Unknown, L=Unknown, ST=Unknown, C=US`.
- SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`.
- SHA-256: `FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C`.
- SHA-256 do arquivo APK (não confundir com certificado):
  `093a5c565a86048deb12dc37e6c85706c270ea8cbe8d2bb4b8537ba09c62d0dc`.
- O arquivo instalado e `android/app/build/outputs/apk/debug/app-debug.apk`
  têm o mesmo hash de arquivo.

Recursos nativos do APK instalado:

- Projeto: `monisystem-f6d63`.
- Firebase Android app: `1:529331381672:android:89bb0e95f7fdbff9c5299d`.
- `default_web_client_id`:
  `529331381672-65c66tkprt63nnpoc31iermbqkrb4i8l.apps.googleusercontent.com`.

O Web Client ID coincide com o cliente OAuth tipo 3 do JSON e com a variável
local EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. Não foi alterado. Como o APK é de
desenvolvimento, o valor JS efetivamente servido pelo Metro também deve ser
preservado e conferido na reprodução; recurso nativo não prova o conteúdo de
uma sessão Metro externa.

## Incompatibilidade identificada e limite da conclusão

O cliente OAuth Android tipo 1 em `google-services.json` tem pacote correto,
mas SHA-1 `C7:F1:EF:EE:C6:D6:FE:29:0B:82:6C:44:7E:32:79:F2:F1:0A:23:B0`.
Ele não corresponde ao certificado do aplicativo efetivamente instalado.
O usuário reproduziu código 10 na etapa Google, antes da autenticação Firebase.

A divergência entre o aplicativo instalado e o cliente Android do arquivo de
configuração está comprovada. A ausência do certificado instalado no cadastro
remoto atual ainda não foi comprovada: `firebase apps:list ANDROID --project
monisystem-f6d63 --json` falhou por falta de autenticação. Architect confirmou
não ter evidência remota adicional. Não foi realizado login de CLI nem alteração
de configuração remota. O JSON local pode estar desatualizado.

## Correção exata a autorizar após a conferência remota

1. Em Firebase > Configurações do projeto > Seus apps, selecionar o aplicativo
   Android acima e conferir os fingerprints cadastrados.
2. Se ausentes, adicionar o SHA-1 e SHA-256 do APK instalado listados acima,
   preservando certificados existentes. Não substituir pelo certificado de
   outro APK nem trocar a chave de assinatura local.
3. No Google Cloud do mesmo projeto, conferir um cliente OAuth Android para o
   par `com.monisystem.app` + SHA-1 `5E:8F:...:F6:25`. A criação/ajuste desse
   cadastro exige autorização remota; não duplicar um cliente já existente.
4. Preservar o cliente OAuth Web tipo 3 e seu ID. Não colocar o ID Android no
   parâmetro `GoogleSignin.configure({ webClientId })`.
5. Se o par já estiver cadastrado remotamente, não criar outra credencial:
   conferir o Web Client ID efetivamente carregado pelo Metro, o projeto do
   cliente e o estado do cliente OAuth antes de concluir a causa.

Não editar o certificate_hash manualmente no JSON: isso não cadastra o
certificado no servidor Google.

## JSON e novo APK

Depois da alteração autorizada, baixar novamente o google-services.json oficial
do mesmo aplicativo Firebase e comparar pacote, projeto e cliente Web. Coordenar
com Architect sua substituição e a sincronização com o projeto Android.

Cadastrar a assinatura correta é uma correção remota: um APK novo com a mesma
assinatura e Web Client ID não resolve sozinho o cadastro incorreto. O APK já
instalado pode ser retestado após a correção remota e sua propagação. Gerar novo
APK se houver mudança de configuração nativa/recursos ou para distribuir a
configuração atualizada; não afirmar que rebuild é obrigatório apenas pela
adição do fingerprint remoto. Manter a mesma chave ao atualizar o app.

## Reteste objetivo

1. Registrar o par pacote/certificado e o cliente Web confirmados remotamente,
   sem exportar tokens, chaves ou dados pessoais.
2. Reabrir o aplicativo e, no development build, iniciar o Metro com o ambiente
   esperado; conferir que EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID continua sendo o
   cliente Web acima. Não limpar dados nem desinstalar como primeira medida.
3. Tocar em entrar com Google e escolher a conta manualmente no Samsung.
4. Confirmar ausência do código 10, conclusão da autenticação Firebase e da
   operação ensureSession na API; registrar apenas etapa/resultado sanitizados.
5. Fechar/reabrir para validar restauração da sessão; sair e entrar novamente.
6. Se falhar, registrar etapa e código sanitizados. Erro posterior na API deve
   ser investigado separadamente, sem mudar o OAuth por tentativa.

## Código e testes locais

`native-driver.ts` já distingue Google e Firebase; `login-error.ts` traduz código
10 sem expor mensagens arbitrárias do provedor. A suíte `node qa/login.test.cjs`
foi reexecutada: 7 passaram, 0 falhas. Não foi necessária alteração do tratamento
de erros nem do build. O teste físico de sucesso permanece pendente da correção
remota autorizada ou da verificação de que o par já está cadastrado.

Referências oficiais:
- https://react-native-google-signin.github.io/docs/troubleshooting
- https://firebase.google.com/docs/auth/android/google-signin
