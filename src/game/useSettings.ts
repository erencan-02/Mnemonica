import {useMemo} from 'react';
import {parseSettings, practiceRange, selectedStack, SETTINGS_STORAGE_KEY, timeLimit, type Settings} from './settings';
import {useStoredJson} from './useStored';

/** Settings shared by every component on the page (and across tabs), backed by localStorage. */
export function useSettings() {
  const [settings, change] = useStoredJson(SETTINGS_STORAGE_KEY, parseSettings);

  // Derived values keep their identity until the stored settings change (the quiz depends on them).
  const derived = useMemo(
    () => ({settings, stack: selectedStack(settings), range: practiceRange(settings), timeLimit: timeLimit(settings)}),
    [settings],
  );

  return {...derived, update: (patch: Partial<Settings>) => change((current) => ({...current, ...patch}))};
}

/** The memorized deck chosen in the settings. */
export const useStack = () => useSettings().stack;
