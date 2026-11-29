/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const element = (type, props) => ({ type, props });
const jsx = { jsx: element, jsxs: element, Fragment: 'Fragment' };
function load(relative, mocks) {
  const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(id => {
    if (id === 'react/jsx-runtime') return jsx;
    if (/\.png$/.test(id)) return 1;
    if (Object.hasOwn(mocks, id)) return mocks[id];
    throw Error(`Importação inesperada: ${id}`);
  }, module, module.exports);
  return module.exports;
}
const native = { useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1 }), Image: 'Image', Pressable: 'Pressable', Text: 'Text', StyleSheet: { create: value => value } };
function brand(pathname, navigate) {
  return load('src/components/BrandHomeLink.tsx', {
    'expo-router': { usePathname: () => pathname, router: { navigate } },
    './MobileProvider': { useMobile: () => ({ entered: true, loading: false }) },
    'react-native': native, './theme': { colors: { primary: '#202020' } },
  }).BrandHomeLink();
}
for (const name of ['perfil', 'historico', 'preferencias', 'publicar', 'detalhes']) {
  test(`marca Android em /${name}: volta ao feed e preserva histórico`, async () => {
    // Actual React Navigation tab router used by Expo Router, with the layout's history policy.
    const { TabRouter } = await import('@react-navigation/routers');
    const router = TabRouter({ initialRouteName: 'ocorrencias', backBehavior: 'history' });
    const options = { routeNames: ['ocorrencias', 'perfil', 'historico', 'preferencias', 'publicar', 'detalhes'], routeParamList: {}, routeGetIdList: {} };
    let state = router.getInitialState(options);
    const navigate = route => { state = router.getStateForAction(state, { type: 'NAVIGATE', payload: { name: route.replace('/', '') } }, options); };
    navigate('/' + name);
    const previous = state.routes[state.index];
    const tree = brand('/' + name, navigate);
    assert.equal(tree.type, 'Pressable'); assert.equal(tree.props.accessibilityRole, 'button');
    tree.props.onPress();
    assert.equal(state.routes[state.index].name, 'ocorrencias');
    assert.equal(state.routes.filter(route => route.name === 'ocorrencias').length, 1);
    const returned = router.getStateForAction(state, { type: 'GO_BACK' }, options);
    assert.equal(returned.routes[returned.index].key, previous.key);
  });
}
test('marca no feed não dispara nenhuma navegação', () => {
  let calls = 0; brand('/ocorrencias', () => calls++).props.onPress(); assert.equal(calls, 0);
});
function layout(mobile) {
  const Tabs = Object.assign(() => {}, { Screen: 'TabScreen', Protected: 'Protected' });
  const root = load('src/app/_layout.tsx', {
    'expo-router': { Tabs }, 'expo-status-bar': { StatusBar: 'StatusBar' }, 'react-native': native,
    '../components/MobileProvider': { MobileProvider: 'Provider', useMobile: () => mobile },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 24, bottom: 24, left: 0, right: 0 }) },
    '../components/layout-metrics': load('src/components/layout-metrics.ts', {}),
    '../components/BrandHomeLink': { BrandHomeLink: 'BrandHomeLink' }, '../components/theme': { colors: {} },
  }).default();
  const navigation = root.props.children.type();
  return navigation.props.children.find(child => child.type === Tabs);
}
test('layout nativo compartilha marca nas seis telas autenticadas e mantém login sem cabeçalho', () => {
  const tabs = layout({ entered: true, loading: false });
  assert.equal(tabs.props.backBehavior, 'history');
  assert.equal(tabs.props.screenOptions.headerShown, true);
  assert.equal(tabs.props.screenOptions.headerTitle().type, 'BrandHomeLink');
  const [loginGroup, protectedRoutes] = tabs.props.children;
  assert.equal(loginGroup.props.guard, false);
  assert.equal(loginGroup.props.children.props.options.headerShown, false);
  assert.equal(protectedRoutes.props.guard, true);
  assert.deepEqual(protectedRoutes.props.children.map(child => child.props.name), ['ocorrencias', 'historico', 'publicar', 'perfil', 'detalhes', 'preferencias']);
  for (const mobile of [{ entered: false, loading: false }, { entered: true, loading: true }]) {
    const hidden = layout(mobile);
    assert.equal(hidden.props.screenOptions.headerShown, false);
    assert.equal(hidden.props.children[0].props.guard, true);
    assert.equal(hidden.props.children[1].props.guard, false);
  }
});
