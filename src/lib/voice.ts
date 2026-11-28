/**
 * Speech in the browser, without a server of ours: speech synthesis to read questions aloud, and the
 * Web Speech API's recognition to hear answers. Recognition exists in Chrome, Edge and Safari (Chrome
 * sends the audio to Google for recognition), not in Firefox. Everything here does nothing where unsupported.
 */

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionEvent {
  results: ArrayLike<ArrayLike<RecognitionAlternative>>;
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  abort(): void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: {error: string}) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  }
}

const recognitionClass = () =>
  typeof window === 'undefined' ? undefined : (window.SpeechRecognition ?? window.webkitSpeechRecognition);

/** Whether this browser can recognise speech (and so offer voice answers). */
export const canListen = () => recognitionClass() !== undefined;

const LANGUAGE = 'en-US';

/** Reads `text` aloud; resolves when done, at once where speech synthesis is missing, or after a safety timeout. */
export function speak(text: string): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve();
  return new Promise((resolve) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE;
    // Some browsers never fire "end" (e.g. before any interaction with the page): do not hang on them.
    const fallback = setTimeout(resolve, 1500 + text.length * 90);
    const done = () => {
      clearTimeout(fallback);
      resolve();
    };
    utterance.onend = done;
    utterance.onerror = done;
    window.speechSynthesis.speak(utterance);
  });
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

/** Why listening failed, as the recognition reports it: e.g. "not-allowed" (no microphone access) or "network". */
export class ListenError extends Error {
  constructor(readonly code: string) {
    super(`Speech recognition failed: ${code}`);
  }
}

/**
 * Listens for one utterance. `heard` resolves with the transcripts, most likely first (empty when
 * nothing was said), or rejects with a `ListenError`. `stop` cancels listening.
 */
export function listen(): {heard: Promise<string[]>; stop: () => void} {
  const Recognition = recognitionClass();
  if (!Recognition) return {heard: Promise.reject(new ListenError('unsupported')), stop: () => {}};
  const recognition = new Recognition();
  recognition.lang = LANGUAGE;
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.maxAlternatives = 5;

  const heard = new Promise<string[]>((resolve, reject) => {
    let transcripts: string[] = [];
    recognition.onresult = (event) => {
      const alternatives = event.results[event.results.length - 1];
      transcripts = Array.from({length: alternatives.length}, (_, i) => alternatives[i].transcript);
    };
    recognition.onerror = (event) => (event.error === 'no-speech' || event.error === 'aborted' ? undefined : reject(new ListenError(event.error)));
    recognition.onend = () => resolve(transcripts);
  });
  recognition.start();
  return {heard, stop: () => recognition.abort()};
}
