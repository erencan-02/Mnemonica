import {useEffect, useState} from 'react';
import {FiMic, FiRepeat, FiVolume2} from 'react-icons/fi';
import {cardName} from '@site/src/lib/cards';
import type {Stack} from '@site/src/lib/stacks';
import {toSpeech} from '@site/src/lib/speech';
import {listen, ListenError, speak, stopSpeaking} from '@site/src/lib/voice';
import {ANSWERS, type GameMode, type Question} from '@site/src/game/modes';
import {useStack} from '@site/src/game/useSettings';
import type {AnswerProps} from './index';
import styles from './styles.module.css';

/** The question as said aloud: what the prompt shows (for the prompts that show a card), then the question. */
function spokenQuestion(mode: GameMode, question: Question, stack: Stack) {
  const shown =
    mode.prompt === 'card' ? stack.cardAt(question.target)
    : mode.prompt === 'ahead' ? stack.cardAt(question.context[0])
    : undefined;
  return toSpeech(`${shown ? `${cardName(shown)}. ` : ''}${mode.question(question, stack)}`);
}

const LISTEN_PROBLEMS: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it for this site to answer by voice.',
  'service-not-allowed': 'Speech recognition is turned off in this browser.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition needs an internet connection in this browser.',
  unsupported: 'This browser cannot recognise speech. Choose another answer style in the settings.',
};

type Phase = {kind: 'speaking'} | {kind: 'listening'} | {kind: 'misheard'; heard: string} | {kind: 'problem'; message: string};

/**
 * Hands-free answers: reads the question aloud, listens for the answer and checks it. After answering
 * it says whether that was right, then moves on by itself.
 */
export default function VoiceAnswer({mode, question, result, onAnswer, onNext}: AnswerProps) {
  const stack = useStack();
  const spec = ANSWERS[mode.answer];
  const [phase, setPhase] = useState<Phase>({kind: 'speaking'});
  // Each attempt asks again: with `speak`, the question is read out first.
  const [attempt, setAttempt] = useState({count: 0, speak: true});

  useEffect(() => {
    if (result) return undefined;
    let cancelled = false;
    let stopListening = () => {};
    void (async () => {
      if (attempt.speak) {
        setPhase({kind: 'speaking'});
        await speak(spokenQuestion(mode, question, stack));
      }
      if (cancelled) return;
      setPhase({kind: 'listening'});
      const listening = listen();
      stopListening = listening.stop;
      try {
        const transcripts = await listening.heard;
        if (cancelled) return;
        const position = transcripts.map((transcript) => spec.hear(transcript, stack)).find((p) => p !== null);
        if (position != null) onAnswer([position]);
        else setPhase({kind: 'misheard', heard: transcripts[0] ?? ''});
      } catch (error) {
        if (cancelled) return;
        const code = error instanceof ListenError ? error.code : 'unknown';
        setPhase({kind: 'problem', message: LISTEN_PROBLEMS[code] ?? `Speech recognition failed (${code}).`});
      }
    })();
    return () => {
      cancelled = true;
      stopListening();
      stopSpeaking();
    };
    // Runs per attempt: everything else is fixed while this component lives (it is keyed per question).
  }, [attempt, result, mode, question, stack, spec, onAnswer]);

  // Once answered: say the verdict, then continue (Next and Enter work as well).
  useEffect(() => {
    if (!result) return undefined;
    let cancelled = false;
    void speak(toSpeech(result.correct ? 'Correct.' : `No. ${mode.explain(result, stack)}.`)).then(() => {
      if (!cancelled) onNext();
    });
    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [result, mode, stack, onNext]);

  if (result) return null;

  return (
    <div className={styles.voice}>
      <p className={styles.voiceStatus} role="status">
        {phase.kind === 'speaking' && (
          <>
            <FiVolume2 aria-hidden /> Reading the question…
          </>
        )}
        {phase.kind === 'listening' && (
          <>
            <FiMic aria-hidden className={styles.listening} /> Listening. Say for example {spec.sayLike}.
          </>
        )}
        {phase.kind === 'misheard' &&
          (phase.heard ? `Heard "${phase.heard}", which is not an answer. Try again, e.g. ${spec.sayLike}.` : 'Nothing heard. Try again.')}
        {phase.kind === 'problem' && phase.message}
      </p>
      <div className={styles.voiceActions}>
        <button
          type="button"
          className="button button--sm button--primary"
          disabled={phase.kind === 'listening' || phase.kind === 'speaking'}
          onClick={() => setAttempt(({count}) => ({count: count + 1, speak: false}))}>
          <FiMic aria-hidden /> Listen again
        </button>
        <button
          type="button"
          className="button button--sm button--secondary"
          onClick={() => setAttempt(({count}) => ({count: count + 1, speak: true}))}>
          <FiRepeat aria-hidden /> Repeat question
        </button>
      </div>
    </div>
  );
}
