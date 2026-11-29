/* global __dirname */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'../data/sao-paulo-zones'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f)));
const turf=require('@turf/turf');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file);
const {Backend}=require('../src/backend.ts'),{regionContains}=require('../src/core.ts'),{planImport}=require('./rmsp-import-plan.cjs');
const docs=read('regions.json'),grouping=read('grouping.json'),source=read('normalized-subprefeituras.geojson'),report=read('validation.json');
assert.equal(planImport([],docs).length,5);
assert(planImport(docs,docs).every(p=>p.action==='skip-identical'));
assert.throws(()=>planImport([{id:'other-id',data:docs[0].data}],docs));
assert.throws(()=>planImport([{id:docs[0].id,data:{...docs[0].data,name:'Conflict'}}],docs));
assert.throws(()=>planImport([{id:'sao-paulo',data:{name:'São Paulo'}}],docs));
const fakeDb={collection(name){assert.equal(name,'regions');return {limit(n){assert.equal(n,101);return {get:async()=>({size:docs.length,docs:docs.map(d=>({id:d.id,data:()=>d.data}))})};}};}};
function interior(f){let p=turf.centerOfMass(f).geometry.coordinates;if(turf.booleanPointInPolygon(p,f,{ignoreBoundary:true}))return p;const b=turf.bbox(f);for(let i=1;i<40;i++)for(let j=1;j<40;j++){p=[b[0]+(b[2]-b[0])*i/40,b[1]+(b[3]-b[1])*j/40];if(turf.booleanPointInPolygon(p,f,{ignoreBoundary:true}))return p;}throw Error('No interior point');}
(async()=>{
 const regions=await new Backend(fakeDb,null).getRegions();assert.equal(regions.length,5);
 for(const f of source.features){const p=interior(f),expected=grouping.find(g=>g.officialRegion===f.properties.nm_regiao_05).id;
  assert.deepEqual(regions.filter(r=>regionContains(r,{longitude:p[0],latitude:p[1]})).map(r=>r.id),[expected],f.properties.nm_subprefeitura);}
 const owners=new Map();let shared;
 for(const r of regions)for(const p of r.boundary[0]){const k=JSON.stringify(p);if(owners.has(k)&&owners.get(k)!==r.id&&!shared)shared=p;owners.set(k,r.id);}
 assert(shared);const matches=regions.filter(r=>regionContains(r,shared)).map(r=>r.id);assert(matches.length>=2);
 const outside={latitude:0,longitude:0};assert(!regions.some(r=>regionContains(r,outside)));
 const shapes=read('zones.geojson').features;
 for(const d of docs){const shape=shapes.find(f=>grouping.find(g=>g.id===d.id).officialRegion===f.properties.nm_regiao_05);assert.deepEqual(d.data.boundary.map(r=>r.points.map(p=>[p.longitude,p.latitude])),shape.geometry.coordinates);}
 assert(report.importCompatible);assert(report.checks.every(c=>c.firestoreBytes<1048576));assert(report.overlaps.every(o=>o.squareMeters<=report.numericalAreaToleranceSquareMeters));
 const evidence={backendGetRegions:'pass',interiorSubprefectureTests:32,coordinateRoundTrips:5,importPlanTests:5,outsidePointRejected:true,sharedBoundary:{point:shared,matches},coverage:report.coverage,documentSizes:report.checks.map(c=>({id:c.id,bytes:c.firestoreBytes}))};
 fs.writeFileSync(path.join(root,'backend-test.json'),JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
