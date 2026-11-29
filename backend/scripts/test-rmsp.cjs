/* global __dirname */
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file);
const {Backend}=require('../src/backend.ts');
const {regionContains}=require('../src/core.ts');
const root=path.resolve(__dirname,'../data/rmsp');
const docs=JSON.parse(fs.readFileSync(path.join(root,'regions.json')));
const report=JSON.parse(fs.readFileSync(path.join(root,'validation.json')));
const {planImport}=require('./rmsp-import-plan.cjs');
assert.equal(planImport([],docs).filter(x=>x.action==='create').length,39);
assert.equal(planImport(docs,docs).filter(x=>x.action==='skip-identical').length,39);
assert.throws(()=>planImport([{id:'other-id',data:docs[0].data}],docs));
assert.throws(()=>planImport([{id:docs[0].id,data:{...docs[0].data,name:'conflict'}}],docs));
assert.throws(()=>planImport([{id:'centro',data:{name:'Centro'}}],docs));
const fakeDb={collection(name){assert.equal(name,'regions');return {limit(n){assert.equal(n,101);return {get:async()=>({size:docs.length,docs:docs.map(d=>({id:d.id,data:()=>d.data}))})};}};}};
(async()=>{
  const regions=await new Backend(fakeDb,null).getRegions();
  assert.equal(regions.length,39);
  for(const c of report.checks){
    const p={latitude:c.representative[1],longitude:c.representative[0]};
    const matches=regions.filter(r=>regionContains(r,p));
    assert(matches.some(r=>r.id===c.id),`Representative missing: ${c.id}`);
    assert.equal(matches.length,1,`Representative ambiguous: ${c.id}`);
  }
  const owners=new Map();let boundaryExample=null;
  for(const r of regions) for(const p of r.boundary[0]){
    const key=JSON.stringify(p),old=owners.get(key);
    if(old&&old!==r.id&&!boundaryExample) boundaryExample={point:p,pair:[old,r.id]};
    owners.set(key,r.id);
  }
  assert(boundaryExample,'Expected a real shared municipal vertex');
  const matches=regions.filter(r=>regionContains(r,boundaryExample.point)).map(r=>r.id);
  assert(matches.length>=2,'Shared boundary should reproduce backend ambiguity');
  assert.equal(report.overlaps.length,0,'Positive area overlap');
  assert(report.checks.every(c=>c.polygons===1&&c.compatible));
  const evidence={importPlanTests:5,backendGetRegions:'pass',municipalityRepresentatives:39,sharedBoundary:{...boundaryExample,matches},
    positiveAreaOverlapPairs:report.overlaps.length,sourceCoordinates:'IBGE real geometry; no synthetic points'};
  fs.writeFileSync(path.join(root,'backend-test.json'),JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
