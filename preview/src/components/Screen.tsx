import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { colors } from './theme';
export function Screen({ children }: PropsWithChildren) { return <View style={{ backgroundColor: colors.background, padding: 20, paddingBottom: 32 }}><View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', gap: 20 }}>{children}</View></View>; }
