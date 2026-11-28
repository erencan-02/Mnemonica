import {useCallback, useMemo} from 'react';
import {useStorageSlot} from '@docusaurus/theme-common';
import {parseRecords, RECORDS_STORAGE_KEY} from './records';

/**
 * A JSON value kept in localStorage, shared live by every component using the same key (and across tabs).
 * `parse` must be a stable (module-level) function that returns a valid value for any input, including null.
 */
export function useStoredJson<T>(key: string, parse: (raw: string | null) => T): [T, (value: T) => void] {
  const [raw, slot] = useStorageSlot(key);
  const value = useMemo(() => parse(raw), [raw, parse]);
  const save = useCallback((next: T) => slot.set(JSON.stringify(next)), [slot]);
  return [value, save];
}

/** Best stopwatch times, see records.ts. */
export const useRecords = () => useStoredJson(RECORDS_STORAGE_KEY, parseRecords);
