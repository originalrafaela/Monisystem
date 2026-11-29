import { StyleSheet } from 'react-native';

export const colors = {
  background: '#F5F5F5', surface: '#FFFFFF', primary: '#202020',
  accent: '#FFC400', text: '#202020', muted: '#666666', border: '#E5E5E5',
  danger: '#D9232E', warning: '#FFC400',
  attentionBackground: '#FFF4CC', criticalBackground: '#FDEBEC',
} as const;

export const ui = StyleSheet.create({
  title: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontSize: 28, fontWeight: '700', color: colors.text },
  heading: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontSize: 20, fontWeight: '700', color: colors.text },
  body: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontSize: 16, lineHeight: 24, color: colors.text },
  caption: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontSize: 13, lineHeight: 20, color: colors.muted },
  notice: { minWidth: 0, maxWidth: '100%', flexShrink: 1, backgroundColor: colors.attentionBackground, color: colors.text, padding: 14, borderRadius: 12, fontSize: 14, lineHeight: 21 },
  label: { minWidth: 0, maxWidth: '100%', flexShrink: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  card: { minWidth: 0, maxWidth: '100%', backgroundColor: colors.surface, padding: 16, borderRadius: 16, gap: 12, borderWidth: 1, borderColor: colors.border },
  input: { width: '100%', minWidth: 0, maxWidth: '100%', minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 16, color: colors.text, backgroundColor: colors.surface },
  row: { minWidth: 0, maxWidth: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  insetCard: { minWidth: 0, maxWidth: '100%', backgroundColor: colors.surface, padding: 12, borderRadius: 12, gap: 12, borderWidth: 1, borderColor: colors.border },
  photo: { width: '100%', aspectRatio: 16 / 10, maxHeight: 320, borderRadius: 12 },
});
