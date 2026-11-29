import { Image, useWindowDimensions, View } from 'react-native';
import { colors } from './theme';
import { layoutMetrics } from './layout-metrics';

export function BrandLogo() {
  const { width, height } = useWindowDimensions();
  const size = layoutMetrics(width, height).logoSize;
  return <View style={{ alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16, padding: 12 }}>
    <Image source={require('../../logo-aps.png')} accessibilityLabel="MoniSystem — logo oficial" resizeMode="contain" style={{ width: size, maxWidth: '100%', aspectRatio: 1 }} />
  </View>;
}
