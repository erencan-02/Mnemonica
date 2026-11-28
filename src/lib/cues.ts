/**
 * Sound and vibration cues, generated in the browser (Web Audio and the Vibration API), so no audio
 * files are needed. Safe to import anywhere: does nothing outside a browser or where unsupported.
 */

export type Cue = 'correct' | 'wrong' | 'tick';

export interface CueOptions {
  sound: boolean;
  vibration: boolean;
}

interface Tone {
  hz: number;
  ms: number;
  wave?: OscillatorType;
}

/** What each cue sounds and feels like. Add a cue by adding an entry. */
export const CUES: Record<Cue, {tones: Tone[]; vibration: number[]}> = {
  // Rising two-note chime.
  correct: {tones: [{hz: 660, ms: 90}, {hz: 990, ms: 150}], vibration: [40]},
  // Low buzz.
  wrong: {tones: [{hz: 180, ms: 280, wave: 'sawtooth'}], vibration: [90, 60, 90]},
  // Short click for the last seconds of the timer.
  tick: {tones: [{hz: 1200, ms: 40, wave: 'square'}], vibration: [15]},
};

const VOLUME = 0.15;

let audio: AudioContext | undefined;

function playTones(tones: readonly Tone[]) {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return;
  audio ??= new window.AudioContext();
  // Browsers start audio suspended until the page has been interacted with.
  if (audio.state === 'suspended') void audio.resume();

  let start = audio.currentTime;
  for (const {hz, ms, wave = 'sine'} of tones) {
    const end = start + ms / 1000;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = hz;
    // Short fade in and out, so the tone does not click.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(VOLUME, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
    start = end;
  }
}

function vibrate(pattern: number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
}

/** Plays a cue with whichever of sound and vibration is switched on. */
export function playCue(cue: Cue, {sound, vibration}: CueOptions) {
  if (sound) playTones(CUES[cue].tones);
  if (vibration) vibrate(CUES[cue].vibration);
}
