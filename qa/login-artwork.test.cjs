/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { screen } = require('./screen-harness.cjs');
const root = path.resolve(__dirname, '..');
function load(file, ports = {}) {
 const code = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const module = {exports:{}};
 new Function('require','module','exports',code)(id => {
  if(Object.hasOwn(ports,id))return ports[id];throw Error('Unexpected import '+id);
 },module,module.exports);return module.exports;
}
const {loginArtworkLayout}=load('src/components/login-artwork-layout.ts');
const png=fs.readFileSync(path.join(root,'download.png'));
const imageWidth=png.readUInt32BE(16), imageHeight=png.readUInt32BE(20);
const insets={top:24,bottom:24,left:0,right:0};
test('ilustração usa download.png real com contain e preserva proporção em diferentes janelas',()=>{
 assert.equal(png.subarray(1,4).toString(),'PNG');assert.ok(imageWidth>0&&imageHeight>0);
 const measurements=[];
 for(const [width,height] of [[240,320],[320,568],[360,640],[384,856],[412,915],[600,960],[800,1280],[640,360]])for(const fontScale of [1,1.1,1.3,2,3]){
  const size=loginArtworkLayout({width,height,fontScale,insets,imageWidth,imageHeight});
  assert.ok(size.width<=width-insets.left-insets.right-32);
  assert.ok(size.height<=(height-insets.top-insets.bottom)*0.3+0.001);
  assert.ok(Math.abs(size.width/size.height-imageWidth/imageHeight)<0.00001);
  const component=load('src/components/LoginArtwork.tsx',{
   'react/jsx-runtime':{jsx:(type,props)=>({type,props})},
   'react-native':{Image:Object.assign('Image',{resolveAssetSource:()=>({width:imageWidth,height:imageHeight})}),useWindowDimensions:()=>({width,height,fontScale})},
   'react-native-safe-area-context':{useSafeAreaInsets:()=>insets},
   './login-artwork-layout':{loginArtworkLayout},'../../download.png':'download.png',
  }).LoginArtwork();
  assert.equal(component.props.source,'download.png');assert.equal(component.props.resizeMode,'contain');
  assert.equal(component.props.style.width,size.width);assert.equal(component.props.style.height,size.height);
  measurements.push({windowDp:[width,height],fontScale,artworkDp:size});
 }
 // The fitting rule also handles a future portrait/landscape asset without hardcoding a square.
 for(const [iw,ih] of [[600,1200],[1200,600]]) {
  const fitted=loginArtworkLayout({width:320,height:568,fontScale:1,insets,imageWidth:iw,imageHeight:ih});
  assert.ok(Math.abs(fitted.width/fitted.height-iw/ih)<0.00001);
 }
 fs.mkdirSync(path.join(__dirname,'evidence/login-artwork'),{recursive:true});
 fs.writeFileSync(path.join(__dirname,'evidence/login-artwork/dimensions.json'),JSON.stringify({method:'component props and geometry, not physical rendering',intrinsicPixels:[imageWidth,imageHeight],measurements},null,2));
});
test('login compacto apresenta ilustração e ação Google antes do texto secundário', async()=>{
 const mobile={services:{auth:{signInWithGoogle:async()=>({ok:true,value:{uid:'qa'}})}},entered:false,enter(){mobile.entered=true;},demo:false,loading:false};
 const ui=screen('index',mobile);
 assert.equal(ui.nodes()[0].props.compact,true);
 const nodes=ui.nodes();assert.ok(nodes.some(n=>n.type==='LoginArtwork'));assert.equal(nodes.some(n=>n.type==='BrandLogo'),false);
 const action=nodes.findIndex(n=>n.props?.title==='Entrar com Google');
 const description=nodes.findIndex(n=>typeof n.props?.children==='string'&&n.props.children.startsWith('Acompanhe trânsito'));
 assert.ok(action>=0&&description>action);
 await ui.press('Entrar com Google');assert.equal(mobile.entered,true);
});
test('histórico preserva estados vazios de relatos e indicadores após selecionar região',async()=>{
 const ok=value=>({ok:true,value});
 const ui=screen('historico',{
  services:{reports:{getRegionalHistory:async()=>ok({items:[],nextCursor:null})},metrics:{getRegionalMetrics:async()=>ok([])}},
  demo:false,regions:[{id:'centro',name:'Centro'}],categories:[],refreshCatalog:async()=>{},
 });
 await ui.effects();await ui.press('Centro');await ui.effects();
 assert.match(ui.text(),/Nenhum relato recente para estes filtros/);
 assert.match(ui.text(),/Nenhum indicador disponível para este período/);
});
