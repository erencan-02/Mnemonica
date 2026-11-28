import {useCallback} from 'react';
import {playCue, type Cue} from '@site/src/lib/cues';
import {useSettings} from './useSettings';

/** Plays cues as configured in the settings (both off by default). Stable while those settings are. */
export function useCues() {
  const {
    settings: {sound, vibration},
  } = useSettings();
  return useCallback((cue: Cue) => playCue(cue, {sound, vibration}), [sound, vibration]);
}
