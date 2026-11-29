interface ArtworkLayout {
  width: number;
  height: number;
  fontScale: number;
  insets: { top: number; bottom: number; left: number; right: number };
  imageWidth: number;
  imageHeight: number;
}

/** Reserve room for the sign-in action; scale the entire illustration without cropping. */
export function loginArtworkLayout({ width, height, fontScale, insets, imageWidth, imageHeight }: ArtworkLayout) {
  const availableWidth = Math.max(0, width - insets.left - insets.right - 32);
  const availableHeight = Math.max(0, height - insets.top - insets.bottom);
  const heightBudget = Math.min(240, availableHeight * 0.3 / Math.max(1, fontScale));
  const scale = Math.min(availableWidth / imageWidth, heightBudget / imageHeight, 1);
  return { width: imageWidth * scale, height: imageHeight * scale };
}
