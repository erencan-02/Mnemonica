import {readJson} from '@site/src/lib/json';
import {isPosition} from '@site/src/lib/positions';
import type {Result} from './quiz';

/** Answers given for one position: how many, how many right, and their total time. */
export interface Tally {
  attempts: number;
  correct: number;
  /** Total answer time in ms. */
  ms: number;
}

/** Tallies per position of one deck. */
export type DeckStats = Record<number, Tally>;

/** Tallies per deck id, then position. Every mode counts towards the position it asked for. */
export type Stats = Record<string, DeckStats>;

export const STATS_STORAGE_KEY = 'mnemonica.stats';

const EMPTY: Tally = {attempts: 0, correct: 0, ms: 0};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isTally = (value: unknown): value is Tally =>
  isObject(value) &&
  [value.attempts, value.correct, value.ms].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) &&
  (value.attempts as number) >= 1 &&
  (value.correct as number) <= (value.attempts as number);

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
          Object.entries(positions).filter(
            (entry): entry is [string, Tally] => isPosition(Number(entry[0])) && isTally(entry[1]),
          ),
        ),
      ]),
  );
}

/** Counts one answer. */
export function addResult(stats: Stats, deck: string, {target, correct, ms}: Pick<Result, 'target' | 'correct' | 'ms'>): Stats {
  const positions = stats[deck] ?? {};
  const tally = positions[target] ?? EMPTY;
  return {
    ...stats,
    [deck]: {...positions, [target]: {attempts: tally.attempts + 1, correct: tally.correct + (correct ? 1 : 0), ms: tally.ms + ms}},
  };
}

/** Forgets one deck's statistics. */
export function resetDeck(stats: Stats, deck: string): Stats {
  const {[deck]: _removed, ...rest} = stats;
  return rest;
}

export const accuracy = (tally: Tally) => tally.correct / tally.attempts;

export const averageMs = (tally: Tally) => tally.ms / tally.attempts;

/** All of a deck's answers added up. */
export const totals = (positions: DeckStats = {}): Tally =>
  Object.values(positions).reduce(
    (sum, tally) => ({attempts: sum.attempts + tally.attempts, correct: sum.correct + tally.correct, ms: sum.ms + tally.ms}),
    EMPTY,
  );

/** Red (0 % right) through yellow to green (100 %). */
export const heatColor = (share: number) => `hsl(${Math.round(Math.min(1, Math.max(0, share)) * 120)} 70% 42%)`;

/** The practised positions needing most work: lowest accuracy first, then slowest. */
export function weakest(positions: DeckStats = {}, count = 8): number[] {
  return Object.entries(positions)
    .map(([position, tally]) => ({position: Number(position), share: accuracy(tally), time: averageMs(tally)}))
    .sort((a, b) => a.share - b.share || b.time - a.time)
    .slice(0, count)
    .map(({position}) => position);
}
