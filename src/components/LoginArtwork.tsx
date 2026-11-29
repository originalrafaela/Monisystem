import { Image, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loginArtworkLayout } from './login-artwork-layout';

const illustration = require('../../download.png');

/** Login illustration only. Official logos remain in BrandLogo and BrandHomeLink. */
export function LoginArtwork() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const asset = Image.resolveAssetSource(illustration);
  const size = loginArtworkLayout({ width, height, fontScale, insets, imageWidth: asset.width, imageHeight: asset.height });
  return <Image source={illustration} resizeMode="contain"
    accessibilityLabel="Ilustração de boas-vindas do MoniSystem com faixas e sinal de atenção"
    style={{ ...size, maxWidth: '100%', alignSelf: 'center' }} />;
}
