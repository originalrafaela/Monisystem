/* global __dirname, Buffer */
/* Offline conversion/analysis. Dependencies are installed separately; no Firebase access. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const turf = require('@turf/turf');
const root = path.resolve(__dirname, '../data/rmsp');
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const names = JSON.parse(fs.readFileSync(path.join(root, 'municipalities.json')));
// Firestore storage size: field names + values; each map includes 32 bytes overhead.
function storedSize(v) {
  if(typeof v==='number') return 8;
  if(typeof v==='string') return Buffer.byteLength(v)+1;
  if(Array.isArray(v)) return v.reduce((s,x)=>s+storedSize(x),0);
  return 32+Object.entries(v).reduce((s,[k,x])=>s+Buffer.byteLength(k)+1+storedSize(x),0);
}
const input = process.argv[2];
assert(input, 'Usage: node prepare-rmsp.cjs source.geojson');
const source = JSON.parse(fs.readFileSync(input));
if(process.argv[3]) {
  const original=JSON.parse(fs.readFileSync(process.argv[3]));
  original.features=original.features.filter(f=>names.some(n=>slug(n)===slug(f.properties.NM_MUN)));
  assert.equal(original.features.length,39);
  fs.writeFileSync(path.join(root,'original.geojson'),JSON.stringify(original));
}
const features = names.map(name => {
  const matches = source.features.filter(f => slug(f.properties.NM_MUN) === slug(name));
  assert.equal(matches.length, 1, `Missing/duplicate municipality: ${name}`);
  return matches[0];
});
assert.equal(features.length, 39);
const overlaps = [], adjacent = [], docs = [], checks = [];
for (const f of features) {
  const id = slug(f.properties.NM_MUN);
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : null;
  assert(polygons && polygons.length, `Unsupported geometry: ${id}`);
  for (const rings of polygons) for (const ring of rings) {
    assert(ring.length >= 4 && JSON.stringify(ring[0]) === JSON.stringify(ring.at(-1)), id);
    for (const [lon, lat] of ring) assert(Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90, id);
  }
  const boundary = polygons.flatMap(rings => rings.map(ring => ({ points: ring.map(([longitude, latitude]) => ({ latitude, longitude })) })));
  const data = { name: f.properties.NM_MUN, boundary };
  // Conservative document-size budget; actual wire size is also checked before writes.
  const bytes = Buffer.byteLength(JSON.stringify(data));
  let representative = turf.centerOfMass(f).geometry.coordinates;
  if(!turf.booleanPointInPolygon(representative,f,{ignoreBoundary:true})) {
    const b=turf.bbox(f); representative=null;
    for(let x=1;x<40&&!representative;x++) for(let y=1;y<40&&!representative;y++){
      const p=[b[0]+(b[2]-b[0])*x/40,b[1]+(b[3]-b[1])*y/40];
      if(turf.booleanPointInPolygon(p,f,{ignoreBoundary:true})) representative=p;
    }
    assert(representative,`No interior test point: ${id}`);
  }
  const firestoreBytes=storedSize(data)+Buffer.byteLength('regions')+Buffer.byteLength(id)+18;
  checks.push({ id, ibgeCode: f.properties.CD_MUN, polygons: polygons.length, firestoreBytes,
    rings: boundary.length, points: boundary.reduce((n,r) => n+r.points.length,0), jsonBytes: bytes,
    compatible: polygons.length === 1 && firestoreBytes < 1000000, representative });
  docs.push({ id, data });
}
for (let i=0;i<features.length;i++) for(let j=i+1;j<features.length;j++) {
  const a=features[i], b=features[j];
  const aa=turf.bbox(a), bb=turf.bbox(b);
  if(aa[0]>bb[2]||bb[0]>aa[2]||aa[1]>bb[3]||bb[1]>aa[3]) continue;
  const pair=[slug(a.properties.NM_MUN),slug(b.properties.NM_MUN)];
  const intersection=turf.intersect(turf.featureCollection([a,b]));
  const area=intersection ? turf.area(intersection) : 0;
  if(area>0) overlaps.push({ pair, areaSquareMeters: area });
  else {
    const coords=f=>f.geometry.type==='Polygon'?f.geometry.coordinates.flat():f.geometry.coordinates.flat(2);
    const vertices=new Set(coords(a).map(p=>JSON.stringify(p)));
    if(coords(b).some(p=>vertices.has(JSON.stringify(p)))) adjacent.push(pair);
  }
}
assert.equal(new Set(docs.map(d=>d.id)).size,39);
fs.writeFileSync(path.join(root,'regions.json'),JSON.stringify(docs));
fs.writeFileSync(path.join(root,'municipalities.geojson'),JSON.stringify(turf.featureCollection(features)));
const report={ sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(input)).digest('hex'),
  count:docs.length, checks, overlaps, adjacent,
  importCompatible:checks.every(c=>c.compatible)&&overlaps.length===0,
  boundaryPolicy:'Shared boundaries are included by both municipalities in current backend; publication rejects multiple matches.' };
fs.writeFileSync(path.join(root,'validation.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
