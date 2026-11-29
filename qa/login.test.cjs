const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { createNativeAuthDriver } = require('../src/services/firebase/native-driver.ts');
const { LoginError } = require('../src/services/firebase/login-error.ts');
const { createFirebaseServices } = require('../src/services/firebase/index.ts');
const sensitive = 'SECRET-token qa@example.invalid';
function fixture({ google, firebase, call } = {}) {
  const events = [];
  const driver = createNativeAuthDriver({
    googleSignIn: async () => { events.push('google'); return google ? google() : 'synthetic-token'; },
    firebaseSignIn: async () => { events.push('firebase'); if (firebase) await firebase(); },
  });
  return { events, services: createFirebaseServices(driver, { call: async operation => { events.push(operation); return call ? call() : { ok: true, value: { uid: 'synthetic-uid' } }; } }) };
}
test('Google código 10 identifica configuração e não autentica Firebase nem expõe mensagem do provedor', async () => {
  const f = fixture({ google: () => { throw Object.assign(Error(sensitive), { code: 10 }); } });
  const result = await f.services.auth.signInWithGoogle();
  assert.equal(result.ok, false); assert.match(result.error.message, /código 10/);
  assert.doesNotMatch(result.error.message, /SECRET|qa@example/); assert.deepEqual(f.events, ['google']);
});
test('cancelamento Google não abre sessão nem vira erro de configuração', async () => {
  for (const google of [() => null, () => { throw { code: 'SIGN_IN_CANCELLED', message: sensitive }; }]) {
    const f = fixture({ google }); const result = await f.services.auth.signInWithGoogle();
    assert.match(result.error.message, /cancelado/); assert.doesNotMatch(result.error.message, /configuração|SECRET/);
    assert.deepEqual(f.events, ['google']);
  }
});
test('sucesso Google sem idToken preserva diagnóstico seguro específico', async () => {
  const f = fixture({ google: () => { throw new LoginError('google', 'missing-token', 'Login Google não forneceu a credencial necessária.'); } });
  const result = await f.services.auth.signInWithGoogle();
  assert.match(result.error.message, /não forneceu a credencial/); assert.doesNotMatch(result.error.message, /cancelado/);
  assert.deepEqual(f.events, ['google']);
});
test('erro Firebase é localizado após Google e não chama API', async () => {
  const f = fixture({ firebase: () => { throw Object.assign(Error(sensitive), { code: 'auth/invalid-credential' }); } });
  const result = await f.services.auth.signInWithGoogle();
  assert.match(result.error.message, /Firebase/); assert.doesNotMatch(result.error.message, /SECRET|qa@example/);
  assert.deepEqual(f.events, ['google', 'firebase']);
});
test('API indisponível após autenticação não é apresentada como falha Google', async () => {
  const f = fixture({ call: () => ({ ok: false, error: { code: 'unavailable', message: 'Servidor indisponível.' } }) });
  const result = await f.services.auth.signInWithGoogle();
  assert.match(result.error.message, /Autenticação concluída.*API/);
  assert.deepEqual(f.events, ['google', 'firebase', 'ensureSession']);
});
test('falha desconhecida do SDK não expõe tokens ou email', async () => {
  const f = fixture({ google: () => { throw Error(sensitive); } });
  const result = await f.services.auth.signInWithGoogle();
  assert.match(result.error.message, /etapa Google/); assert.doesNotMatch(result.error.message, /SECRET|qa@example/);
});

test('exceção inesperada da API permanece na etapa correta e não vaza mensagem sensível', async () => {
  const f = fixture({ call: () => { throw Error(sensitive); } });
  const result = await f.services.auth.signInWithGoogle();
  assert.equal(result.ok, false); assert.match(result.error.message, /Autenticação concluída.*API/);
  assert.doesNotMatch(result.error.message, /SECRET|qa@example/);
  assert.deepEqual(f.events, ['google', 'firebase', 'ensureSession']);
});
