/** Reciprocal rank fusion: combines two rankings by position, because their raw scores are not comparable. */
export function fuseRanks<T extends { id: string; score: number }>(first: T[], second: T[], k = 60): T[] {
  const merged = new Map<string, T>();
  for (const list of [first, second]) {
    list.forEach((item, i) => {
      const seen = merged.get(item.id);
      const add = 1 / (k + i + 1);
      merged.set(item.id, seen ? { ...seen, score: seen.score + add } : { ...item, score: add });
    });
  }
  return [...merged.values()].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
