/* global __dirname, Buffer */
/* Default is offline validation. --check performs remote reads. --apply writes only after explicit authorization. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { planImport } = require('./rmsp-import-plan.cjs');
const root = path.resolve(__dirname,'../data/rmsp');
const allowed = new Set(['--check','--apply','--confirm-project=monisystem-f6d63','--accept-reviewed-dataset']);
assert(process.argv.slice(2).every(a=>allowed.has(a)), 'Unknown argument');
const check=process.argv.includes('--check'), apply=process.argv.includes('--apply');
assert(!check&&!apply,'RMSP dataset archived: remote operations disabled. Use import-sp-zones.cjs for the five city zones.');
assert(!(check&&apply),'Choose --check or --apply');
const docs=JSON.parse(fs.readFileSync(path.join(root,'regions.json')));
const report=JSON.parse(fs.readFileSync(path.join(root,'validation.json')));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'provenance.json')));
for(const [name,expected] of Object.entries(manifest.artifactSha256)) {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex'),expected,`Artifact changed: ${name}`);
}
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const expected=JSON.parse(fs.readFileSync(path.join(root,'municipalities.json'))).map(slug).sort();
assert.deepEqual(docs.map(d=>d.id).sort(),expected);
for(const {id,data} of docs) {
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)&&id===slug(data.name));
  assert.deepEqual(Object.keys(data).sort(),['boundary','name']);
  assert(Array.isArray(data.boundary)&&data.boundary.length);
  for(const {points} of data.boundary) {
    assert(points.length>=4&&JSON.stringify(points[0])===JSON.stringify(points.at(-1)));
    for(const p of points) assert(Object.keys(p).length===2&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180);
  }
  assert(Buffer.byteLength(JSON.stringify(data))<900000,`Document size: ${id}`);
}
console.log(JSON.stringify({mode:apply?'apply':check?'remote-read-only':'offline',count:docs.length,compatible:report.importCompatible}));
async function main(){
  if(!check&&!apply) return;
  assert(!process.env.FIRESTORE_EMULATOR_HOST,'Production command refuses emulator environment');
  if(apply) {
    assert(process.argv.includes('--confirm-project=monisystem-f6d63'),'Explicit project confirmation required');
    assert(report.importCompatible,'Incompatible geometry: do not flatten MultiPolygon or discard areas');
    assert(process.argv.includes('--accept-reviewed-dataset'),'Explicit acceptance of documented simplification and boundary rejections required');
  }
  const app=initializeApp({credential:applicationDefault(),projectId:'monisystem-f6d63'});
  const db=getFirestore(app);
  // Single transaction: no partial import, no overwrites, no duplicate name at alternate ID.
  const result=await db.runTransaction(async tx=>{
    const existing=await tx.get(db.collection('regions'));
    const plan=planImport(existing.docs.map(d=>({id:d.id,data:d.data()})),docs);
    if(apply) for(const p of plan.filter(p=>p.action==='create')) tx.create(db.doc(`regions/${p.id}`),docs.find(d=>d.id===p.id).data);
    return plan;
  },{maxAttempts:3});
  console.log(JSON.stringify(result,null,2));
  await app.delete();
}
main().catch(error=>{ console.error(error.code?`Import failed (${error.code}); inspect credentials/configuration without logging secrets.`:error.message); process.exitCode=1; });
