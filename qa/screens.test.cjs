const { test } = require('node:test');
const assert = require('node:assert/strict');
const { screen } = require('./screen-harness.cjs');
const ok = value => ({ ok: true, value });
const failure = { ok: false, error: { code: 'unavailable', message: 'Rede indisponível' } };
const preferences = () => ({ priorityCategoryIds: [], followedCategoryIds: [], followedRegionIds: [], notificationsEnabled: false });
function state(services) { return { services, currentLocation: services?.currentLocation || (async () => ({ latitude: -23.55, longitude: -46.63 })), demo: !services, entered: true, enter() {}, preferences: preferences(), setPreferences() {}, incidents: [], revision: 0, rememberIncidents() {}, reportPublished() {}, categories: [{ id: 'traffic', label: 'Trânsito' }, { id: 'accident', label: 'Acidente' }, { id: 'waterlogging', label: 'Alagamento' }, { id: 'flood', label: 'Enchente' }], regions: [], refreshCatalog: async () => {} }; }

test('login falho mantém a tela e login bem-sucedido libera as rotas autenticadas', async () => {
  let entered = 0;
  const mobile = state({ auth: { signInWithGoogle: async () => failure } });
  mobile.enter = () => entered++;
  const ui = screen('index', mobile);
  await ui.press('Entrar com Google');
  assert.deepEqual(ui.routes, []); assert.equal(entered, 0);
  assert.match(ui.text(), /Rede indisponível/);
  mobile.services.auth.signInWithGoogle = async () => ok({ uid: 'qa' });
  await ui.press('Entrar com Google');
  assert.deepEqual(ui.routes, []); assert.equal(entered, 1);
});
test('publicação incompleta não chama upload; câmera/GPS negados exibem erro recuperável', async () => {
  let uploads = 0;
  const ui = screen('publicar', state({
    capturePhoto: async () => { throw Error('Câmera negada'); },
    currentLocation: async () => { throw Error('GPS indisponível'); },
    photos: { upload: async () => { uploads++; return failure; } },
  }));
  await ui.effects(); assert.match(ui.text(), /GPS indisponível/);
  assert.equal(ui.find('title', 'Publicar').disabled, true); assert.equal(uploads, 0);
  await ui.press('Tentar localização novamente'); assert.match(ui.text(), /GPS indisponível/);
  await ui.press('Abrir câmera'); assert.match(ui.text(), /Câmera negada/);
  assert.equal(ui.find('title', 'Abrir câmera').disabled, false);
});
async function fill(ui) {
  await ui.effects();
  await ui.press('Abrir câmera'); await ui.press('Enchente');
  ui.change('Nome da ocorrência', 'Enchente sintética QA');
  ui.change('Descrição da ocorrência', 'Alagamento sintético para QA');
  await ui.press('Confirmar que este é o local do relato');
}
test('botão Publicar explica catálogo indisponível e permite publicar após recarregar', async () => {
  let uploads = 0;
  const mobile = state({
    capturePhoto: async () => 'file:///cache/qa.jpg',
    photos: { upload: async () => { uploads++; return ok({ uploadId: 'qa-upload' }); } },
    reports: { create: async () => ok({ id: 'qa-report' }) },
  });
  const categories = mobile.categories;
  mobile.categories = [];
  mobile.refreshCatalog = async () => { mobile.categories = categories; };
  const ui = screen('publicar', mobile);
  await ui.effects();
  await ui.press('Publicar');
  assert.match(ui.text(), /Use Recarregar categorias e tente novamente/);
  assert.equal(uploads, 0);
  await ui.press('Recarregar categorias');
  await fill(ui);
  await ui.press('Publicar');
  assert.match(ui.text(), /publicada com sucesso/);
  assert.equal(uploads, 1);
});
test('retry de publicação preserva upload e chave após falha de rede', async () => {
  const calls = []; let uploads = 0;
  const ui = screen('publicar', state({ capturePhoto: async () => 'file:///cache/qa.jpg', photos: {
    upload: async () => { uploads++; return ok({ uploadId: 'qa-upload' }); },
  }, reports: { create: async input => { calls.push(input); return calls.length === 1 ? failure : ok({ id: 'qa-report' }); } } }));
  await fill(ui); await ui.press('Publicar'); assert.match(ui.text(), /Rede indisponível/);
  await ui.press('Confirmar envio anterior');
  assert.equal(uploads, 1); assert.equal(calls.length, 2);
  assert.equal(calls[0].idempotencyKey, calls[1].idempotencyKey);
  assert.deepEqual(calls[0].location, { latitude: -23.55, longitude: -46.63 });
  assert.match(ui.text(), /publicada com sucesso/);
});
test('publicação usa o GPS confirmado e permite publicar novamente na mesma tela', async () => {
  let reads = 0; let published = 0;
  const calls = [];
  const mobile = state({
    currentLocation: async () => {
      if (++reads > 1) throw Error('GPS indisponível');
      return { latitude: -23.55, longitude: -46.63 };
    },
    capturePhoto: async () => 'file:///cache/qa.jpg',
    photos: { upload: async () => ok({ uploadId: 'qa-upload' }) },
    reports: { create: async input => { calls.push(input); return ok({ id: 'qa-report' }); } },
  });
  mobile.reportPublished = () => published++;
  const ui = screen('publicar', mobile);
  await fill(ui); await ui.press('Publicar');
  assert.equal(ui.find('title', 'Publicar').disabled, false);
  await fill(ui); await ui.press('Publicar');
  assert.equal(reads, 1);
  assert.equal(published, 2);
  assert.deepEqual(calls.map(call => call.location), [
    { latitude: -23.55, longitude: -46.63 },
    { latitude: -23.55, longitude: -46.63 },
  ]);
  assert.notEqual(calls[0].idempotencyKey, calls[1].idempotencyKey);
});
test('upload falho nunca cria relato; coordenada inválida bloqueia publicação', async () => {
  let uploads = 0, creates = 0;
  const mobile = state({ capturePhoto: async () => 'file:///cache/qa.jpg', currentLocation: async () => { throw new Error('GPS indisponível'); }, photos: { upload: async () => { uploads++; return failure; } }, reports: { create: async () => { creates++; return ok({}); } } });
  const ui = screen('publicar', mobile); await ui.effects();
  assert.match(ui.text(), /GPS indisponível/); assert.equal(ui.find('title', 'Publicar').disabled, true);
  await ui.press('Tentar localização novamente');
  assert.equal(uploads, 0); assert.equal(creates, 0);
});
test('quarta prioridade é rejeitada; falha de save não atualiza estado local', async () => {
  const saved = []; let local = 0;
  const mobile = state({ profile: { getPreferences: async () => ok(preferences()), savePreferences: async value => { saved.push(value); return failure; } } });
  mobile.setPreferences = () => local++;
  const ui = screen('preferencias', mobile);
  await ui.effects();
  // Titles occur twice; select the priority row through its second matching button.
  for (const title of ['Trânsito', 'Acidente', 'Alagamento', 'Enchente']) {
    ui.nodes().filter(n => n.props?.title === title)[1].props.onPress(); ui.render();
  }
  assert.match(ui.text(), /no máximo três/);
  await ui.press('Salvar preferências');
  assert.equal(saved[0].priorityCategoryIds.length, 3); assert.equal(local, 0);
  assert.match(ui.text(), /Rede indisponível/);
});
test('feed exige GPS e envia raio de 5000 m; erro de rede é recuperável', async () => {
  const queries = [];
  const ui = screen('ocorrencias', state({
    currentLocation: async () => ({ latitude: -23.55, longitude: -46.63 }),
    reports: { getFeed: async query => { queries.push(query); return failure; } },
  }));
  await ui.effects(); assert.equal(queries.length, 0);
  await ui.press('Usar localização atual'); await ui.effects();
  assert.equal(queries[0].radiusMeters, 5000); assert.match(ui.text(), /Rede indisponível/); assert.doesNotMatch(ui.text(), /-23\.55|-46\.63/);
  await ui.press('Atualizar lista'); assert.equal(queries.length, 2);
});
test('feed pagina sem duplicar e reinicia cursor ao mudar categoria', async () => {
  const queries = [];
  const mobile = state({ currentLocation: async () => ({ latitude: 0, longitude: 0 }), reports: {
    getFeed: async query => {
      queries.push(query);
      if (query.categoryIds.length) return ok({ items: [{ id: 'qa-filtered' }], nextCursor: null });
      return ok(query.cursor ? { items: [{ id: 'qa-a' }, { id: 'qa-b' }], nextCursor: null } : { items: [{ id: 'qa-a' }], nextCursor: 'qa-next' });
    },
  } });
  const ui = screen('ocorrencias', mobile);
  await ui.effects(); await ui.press('Usar localização atual'); await ui.effects();
  await ui.press('Carregar mais ocorrências');
  assert.equal(queries[1].cursor, 'qa-next');
  assert.deepEqual(ui.nodes().filter(n => n.type === 'IncidentCard').map(n => n.props.incident.id), ['qa-a', 'qa-b']);
  await ui.press('Filtros'); await ui.press('Enchente'); await ui.effects();
  assert.equal(queries[2].cursor, null); assert.deepEqual(queries[2].categoryIds, ['flood']);
  assert.deepEqual(ui.nodes().filter(n => n.type === 'IncidentCard').map(n => n.props.incident.id), ['qa-filtered']);
});
test('preferências não podem ser sobrescritas quando carga inicial falha', async () => {
  const mobile = state({ profile: { getPreferences: async () => failure } });
  const ui = screen('preferencias', mobile); await ui.effects();
  assert.equal(ui.find('title', 'Salvar preferências').disabled, true);
  assert.match(ui.text(), /Rede indisponível/);
});
test('usuário sem sessão não envia publicação mesmo com formulário completo', async () => {
  let uploads = 0;
  const mobile = state({ capturePhoto: async () => 'file:///cache/qa.jpg', photos: { upload: async () => { uploads++; return failure; } } });
  mobile.entered = false;
  const ui = screen('publicar', mobile); await fill(ui); await ui.press('Publicar');
  assert.equal(uploads, 0); assert.match(ui.text(), /requer login/);
});
test('perfil carrega dados; falha no logout preserva navegação; sucesso encerra sessão', async () => {
  let exits = 0;
  const mobile = state({ profile: { getOwnProfile: async () => ok({ nickname: 'Perfil sintético QA', photo: null }), getOwnAccount: async () => ok({ displayName: 'Pessoa QA', email: 'qa@example.invalid', provider: 'google' }) }, reports: { getOwnReports: async () => ok({ items: [], nextCursor: null, windowStart: 0, windowEnd: 15 * 86400000 }) }, auth: { signOut: async () => failure } });
  mobile.leave = () => exits++;
  const ui = screen('perfil', mobile); await ui.effects();
  assert.match(ui.text(), /Perfil sintético QA/);
  await ui.press('Sair da conta'); assert.equal(exits, 0); assert.deepEqual(ui.routes, []);
  mobile.services.auth.signOut = async () => ok(undefined);
  await ui.press('Sair da conta'); assert.equal(exits, 1); assert.deepEqual(ui.routes, ['/']);
});
test('detalhes consulta relatos reais pelo id e mostra descrição', async () => {
  const calls = [];
  const mobile = state({ reports: { getIncidentReports: async (id, cursor) => { calls.push({ id, cursor }); return ok({ items: [{ id: 'qa-report', title: null, categoryId: 'flood', regionId: 'qa-region', description: 'Relato sintético nos detalhes', createdAt: 1, alertExpiresAt: 2, location: { latitude: 0, longitude: 0 }, photo: { storagePath: 'processed/qa/photo.jpg' } }], nextCursor: null }); } } });
  mobile.params = { id: 'qa-incident' };
  const ui = screen('detalhes', mobile); await ui.effects();
  assert.deepEqual(calls, [{ id: 'qa-incident', cursor: null }]);
  assert.match(ui.text(), /Relato sintético nos detalhes/);
  assert.equal(ui.nodes().filter(n => n.type === 'ReportPhoto').length, 1);
});
test('histórico preserva relatos quando indicadores falham', async () => {
  const queries = [];
  const mobile = state({ reports: { getRegionalHistory: async query => { queries.push(query); return ok({ items: [{ id: 'qa-history', title: null, description: 'Histórico sintético', categoryId: 'flood', createdAt: 1, photo: {} }], nextCursor: null }); } }, metrics: { getRegionalMetrics: async () => failure } });
  mobile.regions = [{ id: 'qa-region', name: 'Região sintética QA' }];
  const ui = screen('historico', mobile); await ui.effects();
  assert.equal(queries.length, 0);
  await ui.press('Região sintética QA'); await ui.effects();
  assert.equal(queries[0].regionId, 'qa-region');
  assert.match(ui.text(), /Histórico sintético/); assert.match(ui.text(), /Rede indisponível/);
});

test('perfil pagina todas as publicações sem geofiltro e mantém dados privados na tela própria', async () => {
  const queries = [];
  const report = (id, title) => ({ id, title, incidentId: `incident-${id}`, categoryId: 'flood', description: `Descrição ${id}`, createdAt: 100, alertExpiresAt: 101, photo: { storagePath: 'processed/qa/photo.jpg' }, location: { latitude: 0, longitude: 0 } });
  const mobile = state({ profile: {
    getOwnProfile: async () => ok({ nickname: 'Pessoa QA', photo: null }),
    getOwnAccount: async () => ok({ displayName: 'Nome QA', email: 'qa@example.invalid', provider: 'google' }),
  }, reports: { getOwnReports: async query => {
    queries.push(query);
    return ok({ items: query.cursor ? [report('b', null)] : [report('a', 'Título QA')], nextCursor: query.cursor ? null : 'own-next', windowStart: 1, windowEnd: 1296000001 });
  } } });
  const ui = screen('perfil', mobile); await ui.effects();
  assert.equal(queries.length, 1);
  assert.deepEqual(queries[0], { cursor: null, limit: 20 });
  assert.match(ui.text(), /Título QA/); assert.match(ui.text(), /qa@example.invalid/);
  await ui.press('Carregar mais publicações');
  assert.deepEqual(queries[1], { cursor: 'own-next', limit: 20 });
  assert.match(ui.text(), /Descrição a/); assert.match(ui.text(), /Descrição b/);
  assert.match(ui.text(), /Ocorrência de/);
  assert.equal(ui.nodes().some(n => n.props?.title === 'Carregar mais publicações'), false);
  await ui.press('Atualizar minhas publicações');
  assert.equal(queries[2].cursor, null);
  assert.match(ui.text(), /Título QA/); assert.doesNotMatch(ui.text(), /Descrição b/);
});

test('formulário solicita GPS ao abrir uma vez e preserva coordenadas após renderização', async () => {
  let reads = 0;
  const ui = screen('publicar', state({ currentLocation: async () => { reads++; return { latitude: -23.55, longitude: -46.63 }; } }));
  await ui.effects();
  assert.equal(reads, 1);
  assert.doesNotMatch(ui.text(), /Latitude|Longitude|-23\.55|-46\.63/);
  assert.match(ui.text(), /GPS obtido/);
  ui.change('Nome da ocorrência', 'Evento QA'); await ui.effects();
  assert.equal(reads, 1);
});

test('título inválido bloqueia upload; título válido é aparado e enviado', async () => {
  let uploads = 0; const creates = [];
  const ui = screen('publicar', state({ capturePhoto: async () => 'file:///cache/qa.jpg', photos: {
    upload: async () => { uploads++; return ok({ uploadId: 'qa-title-upload' }); },
  }, reports: { create: async input => { creates.push(input); return ok({ id: 'qa-title-report' }); } } }));
  await fill(ui);
  for (const title of ['   ', 'ab', 'x'.repeat(121)]) {
    ui.change('Nome da ocorrência', title); await ui.press('Publicar');
    assert.equal(uploads, 0); assert.equal(creates.length, 0);
  }
  ui.change('Nome da ocorrência', '  Título válido QA  '); await ui.press('Publicar');
  assert.equal(uploads, 1); assert.equal(creates[0].title, 'Título válido QA');
});

test('perfil sem sessão não consulta conta nem publicações', async () => {
  let reads = 0;
  const mobile = state({ profile: {
    getOwnProfile: async () => { reads++; return failure; },
    getOwnAccount: async () => { reads++; return failure; },
  }, reports: { getOwnReports: async () => { reads++; return failure; } } });
  mobile.entered = false;
  const ui = screen('perfil', mobile); await ui.effects();
  assert.equal(reads, 0);
});

test('falha nas publicações não remove dados da conta e detalhe usa incidentId', async () => {
  const mobile = state({ profile: {
    getOwnProfile: async () => ok({ nickname: 'Perfil preservado QA', photo: null }),
    getOwnAccount: async () => ok({ displayName: null, email: null, provider: 'google' }),
  }, reports: { getOwnReports: async () => failure } });
  const ui = screen('perfil', mobile); await ui.effects();
  assert.match(ui.text(), /Perfil preservado QA/); assert.match(ui.text(), /Rede indisponível/);
  mobile.services.reports.getOwnReports = async () => ok({ items: [{ id: 'report-distinct', incidentId: 'incident-correct', title: 'Título QA', description: 'Descrição QA', createdAt: 1, photo: {} }], nextCursor: null, windowStart: 0, windowEnd: 1296000000 });
  await ui.press('Atualizar minhas publicações'); await ui.press('Ver detalhes');
  assert.deepEqual(ui.routes, [{ pathname: '/detalhes', params: { id: 'incident-correct', reportId: 'report-distinct' } }]);
});

test('detalhes alcança publicação pessoal além da primeira página e a destaca primeiro', async () => {
  const calls = [];
  const report = (id, title) => ({ id, title, categoryId: 'flood', location: { latitude: 0, longitude: 0 }, photo: {}, createdAt: 1, alertExpiresAt: 2, description: `Descrição ${id}` });
  const mobile = state({ reports: { getIncidentReports: async (id, cursor) => {
    calls.push({ id, cursor }); return ok(cursor ? { items: [report('selected', 'Título selecionado')], nextCursor: null } : { items: [report('first', null)], nextCursor: 'page-two' });
  } } });
  mobile.params = { id: 'group', reportId: 'selected' };
  const ui = screen('detalhes', mobile); await ui.effects();
  assert.deepEqual(calls, [{ id: 'group', cursor: null }, { id: 'group', cursor: 'page-two' }]);
  assert.match(ui.text(), /Publicação selecionada/);
  assert.ok(ui.text().indexOf('Título selecionado') < ui.text().indexOf('Descrição first'));
});

test('detalhes rejeita cursor repetido sem laço infinito ao buscar publicação selecionada', async () => {
  let calls = 0;
  const mobile = state({ reports: { getIncidentReports: async () => { calls++; return ok({ items: [], nextCursor: 'repeated' }); } } });
  mobile.params = { id: 'group', reportId: 'missing' };
  const ui = screen('detalhes', mobile); await ui.effects();
  assert.equal(calls, 2); assert.match(ui.text(), /paginação dos detalhes não avançou/);
});

test('troca de conta com entered verdadeiro invalida publicações e perfil anteriores por revision', async () => {
  let account = 'A';
  const mobile = state({ profile: {
    getOwnProfile: async () => ok({ nickname: `Pessoa ${account}`, photo: null }),
    getOwnAccount: async () => ok({ displayName: null, email: `${account}@example.invalid`, provider: 'google' }),
  }, reports: { getOwnReports: async () => ok({ items: [{ id: account, title: `Publicação ${account}`, categoryId: 'flood', description: `Relato ${account}`, photo: {}, createdAt: 1 }], nextCursor: null, windowStart: 0, windowEnd: 1296000000 }) } });
  const ui = screen('perfil', mobile); await ui.effects();
  assert.match(ui.text(), /Pessoa A/); assert.match(ui.text(), /Publicação A/);
  account = 'B'; mobile.revision++; ui.render(); await ui.effects();
  assert.equal(mobile.entered, true);
  assert.match(ui.text(), /Pessoa B/); assert.match(ui.text(), /Publicação B/);
  assert.doesNotMatch(ui.text(), /Pessoa A|Publicação A|A@example/);
});

test('resposta pessoal atrasada da conta anterior não substitui publicações da nova sessão', async () => {
  let finishOld; let calls = 0;
  const page = id => ok({ items: [{ id, title: `Publicação ${id}`, photo: {}, createdAt: 1 }], nextCursor: null, windowStart: 0, windowEnd: 1296000000 });
  const mobile = state({ profile: {
    getOwnProfile: async () => ok({ nickname: 'Perfil QA', photo: null }),
    getOwnAccount: async () => ok({ displayName: null, email: null, provider: 'google' }),
  }, reports: { getOwnReports: () => ++calls === 1 ? new Promise(resolve => { finishOld = resolve; }) : Promise.resolve(page('B')) } });
  const ui = screen('perfil', mobile); await ui.effects();
  mobile.revision++; ui.render(); await ui.effects();
  assert.match(ui.text(), /Publicação B/);
  finishOld(page('A')); await new Promise(resolve => setImmediate(resolve)); ui.render();
  assert.match(ui.text(), /Publicação B/); assert.doesNotMatch(ui.text(), /Publicação A/);
});

test('filtros do feed abrem sob demanda, preservam seleção e mantêm publicação acessível', async () => {
  const ui = screen('ocorrencias', state());
  assert.doesNotMatch(ui.text(), /Filtros do feed/);
  await ui.press('Filtros'); assert.match(ui.text(), /Filtros do feed/);
  await ui.press('Enchente'); await ui.effects();
  await ui.press('Fechar filtros');
  assert.match(ui.text(), /Filtros ativos/);
  assert.equal(ui.find('title', 'Filtros').selected, true);
  await ui.press('Filtros'); await ui.press('Limpar filtros'); await ui.effects();
  await ui.press('Fechar filtros'); assert.equal(ui.find('title', 'Filtros').selected, false);
  await ui.press('Publicar ocorrência'); assert.deepEqual(ui.routes, ['/publicar']);
});

test('feed esconde controle GPS e coordenadas após obter posição; vazio não oferece retry', async () => {
  const queries=[]; const mobile=state({currentLocation:async()=>({latitude:-23.55,longitude:-46.63}),reports:{getFeed:async q=>{queries.push(q);return ok({items:[],nextCursor:null});}}});
  const ui=screen('ocorrencias',mobile); await ui.press('Usar localização atual'); await ui.effects();
  assert.equal(queries.length,1); assert.doesNotMatch(ui.text(),/Usar localização atual|-23\.55|-46\.63/);
  assert.equal(ui.nodes().some(n=>n.props?.title==='Tentar novamente'),false);
  await ui.press('Filtros'); await ui.press('10 km'); await ui.effects();
  assert.equal(queries.at(-1).radiusMeters,10000);
});
test('filtros usam somente catálogos fornecidos pelo backend e seleção afeta a consulta', async()=>{
 const queries=[];const mobile=state({currentLocation:async()=>({latitude:0,longitude:0}),reports:{getFeed:async q=>{queries.push(q);return ok({items:[],nextCursor:null});}}});
 mobile.categories=[{id:'flood',label:'Catálogo API'}]; mobile.regions=[{id:'official-region',name:'Região API'}];
 const ui=screen('ocorrencias',mobile); await ui.press('Usar localização atual'); await ui.effects(); await ui.press('Filtros'); await ui.press('Catálogo API'); await ui.press('Região API'); await ui.effects();
 assert.deepEqual(queries.at(-1).categoryIds,['flood']);assert.deepEqual(queries.at(-1).regionIds,['official-region']);
});
