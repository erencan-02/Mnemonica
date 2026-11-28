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
  /** Plausible wrong answers, used first (in random order). */
  preferred: readonly T[];
  /** Every possible value, used to fill up remaining slots. */
  pool: readonly T[];
  /** Values that must never appear as a wrong answer. */
  exclude?: readonly T[];
  count?: number;
  random?: () => number;
}

/** Builds `count` distinct shuffled choices containing `answer`. */
export function buildChoices<T>({answer, preferred, pool, exclude = [], count = 4, random}: ChoiceOptions<T>): T[] {
  const banned = new Set<T>([answer, ...exclude]);
  const allowed = (value: T) => !banned.has(value) && pool.includes(value);
  const candidates = [...new Set([...shuffle(preferred, random), ...shuffle(pool, random)])].filter(allowed);
  return shuffle([answer, ...candidates.slice(0, count - 1)], random);
}
