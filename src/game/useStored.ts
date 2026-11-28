import {useCallback, useMemo} from 'react';
import {useStorageSlot} from '@docusaurus/theme-common';
import {parseRecords, RECORDS_STORAGE_KEY} from './records';
import {parseStats, STATS_STORAGE_KEY} from './stats';

/**
 * A JSON value kept in localStorage, shared live by every component using the same key (and across tabs).
 * `parse` must be a stable (module-level) function that returns a valid value for any input, including null.
 * `update` applies a change to the latest stored value, so quick successive updates never overwrite each other.
 */
export function useStoredJson<T>(key: string, parse: (raw: string | null) => T): [T, (change: (current: T) => T) => void] {
  const [raw, slot] = useStorageSlot(key);
  const value = useMemo(() => parse(raw), [raw, parse]);
  const update = useCallback((change: (current: T) => T) => slot.set(JSON.stringify(change(parse(slot.get())))), [slot, parse]);
  return [value, update];
}

/** Best stopwatch times, see records.ts. */
export const useRecords = () => useStoredJson(RECORDS_STORAGE_KEY, parseRecords);

/** Answer statistics per deck and position, see stats.ts. */
export const useStats = () => useStoredJson(STATS_STORAGE_KEY, parseStats);
