import {readJson} from '@site/src/lib/json';
import {isPosition} from '@site/src/lib/positions';
import type {Result} from './quiz';
import {points} from './hints';

/** Answers given for one position: how many, how many right, their score and total time. */
export interface Tally {
  attempts: number;
  correct: number;
  /** Total score: right answers less what hints cost (see hints.ts). */
  points: number;
  /** Answers that needed at least one hint. */
  hinted: number;
  /** Total answer time in ms. */
  ms: number;
}

/** Tallies per position of one deck. */
export type DeckStats = Record<number, Tally>;

/** Tallies per deck id, then position. Every mode counts towards the position it asked for. */
export type Stats = Record<string, DeckStats>;

export const STATS_STORAGE_KEY = 'mnemonica.stats';

const EMPTY: Tally = {attempts: 0, correct: 0, points: 0, hinted: 0, ms: 0};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/** A stored tally, completed with the fields older versions did not store (no hints were used then). */
function toTally(value: unknown): Tally | undefined {
  if (!isObject(value)) return undefined;
  const {attempts, correct, ms, points: score = correct, hinted = 0} = value;
  if (![attempts, correct, ms, score, hinted].every(isCount)) return undefined;
  const tally = {attempts, correct, ms, points: score, hinted} as Tally;
  const consistent = tally.attempts >= 1 && tally.correct <= tally.attempts && tally.points <= tally.correct && tally.hinted <= tally.attempts;
  return consistent ? tally : undefined;
}

/** Reads stored statistics, dropping anything malformed. */
export function parseStats(raw: string | null): Stats {
  const stored = readJson(raw);
  if (!isObject(stored)) return {};
  return Object.fromEntries(
    Object.entries(stored)
      .filter((entry): entry is [string, Record<string, unknown>] => isObject(entry[1]))
      .map(([deck, positions]): [string, DeckStats] => [
        deck,
        Object.fromEntries(
          Object.entries(positions)
            .map(([position, value]) => [position, toTally(value)] as const)
            .filter((entry): entry is [string, Tally] => isPosition(Number(entry[0])) && entry[1] !== undefined),
        ),
      ]),
  );
}

/**
 * Counts one answer towards every position of its solution: a single-card answer towards that card,
 * a selection (e.g. the four Queens) towards each card in it, right if it was picked.
 */
export function addResult(stats: Stats, deck: string, result: Pick<Result, 'solution' | 'given' | 'correct' | 'ms' | 'hints'>): Stats {
  const single = result.solution.length === 1;
  const positions = {...(stats[deck] ?? {})};
  for (const position of result.solution) {
    const tally = positions[position] ?? EMPTY;
    const correct = single ? result.correct : (result.given ?? []).includes(position);
    positions[position] = {
      attempts: tally.attempts + 1,
      correct: tally.correct + (correct ? 1 : 0),
      points: tally.points + (single ? points(result) : correct ? 1 : 0),
      hinted: tally.hinted + (result.hints > 0 ? 1 : 0),
      ms: tally.ms + result.ms / result.solution.length,
    };
  }
  return {...stats, [deck]: positions};
}

/** Forgets one deck's statistics. */
export function resetDeck(stats: Stats, deck: string): Stats {
  const {[deck]: _removed, ...rest} = stats;
  return rest;
}

/** Share of answers that were right. */
export const accuracy = (tally: Tally) => tally.correct / tally.attempts;

/** Share of the possible points scored: like accuracy, but hints count against it. */
export const scoreShare = (tally: Tally) => tally.points / tally.attempts;

export const averageMs = (tally: Tally) => tally.ms / tally.attempts;

/** All of a deck's answers added up. */
export const totals = (positions: DeckStats = {}): Tally =>
  Object.values(positions).reduce(
    (sum, tally) => ({
      attempts: sum.attempts + tally.attempts,
      correct: sum.correct + tally.correct,
      points: sum.points + tally.points,
      hinted: sum.hinted + tally.hinted,
      ms: sum.ms + tally.ms,
    }),
    EMPTY,
  );

/** Red (0 % right) through yellow to green (100 %). */
export const heatColor = (share: number) => `hsl(${Math.round(Math.min(1, Math.max(0, share)) * 120)} 70% 42%)`;

/** The practised positions needing most work: lowest score first (hints count against it), then slowest. */
export function weakest(positions: DeckStats = {}, count = 8): number[] {
  return Object.entries(positions)
    .map(([position, tally]) => ({position: Number(position), share: scoreShare(tally), time: averageMs(tally)}))
    .sort((a, b) => a.share - b.share || b.time - a.time)
    .slice(0, count)
    .map(({position}) => position);
}
