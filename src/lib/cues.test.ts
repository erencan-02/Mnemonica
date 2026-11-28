import {afterEach, describe, expect, it, vi} from 'vitest';
import {CUES, playCue} from './cues';

describe('cues', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('defines a sound and a vibration for every cue', () => {
    for (const {tones, vibration} of Object.values(CUES)) {
      expect(tones.length).toBeGreaterThan(0);
      expect(vibration.length).toBeGreaterThan(0);
    }
  });

  it('vibrates only when vibration is switched on', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', {vibrate});
    playCue('wrong', {sound: false, vibration: false});
    expect(vibrate).not.toHaveBeenCalled();
    playCue('wrong', {sound: false, vibration: true});
    expect(vibrate).toHaveBeenCalledWith(CUES.wrong.vibration);
  });

  it('does nothing where sound and vibration are unsupported', () => {
    vi.stubGlobal('navigator', {});
    expect(() => playCue('tick', {sound: true, vibration: true})).not.toThrow();
  });
});
