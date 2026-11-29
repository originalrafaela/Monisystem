import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, useWindowDimensions } from 'react-native';
import { MobileProvider, useMobile } from '../components/MobileProvider';
import { BrandHomeLink } from '../components/BrandHomeLink';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navigationMetrics } from '../components/layout-metrics';
import { colors } from '../components/theme';
export default function RootLayout() {
  return <MobileProvider><Navigation /></MobileProvider>;
}
function Navigation() {
  const { entered, loading } = useMobile();
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const metrics = navigationMetrics(fontScale, insets.top, insets.bottom);
  return <><StatusBar style="dark" />
    <Tabs backBehavior="history" screenOptions={{ headerShown: entered && !loading, headerTitle: () => <BrandHomeLink />, headerTitleAlign: 'center', headerStyle: { backgroundColor: colors.surface, height: metrics.headerHeight }, headerTintColor: colors.primary, tabBarHideOnKeyboard: true, tabBarLabelPosition: 'below-icon', tabBarItemStyle: { minHeight: 48 }, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarActiveBackgroundColor: colors.attentionBackground, tabBarStyle: { height: metrics.tabBarHeight, backgroundColor: colors.surface, borderTopColor: colors.border }, tabBarLabelStyle: { fontSize: 12, fontWeight: '600' } }}>
      <Tabs.Protected guard={!entered || loading}>
        <Tabs.Screen name="index" options={{ title: 'Entrar', headerShown: false, tabBarStyle: { display: 'none' } }} />
      </Tabs.Protected>
      <Tabs.Protected guard={entered && !loading}>
        <Tabs.Screen name="ocorrencias" options={{ title: 'Feed', tabBarLabel: 'Feed', tabBarAccessibilityLabel: 'Feed de ocorrências', tabBarIcon: ({ color }) => <Text allowFontScaling={false} style={{ color, fontSize: 23 }} accessibilityElementsHidden>≡</Text> }} />
        <Tabs.Screen name="historico" options={{ title: 'Histórico e Indicadores', tabBarLabel: 'Histórico', tabBarIcon: ({ color }) => <Text allowFontScaling={false} style={{ color, fontSize: 23 }} accessibilityElementsHidden>◷</Text> }} />
        <Tabs.Screen name="publicar" options={{ title: 'Publicar', tabBarIcon: ({ color }) => <Text allowFontScaling={false} style={{ color, fontSize: 23 }} accessibilityElementsHidden>＋</Text> }} />
        <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: ({ color }) => <Text allowFontScaling={false} style={{ color, fontSize: 23 }} accessibilityElementsHidden>◎</Text> }} />
        <Tabs.Screen name="detalhes" options={{ href: null }} />
        <Tabs.Screen name="preferencias" options={{ href: null }} />
      </Tabs.Protected>
    </Tabs></>;
}
