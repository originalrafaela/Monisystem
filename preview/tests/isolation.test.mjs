import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
function files(dir) { return readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? files(resolve(dir,e.name)) : [resolve(dir,e.name)]); }
test('arquivos originais permanecem idênticos ao baseline', () => {
 const baseline = JSON.parse(readFileSync(resolve(root,'baseline.json')));
 for (const [name, hash] of Object.entries(baseline)) assert.equal(createHash('sha256').update(readFileSync(resolve(root,'..',name))).digest('hex'), hash, name);
});
test('código da prévia não importa integrações de produção ou módulos nativos', () => {
 for (const file of files(resolve(root,'src')).filter(f => /\.tsx?$/.test(f))) {
 const source = readFileSync(file,'utf8');
 assert.doesNotMatch(source, /from\s+['"][^'"]*(?:firebase|supabase|expo-camera|expo-location|google-signin|mobile-composition)/i, file);
 assert.doesNotMatch(source, /\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/, file);
 }
});

// Transpila somente a função pura de seleção; não carrega serviços nem fixtures.
test('publicações próprias: 14 dias, autoria, ordenação e todos os registros', async () => {
 const { transpileModule, ModuleKind } = await import('typescript');
 const source = readFileSync(resolve(root, 'src/own-publications.ts'), 'utf8');
 const code = transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext } }).outputText;
 const { selectOwnPublications } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
 const now = 1800000000000; const cutoff = now - 14 * 86400000;
 const rows = Array.from({length:125}, (_, i) => ({id: String(i), publicProfileId:'me',createdAt:now-i*1000}));
 rows.push({id:'limite',publicProfileId:'me',createdAt:cutoff}, {id:'antigo',publicProfileId:'me',createdAt:cutoff-1}, {id:'outro',publicProfileId:'other',createdAt:now}, {id:'futuro',publicProfileId:'me',createdAt:now+1});
 const result = selectOwnPublications(rows.reverse(), 'me', now);
 assert.equal(result.length,126); assert.equal(result[0].id,'0'); assert.equal(result.at(-1).id,'limite');
 assert.deepEqual(selectOwnPublications(rows,'empty',now),[]);
});
