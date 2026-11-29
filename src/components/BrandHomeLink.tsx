import { router, usePathname } from 'expo-router';
import { Image, Pressable, StyleSheet, Text } from 'react-native';
import { useMobile } from './MobileProvider';
import { colors } from './theme';

/** Native navigator title; both the logo and name activate the same guarded link. */
export function BrandHomeLink() {
  const pathname = usePathname();
  const { entered, loading } = useMobile();
  const destination = entered && !loading ? '/ocorrencias' : '/';
  function openHome() {
    if (!loading && pathname !== destination) router.navigate(destination);
  }
  return <Pressable testID="brand-home-button" accessibilityRole="button"
    accessibilityLabel="MoniSystem — ir ao início"
    accessibilityHint={entered ? 'Abre o feed de ocorrências.' : 'Abre a tela de entrada.'}
    accessibilityState={{ disabled: loading, busy: loading }} disabled={loading}
    onPress={openHome}
    style={({ pressed }) => [styles.brand, (pressed || loading) && styles.dim]}>
    <Image source={require('../../logo-aps.png')} accessible={false} accessibilityElementsHidden
      importantForAccessibility="no" resizeMode="contain" style={styles.logo} />
    <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">MoniSystem</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  brand: { minHeight: 48, minWidth: 48, maxWidth: '100%', flexShrink: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 4, borderRadius: 10 },
  logo: { width: 32, height: 32, flexShrink: 0 },
  name: { minWidth: 0, fontSize: 20, fontWeight: '700', color: colors.primary, flexShrink: 1 },
  dim: { opacity: 0.55 },
});
