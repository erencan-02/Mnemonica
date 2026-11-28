import {useMemo} from 'react';
import {useStorageSlot} from '@docusaurus/theme-common';
import {maxPosition, parseSettings, SETTINGS_STORAGE_KEY, type Settings} from './settings';

/** Settings shared by every component on the page (and across tabs), backed by localStorage. */
export function useSettings() {
  const [raw, slot] = useStorageSlot(SETTINGS_STORAGE_KEY);
  const settings = useMemo(() => parseSettings(raw), [raw]);

  return {
    settings,
    maxPosition: maxPosition(settings),
    update: (patch: Partial<Settings>) => slot.set(JSON.stringify({...settings, ...patch})),
  };
}
