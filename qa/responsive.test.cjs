/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function load(file, mocks = {}) {
 const module = {exports:{}};
 const code = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 new Function('require','module','exports',code)(id => {
  if(Object.hasOwn(mocks,id))return mocks[id]; throw Error('Unexpected import: '+id);
 },module,module.exports); return module.exports;
}
const { layoutMetrics, navigationMetrics } = load('src/components/layout-metrics.ts');
const { ui } = load('src/components/theme.ts', {'react-native':{StyleSheet:{create:s=>s}}});
const jsx=(type,props)=>({type,props});
const {Button}=load('src/components/Button.tsx',{'react/jsx-runtime':{jsx,jsxs:jsx},'./theme':{colors:{}},'react-native':{Pressable:'Pressable',Text:'Text',ActivityIndicator:'Spinner',StyleSheet:{create:s=>s}}});
const button=Button({title:'Texto longo',onPress(){}});
const buttonStyle=Object.assign({},...button.props.style({pressed:false}).filter(Boolean));
const textStyle=Object.assign({},...button.props.children[1].props.style.filter(Boolean));
const evidence=path.join(__dirname,'evidence/responsive');
const cases=[[240,320],[280,653],[320,568],[360,640],[360,800],[384,854],[393,852],[412,915],[430,932],[540,720],[600,960],[800,1280],[640,360],[844,390],[360,340]];
test('Yoga real: componentes limitam largura, quebram linhas e preservam toque em 61 cenários', () => {
 const yoga=path.join(root,'node_modules/react-native/ReactCommon/yoga');
 function cpp(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?cpp(path.join(dir,e.name)):e.name.endsWith('.cpp')?[path.join(dir,e.name)]:[]);}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'monisystem-yoga-'));const binary=path.join(dir,'responsive');
 const build=spawnSync('g++',['-std=c++20','-O0','-I'+yoga,path.join(__dirname,'responsive-yoga.cpp'),...cpp(path.join(yoga,'yoga')),'-o',binary],{encoding:'utf8',timeout:120000});
 assert.equal(build.status,0,build.stderr);
 const results=[];
 const scenarios=cases.flatMap(([width,height])=>[1,1.3,2,3].map(scale=>[width,height,scale]));
 scenarios.push([384,856,1.1]); // M14: 1080×2408 px / (450 dpi / 160), rounded dp.
 for(const [width,height,scale] of scenarios){
  const m=layoutMetrics(width,height);
  const args=[width,height,scale,m.horizontalPadding,m.verticalPadding,m.gap,m.maxContentWidth,ui.card.padding,buttonStyle.paddingHorizontal,buttonStyle.paddingVertical,textStyle.fontSize,ui.insetCard.padding];
  const run=spawnSync(binary,args.map(String),{encoding:'utf8'});assert.equal(run.status,0,run.stdout+run.stderr);
  results.push({...JSON.parse(run.stdout),header:navigationMetrics(scale,24,24)});
 }
 fs.mkdirSync(evidence,{recursive:true});fs.writeFileSync(path.join(evidence,'geometry-matrix.json'),JSON.stringify({method:'RN Yoga geometry; synthetic text measurement; NOT native visual approval',results},null,2));
 assert.equal(results.length,61);
 assert.ok(results.every(r=>!r.horizontalOverflow&&r.touchTargets48Dp));
});
test('áreas seguras e teclado: Screen usa resize nativo e scroll; abas respeitam fonte e insets',()=>{
 const rn={ScrollView:'ScrollView',View:'View',StyleSheet:{create:s=>s},useWindowDimensions:()=>({width:320,height:340})};
 for(const entered of [true,false]){
  const {Screen}=load('src/components/Screen.tsx',{'react/jsx-runtime':{jsx,jsxs:jsx},'expo-router':{usePathname:()=>entered?'/publicar':'/'},'react-native':rn,'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},'./theme':{colors:{}},'./MobileProvider':{useMobile:()=>({entered,loading:false})},'./layout-metrics':{layoutMetrics}});
  const screen=Screen({children:'form'});assert.equal(screen.props.edges.includes('top'),!entered);
  const scroll=screen.props.children;assert.equal(scroll.type,'ScrollView');assert.equal(scroll.props.keyboardShouldPersistTaps,'handled');
  assert.equal(scroll.props.children.props.style[0].width,'100%');
 }
 for(const scale of [1,1.3,2]){
  const chrome=navigationMetrics(scale,24,32);assert.ok(chrome.headerHeight>=80);assert.ok(chrome.tabBarHeight>=96);
 }
 assert.equal(buttonStyle.minHeight,48);assert.equal(buttonStyle.minWidth,48);assert.equal(buttonStyle.maxWidth,'100%');
});
