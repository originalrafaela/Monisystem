/* global __dirname, Buffer */
// Offline only. Dependencies for preparation: mapshaper 0.7.101, @turf/turf 7.4.0.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const turf=require('@turf/turf');
const root=path.resolve(__dirname,'../data/sao-paulo-zones');
const mapping={Centro:{id:'zona-central',name:'Centro',code:1,count:1},Leste:{id:'zona-leste',name:'Zona Leste',code:2,count:12},Norte:{id:'zona-norte',name:'Zona Norte',code:3,count:7},Oeste:{id:'zona-oeste',name:'Zona Oeste',code:4,count:3},Sul:{id:'zona-sul',name:'Zona Sul',code:5,count:9}};
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f)));
const write=(f,v)=>fs.writeFileSync(path.join(root,f),JSON.stringify(v,null,2));
const source=read('source-subprefeituras-native.geojson');
assert.equal(source.features.length,32);assert.equal(source.numberMatched,32);assert.equal(source.numberReturned,32);
assert(source.crs.properties.name.endsWith('31983'));
assert.equal(new Set(source.features.map(f=>f.properties.cd_subprefeitura)).size,32);
for(const f of source.features){const m=mapping[f.properties.nm_regiao_05];assert(m&&m.code===f.properties.cd_regiao_05);}
for(const [name,m] of Object.entries(mapping))assert.equal(source.features.filter(f=>f.properties.nm_regiao_05===name).length,m.count);
const municipality=read('source-municipality-native.geojson');assert.equal(municipality.features.length,1);assert.equal(municipality.features[0].properties.nm_area_contexto,'São Paulo');
const bin=path.join(path.dirname(require.resolve('mapshaper/package.json')),'bin/mapshaper');
const operations=[];
function map(args){operations.push(args);execFileSync(process.execPath,[bin,...args],{cwd:root,stdio:['ignore','pipe','pipe']});}
map(['source-subprefeituras-native.geojson','-snap','interval=0.01','-clean','gap-width=1','-o','format=geojson','force','normalized-native.geojson']);
map(['normalized-native.geojson','-proj','wgs84','from=epsg:31983','-o','format=geojson','force','normalized-subprefeituras.geojson']);
map(['normalized-native.geojson','-dissolve','nm_regiao_05','-proj','wgs84','from=epsg:31983','-o','format=geojson','force','zones.geojson']);
map(['source-municipality-native.geojson','-proj','wgs84','from=epsg:31983','-o','format=geojson','force','municipality.geojson']);
map(['source-subprefeituras-native.geojson','-dissolve','nm_regiao_05','-proj','wgs84','from=epsg:31983','-o','format=geojson','force','original-zones.geojson']);
const zones=read('zones.geojson'),normalized=read('normalized-subprefeituras.geojson'),original=read('original-zones.geojson');
const city=read('municipality.geojson').features[0];
const union=turf.union(zones),target=turf.union(normalized);
const area=f=>f?turf.area(f):0;
const diff=(a,b)=>area(turf.difference(turf.featureCollection([a,b])));
function size(v){if(typeof v==='number')return 8;if(typeof v==='string')return Buffer.byteLength(v)+1;if(Array.isArray(v))return v.reduce((s,x)=>s+size(x),0);return 32+Object.entries(v).reduce((s,[k,x])=>s+Buffer.byteLength(k)+1+size(x),0);}
const checks=[],docs=[],groups=[];
for(const f of zones.features){
  const m=mapping[f.properties.nm_regiao_05];assert(m);
  assert.equal(f.geometry.type,'Polygon','MultiPolygon cannot be flattened for current backend');
  assert(turf.booleanValid(f),`Invalid geometry: ${m.id}`);
  const boundary=f.geometry.coordinates.map(ring=>{assert(ring.length>=4&&JSON.stringify(ring[0])===JSON.stringify(ring.at(-1)));return {points:ring.map(([longitude,latitude])=>{assert(Number.isFinite(latitude)&&Math.abs(latitude)<=90&&Number.isFinite(longitude)&&Math.abs(longitude)<=180);return {latitude,longitude};})};});
  const data={name:m.name,boundary},bytes=size(data)+Buffer.byteLength('regions')+Buffer.byteLength(m.id)+18;
  assert(bytes<1048576,`Firestore document too large: ${m.id}`);
  docs.push({id:m.id,data});checks.push({id:m.id,rings:boundary.length,points:boundary.reduce((s,r)=>s+r.points.length,0),firestoreBytes:bytes,valid:true});
  groups.push({id:m.id,officialRegion:f.properties.nm_regiao_05,officialCode:m.code,subprefeituras:source.features.filter(x=>x.properties.nm_regiao_05===f.properties.nm_regiao_05).map(x=>({code:x.properties.cd_subprefeitura,name:x.properties.nm_subprefeitura}))});
}
assert.equal(docs.length,5);assert.equal(new Set(docs.map(d=>d.id)).size,5);
const overlaps=[];
for(let i=0;i<zones.features.length;i++)for(let j=i+1;j<zones.features.length;j++){
 const sq=area(turf.intersect(turf.featureCollection([zones.features[i],zones.features[j]])));
 overlaps.push({pair:[mapping[zones.features[i].properties.nm_regiao_05].id,mapping[zones.features[j].properties.nm_regiao_05].id],squareMeters:sq});
}
const coverage={normalizedAdministrativeMissing:diff(target,union),normalizedAdministrativeOutside:diff(union,target),municipalityMissing:diff(city,union),municipalityOutside:diff(union,city),municipalityArea:area(city),unionArea:area(union),repairAdded:diff(union,turf.union(original)),repairRemoved:diff(turf.union(original),union)};
const report={checks,overlaps,coverage,operations,numericalAreaToleranceSquareMeters:0.0001,municipalCrossLayerToleranceSquareMeters:5,
 importCompatible:overlaps.every(o=>o.squareMeters<=0.0001)&&coverage.normalizedAdministrativeMissing<=0.0001&&coverage.normalizedAdministrativeOutside<=0.0001&&coverage.municipalityMissing<=5&&coverage.municipalityOutside<=5,
 caveat:'Municipal reference and subprefecture layers differ slightly: exact equality to both is not claimed. Shared boundary points remain ambiguous in current backend.'};
write('regions.json',docs);write('grouping.json',groups);write('validation.json',report);
console.log(JSON.stringify(report,null,2));assert(report.importCompatible,'Coverage/topology validation failed');
