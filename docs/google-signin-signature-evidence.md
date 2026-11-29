# Evidência local de assinatura Google Sign-In — 2026-11-09

## Artefato efetivamente examinado

APK: `android/app/build/outputs/apk/debug/app-debug.apk`, no diretório
`/home/original0x100/Área de trabalho/APS`.

| Verificação local | Resultado |
| --- | --- |
| Data de modificação do APK | 07/11/2026 05:02:56, UTC−03 |
| Tamanho | 186.521.426 bytes |
| SHA-256 do arquivo APK | `093a5c565a86048deb12dc37e6c85706c270ea8cbe8d2bb4b8537ba09c62d0dc` |
| Pacote obtido por aapt | `com.monisystem.app` |
| Versão do APK | `versionCode=1`, `versionName=0.1.0` |
| Tipo | `application-debuggable` |
| Assinatura verificada por apksigner | Verificação concluída com saída 0 |
| SHA-1 do certificado do APK | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |
| SHA-256 do certificado do APK | `FAC61745DC0903786FB9EDE62A962B399F7348F0BB6F899B8332667591033B9C` |

Os hashes de arquivo e de certificado identificam objetos diferentes: o primeiro
identifica esse APK; o segundo identifica seu signatário. Nenhuma chave privada foi
lida ou modificada. O comando apksigner examinou apenas o certificado público.

## Comparação das configurações locais

`google-services.json` na raiz e `android/app/google-services.json` são idênticos
byte a byte. Ambos declaram pacote `com.monisystem.app` e o certificado OAuth
Android SHA-1:

`C7:F1:EF:EE:C6:D6:FE:29:0B:82:6C:44:7E:32:79:F2:F1:0A:23:B0`.

Esse SHA-1 difere do certificado do APK debug examinado. O Web Client ID efetivo
nas variáveis Expo locais foi comparado ao cliente OAuth web do JSON: **igual**.
O valor completo não é reproduzido neste relatório. Não houve modificação dos
arquivos de configuração, das variáveis, de certificados ou de credenciais.

O JSON local é um artefato exportado, não uma consulta ao console remoto atual.
Não é possível concluir que o console possui apenas o certificado nele listado,
nem que o APK instalado no M14 foi assinado pelo certificado deste APK local.
A divergência é uma hipótese concreta de incompatibilidade de assinatura/OAuth,
ainda não a causa confirmada da falha física.

## APK antigo e fonte atual

O APK disponível foi modificado em 07/11 e não demonstra a inclusão da correção de
cabeçalho ou do incremento funcional desenvolvido em 09/11. A inspeção ZIP não
localizou `assets/index.android.bundle` nem arquivos `.bundle`, `.hbc` ou
`.jsbundle` sob `assets/`. Trata-se de APK depurável, compatível com o fluxo de
development build que carrega JavaScript pelo Metro.

Assim, o hash do APK sozinho não identifica o JavaScript que o dispositivo pode
carregar. Um teste com esse APK deve registrar também o diretório e snapshot do
Metro e o endereço efetivamente acessado pelo development client. Uma exportação
Android de bundle não é um APK, e a existência do APK de 07/11 não comprova um
build autônomo atualizado. O novo candidato deve registrar hashes dos fontes e
do artefato resultante, além da configuração nativa efetiva usada no build.

## Evidência disponível do aparelho

O coordenador executou `adb devices -l` fora do sandbox nesta sessão e obteve lista
vazia. Esta auditoria usa essa evidência; não tentou instalar APK, alterar o aparelho
ou consultar configurações remotas. Não há nesta rodada assinatura do APK instalado,
log da reprodução ou código de erro físico suficientes para fechar o diagnóstico.

## Passos para confirmar a causa no M14

1. Conectar o Samsung M14 com depuração USB autorizada e confirmar seu estado no ADB.
2. Identificar o caminho e a versão instalada de `com.monisystem.app`. Obter uma cópia
   somente para leitura do APK instalado e conferir seu certificado com apksigner.
   Não substituir nem desinstalar o aplicativo para produzir essa evidência.
3. Reproduzir o login, registrando etapa e código do erro: Google Sign-In, troca de
   credencial Firebase ou abertura da sessão na API. Usar logs sanitizados, sem ID
   token, email pessoal ou conteúdo de credenciais.
4. Comparar por leitura pacote/certificado instalado, cliente OAuth Android e
   projeto/cliente web efetivos no build. Confirmar os cadastros remotos atuais
   antes de concluir que falta um SHA no console.
5. Se a causa exigir mudança remota, apresentar exatamente qual configuração
   precisa ser alterada e aguardar autorização específica. Não trocar assinatura,
   credenciais ou configuração Firebase como tentativa de correção.
6. Repetir login válido, cancelamento, retomada e logout no mesmo candidato Android
   identificado pelo QA. Registrar qual API e qual versão de JavaScript foram usados.

Nenhum deploy, migração, alteração remota, instalação, modificação de credenciais,
commit ou push foi executado por esta auditoria.
