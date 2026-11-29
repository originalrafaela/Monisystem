/** Janela móvel inclusiva de 14 dias; autoria e criação, sem corte por quantidade. */
export function selectOwnPublications<T extends { publicProfileId: string; createdAt: number; id: string }>(items: readonly T[], publicProfileId: string, now = Date.now()): T[] {
  const cutoff = now - 14 * 24 * 60 * 60 * 1000;
  return items.filter(item => item.publicProfileId === publicProfileId && item.createdAt >= cutoff && item.createdAt <= now)
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
}
