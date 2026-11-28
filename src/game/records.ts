import {readJson} from '@site/src/lib/json';
import type {InputStyle, ModeId, Round} from './modes';

/** Best stopwatch times in ms, by setup (see `recordKey`). */
export type Records = Record<string, number>;

export const RECORDS_STORAGE_KEY = 'mnemonica.records';

/** Only runs with the same mode, deck, range and answer style are comparable. */
export const recordKey = (mode: ModeId, {stack, range}: Round, style: InputStyle) =>
  `${mode}:${stack.id}:${range.from}-${range.to}:${style}`;

export function parseRecords(raw: string | null): Records {
  const stored = readJson(raw);
  if (typeof stored !== 'object' || stored === null) return {};
  return Object.fromEntries(
    Object.entries(stored).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0),
  );
}
