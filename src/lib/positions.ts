/** Positions in a 52-card stack, independent of which memorized order is used. */

export const STACK_SIZE = 52;

/** Width of the classic study grid: 13 rows of 4 cards. */
export const GRID_COLUMNS = 4;

/** Every position, 1..52. */
export const POSITIONS: readonly number[] = Array.from({length: STACK_SIZE}, (_, index) => index + 1);

export const isPosition = (value: number) => Number.isInteger(value) && value >= 1 && value <= STACK_SIZE;

/** A run of consecutive positions, from..to inclusive. */
export interface Range {
  from: number;
  to: number;
}

export const FULL_RANGE: Range = {from: 1, to: STACK_SIZE};

/** Positions from..to. */
export const positionsIn = ({from, to}: Range): number[] => POSITIONS.slice(from - 1, to);

export const isFullRange = ({from, to}: Range) => from === 1 && to === STACK_SIZE;

/**
 * `size` consecutive positions within the range that contain `position`, placed at a random offset:
 * the position may end up leftmost, rightmost or anywhere in between, except where the
 * range ends leave no room on one side.
 */
export function neighbourhood(position: number, {from, to}: Range, size: number, random: () => number = Math.random): number[] {
  const width = Math.min(size, to - from + 1);
  const firstStart = Math.max(from, position - width + 1);
  const lastStart = Math.min(position, to - width + 1);
  const start = firstStart + Math.floor(random() * (lastStart - firstStart + 1));
  return Array.from({length: width}, (_, offset) => start + offset);
}

/** Parses a typed whole number within min..max, or null. */
export function parseInteger(input: string, min: number, max: number): number | null {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : null;
}

/** Parses a typed position ("7", " 52 "), or null if it is not 1..52. */
export const parsePosition = (input: string) => parseInteger(input, 1, STACK_SIZE);
