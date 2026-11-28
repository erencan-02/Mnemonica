import type {CardCode} from './cards';

/** Juan Tamariz's Mnemonica stack, position 1 (top) to 52. */
export const MNEMONICA: readonly CardCode[] = [
  '4C', '2H', '7D', '3C', '4H', '6D', 'AS', '5H', '9S', '2S', 'QH', '3D', 'QC',
  '8H', '6S', '5S', '9H', 'KC', '2D', 'JH', '3S', '8S', '6H', 'TC', '5D', 'KD',
  '2C', '3H', '8D', '5C', 'KS', 'JD', '8C', 'TS', 'KH', 'JC', '7S', 'TH', 'AD',
  '4S', '7H', '4D', 'AC', '9C', 'JS', 'QD', '7C', 'QS', 'TD', '6C', 'AH', '9D',
];

export const STACK_SIZE = MNEMONICA.length;

/** Width of the classic study grid: 13 rows of 4 cards. */
export const GRID_COLUMNS = 4;

/** Every position, 1..52. */
export const POSITIONS: readonly number[] = MNEMONICA.map((_, index) => index + 1);

export const isPosition = (value: number) => Number.isInteger(value) && value >= 1 && value <= STACK_SIZE;

export const cardAt = (position: number): CardCode => MNEMONICA[position - 1];

export const positionOf = (card: CardCode): number => MNEMONICA.indexOf(card) + 1;

/** Positions 1..limit. */
export const positionsUpTo = (limit: number): number[] => POSITIONS.slice(0, limit);

/**
 * `size` consecutive positions within 1..limit that contain `position`, placed at a random offset:
 * the position may end up leftmost, rightmost or anywhere in between, except where the
 * stack (or limit) ends leave no room on one side.
 */
export function neighbourhood(position: number, limit: number, size: number, random: () => number = Math.random): number[] {
  const width = Math.min(size, limit);
  const firstStart = Math.max(1, position - width + 1);
  const lastStart = Math.min(position, limit - width + 1);
  const start = firstStart + Math.floor(random() * (lastStart - firstStart + 1));
  return Array.from({length: width}, (_, offset) => start + offset);
}

/** Parses a typed position ("7", " 52 "), or null if it is not 1..52. */
export function parsePosition(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return isPosition(value) ? value : null;
}
