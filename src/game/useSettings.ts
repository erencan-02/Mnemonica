import {useMemo} from 'react';
import {useStorageSlot} from '@docusaurus/theme-common';
import {parseSettings, practiceRange, selectedStack, SETTINGS_STORAGE_KEY, timeLimit, type Settings} from './settings';

/** Settings shared by every component on the page (and across tabs), backed by localStorage. */
export function useSettings() {
  const [raw, slot] = useStorageSlot(SETTINGS_STORAGE_KEY);

  // Derived values keep their identity until the stored settings change (the quiz depends on them).
  const derived = useMemo(() => {
    const settings = parseSettings(raw);
    return {settings, stack: selectedStack(settings), range: practiceRange(settings), timeLimit: timeLimit(settings)};
  }, [raw]);

  return {
    ...derived,
    update: (patch: Partial<Settings>) => slot.set(JSON.stringify({...derived.settings, ...patch})),
  };
}

/** The memorized deck chosen in the settings. */
export const useStack = () => useSettings().stack;
