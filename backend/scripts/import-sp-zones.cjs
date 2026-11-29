/* global __dirname, Buffer */
// Specific to the five city zones. No RMSP dataset is read or written.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {planImport}=require('./rmsp-import-plan.cjs'); // Pure conflict checker; does not load data.
const root=path.resolve(__dirname,'../data/sao-paulo-zones');
const allowed=new Set(['--check','--apply','--confirm-project=monisystem-f6d63','--accept-reviewed-topology']);
assert(process.argv.slice(2).every(a=>allowed.has(a)),'Unknown argument');
const check=process.argv.includes('--check'),apply=process.argv.includes('--apply');assert(!(check&&apply));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f)));
const manifest=read('provenance.json'),docs=read('regions.json'),report=read('validation.json');
for(const [f,h] of Object.entries(manifest.artifactSha256))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex'),h,`Changed artifact: ${f}`);
assert.deepEqual(docs.map(d=>d.id).sort(),['zona-central','zona-leste','zona-norte','zona-oeste','zona-sul']);
assert(report.importCompatible,'Dataset is not compatible');
for(const {data} of docs){
 assert.deepEqual(Object.keys(data).sort(),['boundary','name']);assert(typeof data.name==='string'&&data.boundary.length>0);
 assert(Buffer.byteLength(JSON.stringify(data))<1000000);
 for(const {points} of data.boundary){assert(points.length>=4&&JSON.stringify(points[0])===JSON.stringify(points.at(-1)));for(const p of points)assert(Object.keys(p).length===2&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180);}
}
async function main(){
 console.log(JSON.stringify({mode:apply?'apply':check?'remote-read-only':'offline',project:'monisystem-f6d63',count:docs.length,compatible:true}));
 if(!check&&!apply)return;
 assert(!process.env.FIRESTORE_EMULATOR_HOST,'Remote command refuses emulator environment');
 if(apply){assert(process.argv.includes('--confirm-project=monisystem-f6d63'));assert(process.argv.includes('--accept-reviewed-topology'),'Review documented topology repair and municipal residual first');}
 const app=initializeApp({credential:applicationDefault(),projectId:'monisystem-f6d63'}),db=getFirestore(app);
 try{
 const plan=await db.runTransaction(async tx=>{
  const snapshot=await tx.get(db.collection('regions'));
  const result=planImport(snapshot.docs.map(d=>({id:d.id,data:d.data()})),docs);
  if(apply)for(const p of result.filter(p=>p.action==='create'))tx.create(db.doc(`regions/${p.id}`),docs.find(d=>d.id===p.id).data);
  return result;
 });console.log(JSON.stringify(plan,null,2));
 }finally{await app.delete();}
}
main().catch(e=>{console.error(e.code?`Operation failed (${e.code}); do not log credentials.`:e.message);process.exitCode=1;});
