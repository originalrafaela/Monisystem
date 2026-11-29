import type { PropsWithChildren } from 'react';
import { usePathname } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './theme';
import { useMobile } from './MobileProvider';
import { layoutMetrics } from './layout-metrics';

export function Screen({ children, compact = false }: PropsWithChildren<{ compact?: boolean }>) {
  const { entered, loading } = useMobile();
  const pathname = usePathname();
  const hasHeader = entered && !loading && pathname !== '/';
  const { width, height } = useWindowDimensions();
  const metrics = layoutMetrics(width, height);
  return (
    <SafeAreaView style={styles.safe} edges={hasHeader ? ['left', 'right'] : ['top', 'left', 'right', 'bottom']}>
      {/* Android already uses adjustResize. A second keyboard height adjustment clips forms. */}
      <ScrollView style={styles.viewport} contentContainerStyle={[styles.scroll, {
        paddingHorizontal: metrics.horizontalPadding, paddingTop: compact ? 12 : metrics.verticalPadding,
        paddingBottom: compact ? 16 : 24,
      }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets contentInsetAdjustmentBehavior="never">
        <View style={[styles.content, { gap: compact ? 12 : metrics.gap, maxWidth: metrics.maxContentWidth }]}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  viewport: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 24 },
  content: { width: '100%', minWidth: 0, alignSelf: 'center' },
});
