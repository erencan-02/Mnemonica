/** Returns a shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface ChoiceOptions<T> {
  /** The correct answer, always included. */
  answer: T;
  /** Plausible wrong answers, used first (in random order) if they are in the pool. */
  preferred: readonly T[];
  /** Values wrong answers should come from. */
  pool: readonly T[];
  /** Used only when the pool has too few values left. */
  fallback?: readonly T[];
  /** Values that must never appear as a wrong answer. */
  exclude?: readonly T[];
  count?: number;
  random?: () => number;
}

/** Builds up to `count` distinct shuffled choices containing `answer`. */
export function buildChoices<T>({
  answer,
  preferred,
  pool,
  fallback = [],
  exclude = [],
  count = 4,
  random,
}: ChoiceOptions<T>): T[] {
  const banned = new Set<T>([answer, ...exclude]);
  const ranked = [
    ...shuffle(preferred.filter((value) => pool.includes(value)), random),
    ...shuffle(pool, random),
    ...shuffle(fallback, random),
  ];
  const wrong = [...new Set(ranked)].filter((value) => !banned.has(value));
  return shuffle([answer, ...wrong.slice(0, count - 1)], random);
}
