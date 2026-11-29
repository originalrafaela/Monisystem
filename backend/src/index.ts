import { onRequest } from 'firebase-functions/v2/https';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { dispatchOperation } from './operations';
import { Backend } from './backend';
import { assertLocalEnvironment, requireThat, result, ServiceError } from './core';

function configuredBackend(): Backend {
  const local = process.env.MONISYSTEM_ENV !== 'production';
  if (local) assertLocalEnvironment(process.env);
  else {
    requireThat(!!process.env.GCLOUD_PROJECT && !process.env.GCLOUD_PROJECT.startsWith('demo-')
      && !!process.env.MONISYSTEM_STORAGE_BUCKET, 'unavailable', 'Ambiente Firebase não configurado.');
    requireThat(!process.env.FIREBASE_AUTH_EMULATOR_HOST && !process.env.FIRESTORE_EMULATOR_HOST
      && !process.env.FIREBASE_STORAGE_EMULATOR_HOST, 'unavailable', 'Emuladores proibidos em produção.');
  }
  const app = getApps()[0] ?? initializeApp({
    projectId: local ? 'demo-monisystem' : process.env.GCLOUD_PROJECT!,
    storageBucket: local ? 'demo-monisystem.appspot.com' : process.env.MONISYSTEM_STORAGE_BUCKET!,
  });
  return new Backend(getFirestore(app), getStorage(app).bucket(), { metricRetentionDays: 14 });
}

/** Authenticated HTTP boundary. Production requires explicit environment configuration. */
export const api = onRequest({ maxInstances: 1, timeoutSeconds: 60, memory: '512MiB', cors: false }, async (request, response) => {
  response.set('Cache-Control', 'no-store');
  const outcome = await result(async () => {
    const backend = configuredBackend();
    requireThat(request.method === 'POST', 'invalid-input', 'Use POST.');
    requireThat(request.rawBody.length <= 64 * 1024, 'invalid-input', 'Requisição excede 64 KiB.');
    const authorization = request.get('authorization');
    requireThat(authorization && authorization.startsWith('Bearer '), 'unauthenticated', 'Sessão obrigatória.');
    let uid: string; let displayName: string | undefined; let email: string | undefined;
    try {
      const identity = await getAuth().verifyIdToken(authorization.slice(7), true);
      uid = identity.uid;
      email = typeof identity.email === 'string' ? identity.email : undefined;
      displayName = typeof identity.name === 'string' ? identity.name : undefined;
    }
    catch { throw new ServiceError('unauthenticated', 'Sessão inválida.'); }
    return dispatchOperation(backend, uid, request.body, displayName, email);
  });
  if (outcome.ok && Buffer.isBuffer(outcome.value)) {
    response.type('image/jpeg').send(outcome.value);
    return;
  }
  const status = outcome.ok ? 200 : ({ unauthenticated: 401, forbidden: 403, 'invalid-input': 400, 'not-found': 404, conflict: 409, unavailable: 503 } as const)[outcome.error.code];
  response.status(status).json(outcome.ok && outcome.value === undefined ? { ok: true, value: null } : outcome);
});
