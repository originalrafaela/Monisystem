/* global __dirname */
// Offline reproducibility manifest. Review geometry/tests before accepting this manifest.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../data/sao-paulo-zones');
assert(JSON.parse(fs.readFileSync(path.join(root,'validation.json'))).importCompatible);
assert(JSON.parse(fs.readFileSync(path.join(root,'backend-test.json'))).interiorSubprefectureTests===32);
const files=['source-subprefeituras-native.geojson','source-municipality-native.geojson','normalized-native.geojson','normalized-subprefeituras.geojson','original-zones.geojson','zones.geojson','municipality.geojson','regions.json','grouping.json','validation.json','backend-test.json'];
const manifest={source:'Prefeitura de São Paulo — GeoSampa / SMUL',retrievedOn:'2026-11-11',
 subprefeiturasUrl:'https://wfs.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=geoportal:subprefeitura&outputFormat=application/json&srsName=EPSG:31983&format_options=precision:15',
 municipalityRequest:{endpoint:'https://wfs.geosampa.prefeitura.sp.gov.br/geoserver/geoportal/ows',service:'WFS',version:'2.0.0',request:'GetFeature',typeNames:'geoportal:area_contexto',outputFormat:'application/json',srsName:'EPSG:31983',format_options:'precision:15',CQL_FILTER:"nm_area_contexto='São Paulo'"},
 compositionSource:'https://prefeitura.sp.gov.br/documents/d/licenciamento/2025_regioes_subprefeituras_e_distritos_municipais-1-',
 classification:'Official cd_regiao_05 / nm_regiao_05; not nm_regiao_08 or urban zoning',
 sourceCrs:'SIRGAS 2000 / UTM zone 23S EPSG:31983',outputCrs:'WGS84 geographic EPSG:4326',
 processing:'mapshaper 0.7.101; native snap 0.01m, clean gap-width=1m, dissolve official five-region attribute, reproject; no simplification',
 tools:{mapshaper:'0.7.101',turf:'7.4.0'},license:'GeoSampa municipal geospatial layers CC BY-SA; attribution Prefeitura de São Paulo / SMUL; derived data retain attribution and share-alike terms',
 remoteOperationsExecuted:false,artifactSha256:Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]))};
fs.writeFileSync(path.join(root,'provenance.json'),JSON.stringify(manifest,null,2));console.log('Manifest generated locally; no Firebase access.');
