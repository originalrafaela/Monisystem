/** Safe diagnostics: never surface provider messages, tokens or account identifiers. */
export class LoginError extends Error {
  constructor(readonly stage: 'google' | 'firebase', readonly reason: string, message: string) {
    super(message);
    this.name = 'LoginError';
  }
}
export function loginError(stage: 'google' | 'firebase', error: unknown): LoginError {
  if (error instanceof LoginError) return error;
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if (stage === 'google') {
    if (['SIGN_IN_CANCELLED', '12501'].includes(code)) return new LoginError(stage, 'cancelled', 'Login Google cancelado.');
    if (['DEVELOPER_ERROR', '10'].includes(code)) return new LoginError(stage, 'configuration', 'Login Google: configuração do aplicativo incompatível (código 10). Verifique pacote, assinatura do APK e OAuth.');
    if (code === 'PLAY_SERVICES_NOT_AVAILABLE') return new LoginError(stage, 'play-services', 'Login Google: Google Play Services indisponível. Verifique a atualização no Android.');
    if (code === 'IN_PROGRESS') return new LoginError(stage, 'in-progress', 'Já existe um login Google em andamento.');
    if (code === 'NO_ID_TOKEN') return new LoginError(stage, 'missing-token', 'Login Google não forneceu a credencial necessária. Verifique a configuração OAuth do build.');
  }
  if (['auth/network-request-failed', 'NETWORK_ERROR', '7'].includes(code)) return new LoginError(stage, 'network', `Login ${stage === 'google' ? 'Google' : 'Firebase'}: conexão indisponível. Tente novamente.`);
  if (stage === 'firebase' && ['auth/invalid-credential', 'auth/operation-not-allowed', 'auth/invalid-api-key'].includes(code)) return new LoginError(stage, 'configuration', 'Login Firebase: credencial ou provedor incompatível com a configuração do aplicativo.');
  return new LoginError(stage, 'unavailable', `Não foi possível concluir a etapa ${stage === 'google' ? 'Google' : 'Firebase'} do login.`);
}
