/** Logical React Native units (dp), independent of device pixel density. */
export function layoutMetrics(width: number, height: number) {
  const compact = width < 360;
  return {
    horizontalPadding: compact ? 12 : width >= 600 ? 24 : 16,
    verticalPadding: height < 600 ? 12 : 16,
    gap: compact ? 16 : 20,
    maxContentWidth: 640,
    logoSize: Math.max(64, Math.min(128, width - 64, height * 0.14)),
  };
}

/** Navigator owns the status/navigation insets; scale its chrome with accessibility text. */
export function navigationMetrics(fontScale: number, topInset: number, bottomInset: number) {
  return {
    headerHeight: topInset + Math.max(56, Math.ceil(24 * fontScale + 16)),
    tabBarHeight: bottomInset + Math.max(64, Math.ceil(30 + 16 * fontScale + 8)),
  };
}
