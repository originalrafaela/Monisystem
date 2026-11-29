/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Load actual src components and native navigator. This tests composition and
// handlers with ports, not native rendering, touch or Android window insets.
function nativeComponents(mobile) {
  const routes = [];
  const cache = new Map();
  const element = (type, props) => ({ type, props: props || {} });
  const Tabs = props => element('Tabs', props);
  Tabs.Screen = props => element('TabScreen', props);
  Tabs.Protected = props => element('Protected', props);
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const source = fs.readFileSync(file, 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const module = { exports: {} }; cache.set(file, module);
    function requirePort(id) {
      if (id === 'react/jsx-runtime') return { jsx: element, jsxs: element, Fragment: 'Fragment' };
      if (id === 'react') return {};
      if (id === 'react-native') return { useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1 }), Image: 'Image', Text: 'Text', View: 'View', Pressable: 'Pressable', ScrollView: 'ScrollView', KeyboardAvoidingView: 'KeyboardAvoidingView', Platform: { OS: 'android' }, StyleSheet: { create: value => value } };
      if (id === 'react-native-safe-area-context') return { SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ top: 24, bottom: 24, left: 0, right: 0 }) };
      if (id === 'expo-status-bar') return { StatusBar: 'StatusBar' };
      if (id === 'expo-router') return { Tabs, usePathname: () => mobile.pathname || '/perfil', router: { navigate: value => routes.push(value), replace: value => routes.push(value), push: value => routes.push(value) } };
      if (id.endsWith('/MobileProvider')) return { useMobile: () => mobile, MobileProvider: props => props.children };
      if (/\.(png|jpg)$/.test(id)) return 1;
      if (id.startsWith('.')) {
        const target = path.resolve(path.dirname(file), id);
        for (const extension of ['.ts', '.tsx']) if (fs.existsSync(target + extension)) return load(target + extension);
      }
      throw Error('Unexpected dependency: ' + id);
    }
    new Function('require', 'module', 'exports', code)(requirePort, module, module.exports);
    return module.exports;
  }
  function expand(node) {
    if (Array.isArray(node)) return node.flatMap(expand);
    if (!node || typeof node !== 'object') return [];
    if (typeof node.type === 'function') return expand(node.type(node.props));
    return [node, ...expand(node.props.children)];
  }
  const { Screen } = load(path.resolve(__dirname, '../src/components/Screen.tsx'));
  const { BrandHomeLink } = load(path.resolve(__dirname, '../src/components/BrandHomeLink.tsx'));
  const RootLayout = load(path.resolve(__dirname, '../src/app/_layout.tsx')).default;
  return {
    screenNodes: () => expand(Screen({ children: element('Content', { children: 'real screen content' }) })),
    brandNodes: () => expand(BrandHomeLink()),
    layoutNodes: () => expand(RootLayout()),
    expand,
    routes,
  };
}
function headerButton(nodes) {
  const buttons = nodes.filter(node => node.type === 'Pressable' && node.props.accessibilityRole === 'button');
  const button = buttons.find(node => /Monisystem/i.test(node.props.accessibilityLabel || ''));
  assert.ok(button, 'cabeçalho real deve conter nome/logo acessível');
  return button;
}

test('cabeçalho Android real contém logo e nome na mesma área acessível', () => {
  const fixture = nativeComponents({ entered: true, loading: false });
  const nodes = fixture.brandNodes();
  const button = headerButton(nodes);
  assert.equal(typeof button.props.onPress, 'function');
  assert.ok(nodes.some(node => node.type === 'Image'), 'logo real está presente');
  assert.ok(nodes.some(node => node.type === 'Text' && node.props.children === 'MoniSystem'), 'nome está presente');
  assert.equal(nodes.filter(node => node.type === 'Pressable').length, 1, 'nome e imagem compartilham área clicável');
});

test('nome/logo Android respeita sessão, loading e evita navegação repetida no feed', () => {
  for (const [mobile, destination] of [
    [{ entered: true, loading: false, pathname: '/perfil' }, '/ocorrencias'],
    [{ entered: false, loading: false, pathname: '/perfil' }, '/'],
  ]) {
    const fixture = nativeComponents(mobile);
    headerButton(fixture.brandNodes()).props.onPress();
    assert.deepEqual(fixture.routes, [destination]);
  }
  const loading = nativeComponents({ entered: true, loading: true });
  const button = headerButton(loading.brandNodes());
  if (!button.props.disabled) button.props.onPress();
  assert.ok(loading.routes.every(route => route !== '/ocorrencias'));
  const current = nativeComponents({ entered: true, loading: false, pathname: '/ocorrencias' });
  headerButton(current.brandNodes()).props.onPress();
  assert.deepEqual(current.routes, []);
});

test('navigator Android monta cabeçalho real uma vez em todas as rotas protegidas', () => {
  const fixture = nativeComponents({ entered: true, loading: false });
  const nodes = fixture.layoutNodes();
  const tabs = nodes.find(node => node.type === 'Tabs');
  assert.equal(tabs.props.screenOptions.headerShown, true);
  const protectedGroups = nodes.filter(node => node.type === 'Protected');
  assert.equal(protectedGroups.length, 2);
  assert.equal(protectedGroups[0].props.guard, false, 'login aparece apenas sem autenticação');
  assert.equal(protectedGroups[1].props.guard, true, 'abas protegidas aparecem após autenticação');
  const header = fixture.expand(tabs.props.screenOptions.headerTitle());
  headerButton(header).props.onPress();
  assert.deepEqual(fixture.routes, ['/ocorrencias']);
  const screen = fixture.screenNodes();
  assert.equal([...screen, ...header].filter(node => node.type === 'Pressable').length, 1, 'Screen não duplica o header do navigator');
  assert.equal(nodes.find(node => node.type === 'TabScreen' && node.props.name === 'index').props.options.headerShown, false);
  assert.deepEqual(nodes.filter(node => node.type === 'TabScreen' && node.props.name !== 'index').map(node => node.props.name), ['ocorrencias', 'historico', 'publicar', 'perfil', 'detalhes', 'preferencias']);
});

test('entrada mantém inset superior; rotas protegidas delegam inset ao navigator', () => {
  for (const mobile of [{ entered: false, loading: false, pathname: '/' }, { entered: true, loading: true, pathname: '/' }]) {
    const fixture = nativeComponents(mobile);
    const nodes = fixture.layoutNodes();
    assert.equal(nodes.find(node => node.type === 'Tabs').props.screenOptions.headerShown, false);
    assert.equal(nodes.filter(node => node.type === 'Protected')[0].props.guard, true);
    assert.equal(nodes.filter(node => node.type === 'Protected')[1].props.guard, false);
    assert.ok(fixture.screenNodes().find(node => node.type === 'SafeAreaView').props.edges.includes('top'));
  }
  const auth = nativeComponents({ entered: true, loading: false, pathname: '/perfil' });
  const screen = auth.screenNodes();
  assert.equal(screen.filter(node => node.type === 'SafeAreaView').length, 1);
  assert.equal(screen.find(node => node.type === 'SafeAreaView').props.edges.includes('top'), false);
  assert.ok(screen.some(node => node.type === 'Content'));
});
